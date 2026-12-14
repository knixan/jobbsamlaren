"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { setMatchesProgress } from "@/data/job-applications";
import {
  dashboardMatchesWhere,
  selectedMatchesWhere,
  startOfDay,
} from "@/lib/dashboard-matches";
import { clearableMatchesWhere } from "@/lib/job-status";
import { prisma } from "@/lib/prisma";
import { requireCurrentUserForMutation } from "@/lib/session";
import {
  jobSelectionSchema,
  listFiltersSchema,
  selectedProgressSchema,
  type JobSelection,
  type SelectedProgress,
} from "@/lib/validation/job-selection";

const progressSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
  progress: z.enum(["UNREAD", "READ", "INTERESTED", "APPLIED", "DISMISSED"]),
});

export async function setJobProgressAction(formData: FormData) {
  const parsed = progressSchema.safeParse({
    jobId: formData.get("jobId"),
    searchProfileId: formData.get("searchProfileId"),
    progress: formData.get("progress"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  const { jobId, searchProfileId, progress } = parsed.data;
  // Sökta jobb följer med i samma transaktion, så att listorna alltid stämmer.
  await prisma.$transaction((tx) =>
    setMatchesProgress(tx, {
      userId: user.id,
      where: { jobId, searchProfileId },
      progress,
    }),
  );

  revalidatePath("/dashboard");
  revalidatePath("/applications");
}

const markOpenedSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
});

/** "Öppna annons": ett nytt jobb blir läst. Andra statusar rörs inte. */
export async function markJobOpenedAction(formData: FormData) {
  const parsed = markOpenedSchema.safeParse({
    jobId: formData.get("jobId"),
    searchProfileId: formData.get("searchProfileId"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  await prisma.jobMatch.updateMany({
    where: {
      jobId: parsed.data.jobId,
      searchProfileId: parsed.data.searchProfileId,
      searchProfile: { userId: user.id },
      progress: "UNREAD",
    },
    data: { progress: "READ" },
  });

  revalidatePath("/dashboard");
}

const deleteMatchSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
});

export async function deleteMatchAction(formData: FormData) {
  const parsed = deleteMatchSchema.safeParse({
    jobId: formData.get("jobId"),
    searchProfileId: formData.get("searchProfileId"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  // Döljs i stället för att raderas, annars skapar nästa synk matchningen igen.
  await prisma.jobMatch.updateMany({
    where: {
      jobId: parsed.data.jobId,
      searchProfileId: parsed.data.searchProfileId,
      searchProfile: { userId: user.id },
    },
    data: { hiddenAt: new Date() },
  });

  revalidatePath("/dashboard");
}

const restoreMatchSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
});

/** Tar tillbaka ett borttaget jobb. Statusen är kvar som innan. */
export async function restoreMatchAction(formData: FormData) {
  const parsed = restoreMatchSchema.safeParse({
    jobId: formData.get("jobId"),
    searchProfileId: formData.get("searchProfileId"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  await prisma.jobMatch.updateMany({
    where: {
      jobId: parsed.data.jobId,
      searchProfileId: parsed.data.searchProfileId,
      searchProfile: { userId: user.id },
    },
    data: { hiddenAt: null },
  });

  revalidatePath("/dashboard");
}

/** Sökprofilen och dashboardens filter (sök, plats, källa, arbetsform). */
const listSchema = z.object({
  searchProfileId: z.string().cuid(),
  filters: listFiltersSchema,
});

function parseList(formData: FormData) {
  const value = (name: string) => formData.get(name) ?? undefined;
  return listSchema.safeParse({
    searchProfileId: formData.get("searchProfileId"),
    filters: {
      q: value("q"),
      location: value("location"),
      source: value("source"),
      workplace: value("workplace"),
    },
  });
}

export type ClearMatchesActionState =
  | { status: "success"; count: number; hiddenAt: string }
  | { status: "error"; message: string };

/**
 * Rensar de nya jobben som syns med dashboardens filter, inga andra. Alla får
 * samma hiddenAt, så att rensningen kan ångras med undoClearMatchesAction.
 */
export async function clearNewMatchesAction(
  formData: FormData,
): Promise<ClearMatchesActionState> {
  const parsed = parseList(formData);
  if (!parsed.success) {
    return { status: "error", message: "Listan kunde inte rensas." };
  }

  const user = await requireCurrentUserForMutation();
  const hiddenAt = new Date();
  const { count } = await prisma.jobMatch.updateMany({
    where: {
      ...dashboardMatchesWhere({
        userId: user.id,
        searchProfileId: parsed.data.searchProfileId,
        filters: parsed.data.filters,
        startOfToday: startOfDay(),
      }),
      ...clearableMatchesWhere,
    },
    data: { hiddenAt },
  });

  revalidatePath("/dashboard");
  return { status: "success", count, hiddenAt: hiddenAt.toISOString() };
}

const undoClearSchema = z.object({
  searchProfileId: z.string().cuid(),
  hiddenAt: z.iso.datetime(),
});

export type UndoClearActionState =
  { status: "success" } | { status: "error"; message: string };

/** Ångrar en rensning: tar tillbaka jobben som fick just den tidsstämpeln. */
export async function undoClearMatchesAction(
  formData: FormData,
): Promise<UndoClearActionState> {
  const parsed = undoClearSchema.safeParse({
    searchProfileId: formData.get("searchProfileId"),
    hiddenAt: formData.get("hiddenAt"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message:
        "Rensningen kunde inte ångras. Ta tillbaka jobben under Borttagna.",
    };
  }

  const user = await requireCurrentUserForMutation();
  await prisma.jobMatch.updateMany({
    where: {
      searchProfileId: parsed.data.searchProfileId,
      searchProfile: { userId: user.id },
      hiddenAt: new Date(parsed.data.hiddenAt),
    },
    data: { hiddenAt: null },
  });

  revalidatePath("/dashboard");
  return { status: "success" };
}

/** Tar tillbaka alla borttagna jobb som syns med dashboardens filter. */
export async function restoreAllMatchesAction(formData: FormData) {
  const parsed = parseList(formData);
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  await prisma.jobMatch.updateMany({
    where: dashboardMatchesWhere({
      userId: user.id,
      searchProfileId: parsed.data.searchProfileId,
      filters: parsed.data.filters,
      startOfToday: startOfDay(),
      removed: true,
    }),
    data: { hiddenAt: null },
  });

  revalidatePath("/dashboard");
}

type SelectionError = { status: "error"; message: string };

const SELECTION_ERROR: SelectionError = {
  status: "error",
  message: "Jobben kunde inte ändras. Ladda om sidan och försök igen.",
};

export type SelectionActionState =
  { status: "success"; count: number } | SelectionError;

/** Sätter samma status på alla markerade jobb. */
export async function setSelectedProgressAction(
  selection: JobSelection,
  progress: SelectedProgress,
): Promise<SelectionActionState> {
  const parsed = jobSelectionSchema.safeParse(selection);
  const parsedProgress = selectedProgressSchema.safeParse(progress);
  if (!parsed.success || !parsedProgress.success) return SELECTION_ERROR;

  const user = await requireCurrentUserForMutation();
  const count = await prisma.$transaction((tx) =>
    setMatchesProgress(tx, {
      userId: user.id,
      where: selectedMatchesWhere({
        userId: user.id,
        selection: parsed.data,
        startOfToday: startOfDay(),
      }),
      progress: parsedProgress.data,
    }),
  );

  revalidatePath("/dashboard");
  revalidatePath("/applications");
  return { status: "success", count };
}

/**
 * Tar bort alla markerade jobb från listan. De får samma hiddenAt, så att det
 * kan ångras med undoClearMatchesAction.
 */
export async function hideSelectedMatchesAction(
  selection: JobSelection,
): Promise<ClearMatchesActionState> {
  const parsed = jobSelectionSchema.safeParse(selection);
  // Jobben under Borttagna är redan borttagna.
  if (!parsed.success || parsed.data.tab === "removed") return SELECTION_ERROR;

  const user = await requireCurrentUserForMutation();
  const hiddenAt = new Date();
  const { count } = await prisma.jobMatch.updateMany({
    where: selectedMatchesWhere({
      userId: user.id,
      selection: parsed.data,
      startOfToday: startOfDay(),
    }),
    data: { hiddenAt },
  });

  revalidatePath("/dashboard");
  return { status: "success", count, hiddenAt: hiddenAt.toISOString() };
}

/** Tar tillbaka alla markerade jobb under Borttagna. Statusen är som innan. */
export async function restoreSelectedMatchesAction(
  selection: JobSelection,
): Promise<SelectionActionState> {
  const parsed = jobSelectionSchema.safeParse(selection);
  if (!parsed.success || parsed.data.tab !== "removed") return SELECTION_ERROR;

  const user = await requireCurrentUserForMutation();
  const { count } = await prisma.jobMatch.updateMany({
    where: selectedMatchesWhere({
      userId: user.id,
      selection: parsed.data,
      startOfToday: startOfDay(),
    }),
    data: { hiddenAt: null },
  });

  revalidatePath("/dashboard");
  return { status: "success", count };
}
