"use server";

import "server-only";

import { revalidatePath } from "next/cache";

import {
  deleteCoverLetter,
  saveCoverLetter,
  type SavedLetter,
  type SavedLetterVersion,
} from "@/data/cover-letters";
import { getSavedCv } from "@/data/cv";
import { deleteCvPhoto, saveCvPhoto } from "@/data/cv-photo";
import { checkCvFile, readCvText } from "@/lib/cv-file";
import type { DocumentDesign } from "@/lib/document-design";
import { prisma } from "@/lib/prisma";
import {
  getCurrentUserForMutation,
  requireCurrentUserForMutation,
} from "@/lib/session";
import {
  deleteCoverLetterSchema,
  saveCoverLetterSchema,
  type SaveCoverLetterInput,
} from "@/lib/validation/cover-letter";
import {
  saveCvSchema,
  type CvContent,
  type SaveCvInput,
} from "@/lib/validation/cv-document";
import { cvPhotoSchema } from "@/lib/validation/cv-photo";
import {
  geminiErrorResponse,
  logGeminiError,
} from "@/services/ai/gemini-errors";
import { AiRateLimitError, importCvForUser } from "@/services/ai/import-cv";

export type SaveCvResult =
  | { status: "success"; message: string; savedAt: string }
  /** CV:t har ändrats sedan sidan öppnades. current är det som ligger sparat. */
  | {
      status: "conflict";
      message: string;
      current: {
        content: CvContent;
        design: DocumentDesign;
        savedAt: string;
      } | null;
    }
  | { status: "error"; message: string };

export async function saveCvAction(input: SaveCvInput): Promise<SaveCvResult> {
  const parsed = saveCvSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ??
        "Kontrollera formuläret och försök igen.",
    };
  }

  const user = await requireCurrentUserForMutation();

  const { content, design, savedAt } = parsed.data;
  const updatedAt = new Date();
  const data = {
    content,
    template: design.template,
    accentColor: design.accentColor,
    updatedAt,
  };
  try {
    // Sparas bara över den version som sidan öppnade med. Annars skulle en
    // gammal flik kunna radera det som sparats i en annan flik eller enhet.
    const { count } = savedAt
      ? await prisma.cv.updateMany({
          where: { userId: user.id, updatedAt: new Date(savedAt) },
          data,
        })
      : await prisma.cv.createMany({
          data: { userId: user.id, ...data },
          skipDuplicates: true,
        });
    if (count === 0) {
      const saved = await getSavedCv(user.id);
      return {
        status: "conflict",
        message:
          "CV:t har ändrats i en annan flik eller på en annan enhet, så det här sparades inte. Kopiera det du vill behålla och ladda om sidan.",
        current:
          saved.status === "ok"
            ? {
                content: saved.content,
                design: saved.design,
                savedAt: saved.savedAt,
              }
            : null,
      };
    }
  } catch (error) {
    console.error(
      "CV:t kunde inte sparas:",
      error instanceof Error ? error.name : "okänt fel",
    );
    return {
      status: "error",
      message: "CV:t kunde inte sparas. Försök igen.",
    };
  }

  revalidatePath("/documents");
  // Där syns om det finns ett CV som AI kan skriva brev utifrån.
  revalidatePath("/dashboard");
  revalidatePath("/profile");
  return {
    status: "success",
    message: "CV:t är sparat.",
    savedAt: updatedAt.toISOString(),
  };
}

export type ImportCvResult =
  | { status: "success"; message: string; content: CvContent }
  | { status: "error"; message: string };

/**
 * Läser ett uppladdat CV med AI och returnerar innehållet till formuläret.
 * Sparar ingenting: användaren granskar först och trycker sedan Spara.
 */
