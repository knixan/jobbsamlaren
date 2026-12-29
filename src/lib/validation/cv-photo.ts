import { z } from "zod";

/** Originalet som användaren väljer. Lämnar aldrig webbläsaren. */
export const MAX_PHOTO_SOURCE_MB = 15;
export const MAX_PHOTO_SOURCE_BYTES = MAX_PHOTO_SOURCE_MB * 1024 * 1024;
export const PHOTO_SOURCE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Den beskurna bilden som skickas till servern och sparas. */
export const PHOTO_SIZE_PX = 600;
export const MAX_PHOTO_KB = 300;
export const MAX_PHOTO_BYTES = MAX_PHOTO_KB * 1024;

export const PHOTO_UNREADABLE_MESSAGE = "Välj en JPG- eller PNG-bild.";
export const PHOTO_SOURCE_TOO_LARGE_MESSAGE = `Bilden är för stor. Max ${MAX_PHOTO_SOURCE_MB} MB.`;

/** Felet för en bild som användaren valt, eller null när den går att använda. */
export function photoSourceError(file: { type: string; size: number }) {
  if (!PHOTO_SOURCE_TYPES.includes(file.type)) return PHOTO_UNREADABLE_MESSAGE;
  if (file.size > MAX_PHOTO_SOURCE_BYTES) return PHOTO_SOURCE_TOO_LARGE_MESSAGE;
  return null;
}

/** En JPG börjar med FF D8 FF och slutar med FF D9. */
export function hasJpegSignature(bytes: Uint8Array) {
  return (
    bytes.length > 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff &&
    bytes[bytes.length - 2] === 0xff &&
    bytes[bytes.length - 1] === 0xd9
  );
}

/** Den beskurna bilden som skickas till servern. Ger bildens innehåll. */
export const cvPhotoSchema = z
  .file("Välj en bild.")
  .min(1, "Välj en bild.")
  .max(
    MAX_PHOTO_BYTES,
    `Den beskurna bilden är för stor. Max ${MAX_PHOTO_KB} kB.`,
  )
  .transform(async (file) => new Uint8Array(await file.arrayBuffer()))
  .refine(hasJpegSignature, "Bilden går inte att läsa.");
