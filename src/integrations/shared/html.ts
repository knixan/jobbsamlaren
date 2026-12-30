/** Namngivna tecken som svenska sajter skriver ut, t.ex. Varbis "G&ouml;teborg". */
const NAMED_ENTITIES: Record<string, string> = {
  aring: "å",
  auml: "ä",
  ouml: "ö",
  Aring: "Å",
  Auml: "Ä",
  Ouml: "Ö",
  eacute: "é",
  Eacute: "É",
  uuml: "ü",
  Uuml: "Ü",
  oslash: "ø",
  Oslash: "Ø",
  aelig: "æ",
  AElig: "Æ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
};

/** Avkodar HTML-entiteter till klartext. */
export function decodeHtml(value: string) {
  return value
    .replace(
      /&([a-z]+);/gi,
      (entity, name: string) => NAMED_ENTITIES[name] ?? entity,
    )
    .replace(/&amp;/g, "&")
    .replace(/&quot;|&#34;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code)),
    );
}

const HAS_LAYOUT = /<(?:p|br|div|li|ul|ol|h[1-6])\b/i;
const INLINE_TAG =
  /<\/?(?:a|abbr|b|em|font|i|mark|small|span|strong|sub|sup|u)\b[^>]*>/gi;
const BLOCK_TAG =
  /<\/?(?:p|div|h[1-6]|ul|ol|table|section|article|header|footer|blockquote)\b[^>]*>/gi;

/**
 * Annonstext från HTML som ren text, med styckena kvar: block skiljs med
 * tomrad och listpunkter blir "• ". Text utan taggar behåller sina
 * radbrytningar.
 */
export function htmlToText(value: string) {
  // I HTML betyder radbrytningar i källkoden ingenting.
  const source = HAS_LAYOUT.test(value) ? value.replace(/\s+/g, " ") : value;
  return (
    decodeHtml(
      source
        // Ofta <li><p>…</p></li>.
        .replace(/<li\b[^>]*>(?:\s|<(?:p|div)\b[^>]*>)*/gi, "\n• ")
        .replace(/<(?:br|tr)\b[^>]*>/gi, "\n")
        .replace(BLOCK_TAG, "\n\n")
        .replace(INLINE_TAG, "")
        .replace(/<[^>]*>/g, " "),
    )
      .replace(/\r\n?/g, "\n")
      .replace(/[^\S\n]+/g, " ")
      .replace(/ ?\n ?/g, "\n")
      // Tomma punkter.
      .replace(/^•$/gm, "")
      .replace(/\n{2,}(?=• )/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

/** Tar bort HTML-taggar, avkodar entiteter och kollapsar whitespace. */
export function cleanHtml(value: string) {
  return decodeHtml(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}
