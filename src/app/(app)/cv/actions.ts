"use server";

import "server-only";

import { checkCvFile, readCvText } from "@/lib/cv-file";
import { getCurrentUserForMutation } from "@/lib/session";
import type { CvProfileSuggestion } from "@/lib/validation/cv";
import { AiRateLimitError, analyzeCvForUser } from "@/services/ai/analyze-cv";
import {
  geminiErrorResponse,
  logGeminiError,
} from "@/services/ai/gemini-errors";

export type CvAnalysisState = {
  status: "idle" | "success" | "error";
  message: string;
  suggestions: CvProfileSuggestion[];
};

export async function analyzeCvAction(
  _previousState: CvAnalysisState,
  formData: FormData,
): Promise<CvAnalysisState> {
  const checked = checkCvFile(formData.get("cv"));
  if (!checked.ok) {
    return errorState(checked.message);
  }

  // Undantag från ordningen i AGENTS.md: inloggningen kontrolleras före
  // inläsningen av filen, eftersom det är den dyra delen. Annars kan den som
  // inte är inloggad få servern att läsa in stora PDF:er om och om igen.
  const user = await getCurrentUserForMutation();
  if (!user) {
    return errorState("Du måste vara inloggad för att analysera ett CV.");
  }

  const read = await readCvText(checked.file, { keepLineBreaks: false });
  if (!read.ok) {
    return errorState(read.message);
  }

  try {
    const result = await analyzeCvForUser(user.id, read.text);
    return {
      status: "success",
      message: `${result.profiles.length} profilförslag baserade på ditt CV.`,
      suggestions: result.profiles,
    };
  } catch (error) {
    if (error instanceof AiRateLimitError) {
      return errorState(error.message);
    }
    logGeminiError("CV-analys", error);
    const geminiError = geminiErrorResponse(error);
    if (geminiError) {
      return errorState(geminiError.message);
    }
    return errorState("CV-analysen misslyckades. Försök igen.");
  }
}

function errorState(message: string): CvAnalysisState {
  return { status: "error", message, suggestions: [] };
}
