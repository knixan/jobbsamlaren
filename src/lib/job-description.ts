export type DescriptionBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; items: string[] };

const BULLET = /^(?:[•·▪●◦*]\s*|[-–—]\s+)(?=\S)/u;

/** Kortare rader än så här är rubriker eller fakta ("Plats: Linköping"). */
const SHORT_LINE = 90;

/** Längre stycken delas upp, t.ex. annonser som sparats utan radbrytningar. */
const LONG_PARAGRAPH = 500;
const SPLIT_LENGTH = 280;

/**
 * Delar upp annonstexten i rubriker, stycken och punktlistor. Källorna skickar
 * ren text, så rubriker känns igen på att de är korta, saknar punkt och följs
 * av mer text. Texten ändras aldrig, bara uppdelningen.
 */
export function parseJobDescription(text: string): DescriptionBlock[] {
  const lines = toLines(text);
  const blocks: DescriptionBlock[] = [];
  /** Sant när raden innan hör ihop med nästa (ingen tomrad emellan). */
  let connected = false;
  let previousWasTitle = false;

  lines.forEach((line, index) => {
    if (line === "") {
      connected = false;
      previousWasTitle = false;
      return;
    }

    const last = blocks.at(-1);
    if (BULLET.test(line)) {
      const item = line.replace(BULLET, "");
      if (last?.type === "list") last.items.push(item);
      else blocks.push({ type: "list", items: [item] });
      connected = false;
      previousWasTitle = false;
      return;
    }

    const title = looksLikeTitle(line);
    // Flera korta rader i följd är en lista med fakta: bara den första är rubrik.
    if (title && !previousWasTitle && lines.slice(index + 1).some(Boolean)) {
      blocks.push({ type: "heading", text: line });
      connected = false;
    } else if (
      connected &&
      last?.type === "paragraph" &&
      line.length <= SHORT_LINE
    ) {
      last.text += `\n${line}`;
    } else {
      for (const part of splitLongParagraph(line)) {
        blocks.push({ type: "paragraph", text: part });
      }
      connected = line.length <= SHORT_LINE;
    }
    previousWasTitle = title;
  });

  return blocks;
}

function toLines(text: string) {
  const lines: string[] = [];
  const rows = text
    .replace(/\r\n?/g, "\n")
    // "Du ska: • ha körkort • tala svenska" på samma rad.
    .replace(/[^\S\n]+•[^\S\n]*/g, "\n• ")
    .split("\n")
    .map((row) => row.replace(/\s+/g, " ").trim());

  for (const row of rows) {
    const previous = lines.at(-1) ?? "";
    // Rader som källan har brutit mitt i en mening sätts ihop igen.
    if (
      previous.length > 60 &&
      /^\p{Ll}/u.test(row) &&
      !/[.!?:]$/.test(previous)
    ) {
      lines[lines.length - 1] = `${previous} ${row}`;
    } else {
      lines.push(row);
    }
  }
  return lines;
}

function looksLikeTitle(line: string) {
  return (
    line.length <= 60 &&
    line.split(" ").length <= 8 &&
    !/^\p{Ll}/u.test(line) &&
    !/[.!,;]$/.test(line) &&
    !/:\s*\S/.test(line)
  );
}

/** Delar ett långt stycke mellan meningar, aldrig mitt i en. */
function splitLongParagraph(paragraph: string) {
  if (paragraph.length <= LONG_PARAGRAPH) return [paragraph];
  // Mellanslaget saknas ibland där källan hade en radbrytning: "läsare.Om".
  const sentences = paragraph.split(
    /(?<=[.!?])\s+(?=[\p{Lu}\d])|(?<=\p{Ll}{2}[.!?])(?=\p{Lu}\p{Ll})/u,
  );
  const parts: string[] = [];
  for (const sentence of sentences) {
    const last = parts.at(-1);
    if (last !== undefined && last.length < SPLIT_LENGTH) {
      parts[parts.length - 1] = `${last} ${sentence}`;
    } else {
      parts.push(sentence);
    }
  }
  return parts;
}
