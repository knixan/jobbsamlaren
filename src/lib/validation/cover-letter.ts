import { z } from "zod";

import { documentDesignSchema } from "@/lib/validation/document-design";

/** Högsta antal sparade brev per användare. */
export const MAX_COVER_LETTERS = 3;

export const LETTER_TITLE_MAX = 200;
export const LETTER_BODY_MAX = 10_000;

export const generateCoverLetterRequestSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
});

export const coverLetterResponseSchema = z.object({
  coverLetter: z.string().min(100).max(LETTER_BODY_MAX),
});

export type CoverLetterResponse = z.infer<typeof coverLetterResponseSchema>;

/** Ett sparat brev i den version som användaren såg. */
const letterVersionSchema = z.object({
  id: z.cuid(),
  savedAt: z.iso.datetime(),
});

export const saveCoverLetterSchema = z.object({
  /** Brevets namn i listan och i filnamnet. Syns inte i själva brevet. */
  title: z
    .string()
    .trim()
    .min(1, "Ge brevet ett namn.")
    .max(LETTER_TITLE_MAX, `Namnet får vara högst ${LETTER_TITLE_MAX} tecken.`),
  body: z
    .string()
    .trim()
    .min(1, "Brevet är tomt.")
    .max(
      LETTER_BODY_MAX,
      `Brevet får vara högst ${LETTER_BODY_MAX.toLocaleString("sv-SE")} tecken.`,
    ),
  design: documentDesignSchema,
  /** Annonsen som brevet skrevs till, eller null för egna brev. */
  jobId: z.cuid().nullable(),
  /**
   * Det sparade brevet som skrivs över: samma brev som är öppet, eller det som
   * användaren valt att ersätta. Null sparar ett nytt brev.
   */
  target: letterVersionSchema.nullable(),
});

export type SaveCoverLetterInput = z.input<typeof saveCoverLetterSchema>;
export type SaveCoverLetterData = z.output<typeof saveCoverLetterSchema>;

/**
 * Ett ersatt brev har samma id som det nya, så versionen behövs även när ett
 * brev tas bort.
 */
export const deleteCoverLetterSchema = letterVersionSchema;