export async function importCvAction(
  formData: FormData,
): Promise<ImportCvResult> {
  const checked = checkCvFile(formData.get("cv"));
  if (!checked.ok) return { status: "error", message: checked.message };

  // Inloggningen kontrolleras innan filen läses in, se analyzeCvAction.
  const user = await getCurrentUserForMutation();
  if (!user) {
    return {
      status: "error",
      message: "Du måste vara inloggad för att ladda upp ett CV.",
    };
  }

  const read = await readCvText(checked.file, { keepLineBreaks: true });
  if (!read.ok) return { status: "error", message: read.message };

  try {
    const { content, isIncomplete } = await importCvForUser(
      user.id,
      read.text,
      user,
    );
    return {
      status: "success",
      message: isIncomplete
        ? "CV:t är inläst, men allt kunde inte föras över. Jämför med originalet, fyll på och tryck Spara."
        : "CV:t är inläst. Läs igenom att allt stämmer och tryck Spara.",
      content,
    };
  } catch (error) {
    if (error instanceof AiRateLimitError) {
      return { status: "error", message: error.message };
    }
    logGeminiError("CV-import", error);
    return {
      status: "error",
      message:
        geminiErrorResponse(error)?.message ??
        "CV:t kunde inte läsas in. Försök igen.",
    };
  }
}

export type CvPhotoResult =
  | { status: "success"; photoUrl: string | null }
  | { status: "error"; message: string };

/** Sparar profilbilden, som webbläsaren redan har beskurit och krympt. */
export async function saveCvPhotoAction(
  formData: FormData,
): Promise<CvPhotoResult> {
  const parsed = await cvPhotoSchema.safeParseAsync(formData.get("photo"));
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0].message };
  }

  const user = await requireCurrentUserForMutation();

  try {
    const photoUrl = await saveCvPhoto(user.id, parsed.data);
    revalidatePath("/documents");
    return { status: "success", photoUrl };
  } catch {
    console.error("Profilbilden kunde inte sparas.");
    return {
      status: "error",
      message: "Bilden kunde inte sparas. Försök igen.",
    };
  }
}

export async function deleteCvPhotoAction(): Promise<CvPhotoResult> {
  const user = await requireCurrentUserForMutation();

  try {
    await deleteCvPhoto(user.id);
    revalidatePath("/documents");
    return { status: "success", photoUrl: null };
  } catch {
    console.error("Profilbilden kunde inte tas bort.");
    return {
      status: "error",
      message: "Bilden kunde inte tas bort. Försök igen.",
    };
  }
}

export type SaveCoverLetterResult =
  | { status: "success"; message: string; id: string; savedAt: string }
  /** Alla platser är upptagna. letters är breven som går att ersätta. */
  | { status: "full"; letters: SavedLetter[] }
  | { status: "conflict"; message: string }
  | { status: "error"; message: string };

export async function saveCoverLetterAction(
  input: SaveCoverLetterInput,
): Promise<SaveCoverLetterResult> {
  const parsed = saveCoverLetterSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ??
        "Kontrollera brevet och försök igen.",
    };
  }

  const user = await requireCurrentUserForMutation();

  try {
    const outcome = await saveCoverLetter(user.id, parsed.data);
    if (outcome.status === "full") return outcome;
    if (outcome.status === "conflict") {
      return {
        status: "conflict",
        message:
          "Det sparade brevet har ändrats eller tagits bort i en annan flik, så inget skrevs över. Tryck Spara igen för att spara det här som ett nytt brev.",
      };
    }
    revalidateLetters();
    return {
      status: "success",
      message: "Brevet är sparat.",
      id: outcome.id,
      savedAt: outcome.savedAt,
    };
  } catch (error) {
    console.error(
      "Brevet kunde inte sparas:",
      error instanceof Error ? error.name : "okänt fel",
    );
    return {
      status: "error",
      message: "Brevet kunde inte sparas. Försök igen.",
    };
  }
}

export type DeleteCoverLetterResult =
  { status: "success" } | { status: "error"; message: string };

export async function deleteCoverLetterAction(
  input: SavedLetterVersion,
): Promise<DeleteCoverLetterResult> {
  const parsed = deleteCoverLetterSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: "Ogiltigt brev." };

  const user = await requireCurrentUserForMutation();

  try {
    const outcome = await deleteCoverLetter(user.id, parsed.data);
    revalidateLetters();
    if (outcome === "conflict") {
      return {
        status: "error",
        message:
          "Brevet har ändrats eller ersatts i en annan flik, så inget togs bort. Stäng rutan för att se vilka brev som är sparade nu.",
      };
    }
    return { status: "success" };
  } catch {
    console.error("Brevet kunde inte tas bort.");
    return {
      status: "error",
      message: "Brevet kunde inte tas bort. Försök igen.",
    };
  }
}

/** Breven visas på CV och brev och öppnas från jobbkorten. */
function revalidateLetters() {
  revalidatePath("/documents");
  revalidatePath("/dashboard");
}
