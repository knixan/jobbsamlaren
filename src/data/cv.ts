import "server-only";

import { prisma } from "@/lib/prisma";
import type { DocumentDesign } from "@/lib/document-design";
import { cvContentSchema, type CvContent } from "@/lib/validation/cv-document";
import { documentDesignSchema } from "@/lib/validation/document-design";

export type SavedCv =
  | { status: "missing" }
  /** Raden finns men går inte att läsa. Får inte visas som ett tomt CV. */
  | { status: "invalid" }
  | {
      status: "ok";
      content: CvContent;
      design: DocumentDesign;
      savedAt: string;
    };

/** Användarens sparade CV, validerat eftersom innehållet ligger som JSON. */
export async function getSavedCv(userId: string): Promise<SavedCv> {
  const cv = await prisma.cv.findUnique({
    where: { userId },
    select: {
      content: true,
      template: true,
      accentColor: true,
      updatedAt: true,
    },
  });
  if (!cv) return { status: "missing" };

  const content = cvContentSchema.safeParse(cv.content);
  const design = documentDesignSchema.safeParse(cv);
  if (!content.success || !design.success) {
    console.error("Sparat CV går inte att läsa.");
    return { status: "invalid" };
  }
  return {
    status: "ok",
    content: content.data,
    design: design.data,
    savedAt: cv.updatedAt.toISOString(),
  };
}
