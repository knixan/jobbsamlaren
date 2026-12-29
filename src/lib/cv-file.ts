import "server-only";

import { extractText, getDocumentProxy } from "unpdf";

import {
  cvFileSchema,
  hasValidCvSignature,
  type AllowedCvType,
} from "@/lib/validation/cv";

type Failure = { ok: false; message: string };

/** Kontrollerar typ och storlek utan att läsa in filen. */
export function checkCvFile(
  file: FormDataEntryValue | null,
): { ok: true; file: File } | Failure {
  const parsed = cvFileSchema.safeParse(file);
  return parsed.success
    ? { ok: true, file: parsed.data }
    : { ok: false, message: parsed.error.issues[0].message };
}

/**
 * Läser texten ur en fil som checkCvFile har godkänt. Det här är den dyra
 * delen, så kontrollera inloggningen först. Filen sparas aldrig.
 */
export async function readCvText(
  file: File,
  { keepLineBreaks }: { keepLineBreaks: boolean },
): Promise<{ ok: true; text: string } | Failure> {
  const type = file.type as AllowedCvType;
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasValidCvSignature(bytes, type)) {
    return {
      ok: false,
      message: "Filens innehåll stämmer inte med den angivna filtypen.",
    };
  }

  let text = "";
  try {
    if (type === "text/plain") {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } else {
      const pdf = await getDocumentProxy(bytes);
      const extracted = await extractText(pdf, { mergePages: true });
      text = keepLineBreaks
        ? extracted.text
        : extracted.text.replace(/\s+/g, " ").trim();
    }
  } catch {
    return {
      ok: false,
      message:
        "Kunde inte läsa filen. Kontrollera att den inte är skadad eller lösenordsskyddad.",
    };
  }

  if (text.trim().length < 50) {
    return {
      ok: false,
      message:
        "Kunde inte extrahera tillräckligt med text. Prova en annan fil.",
    };
  }
  return { ok: true, text };
}
