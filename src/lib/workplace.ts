import type { Prisma } from "@/generated/prisma/client";

export type KnownWorkplace = "REMOTE" | "HYBRID" | "ONSITE";

/** Varifrån arbetsformen kommer. Bara "source" är säker, resten är tolkat. */
export type WorkplaceBasis = "source" | "ai" | "text";

type WorkplaceFields = {
  job: { workplaceType: string; workplaceInferred: boolean };
  /** AI-klassificeringens bedömning för matchningen. */
  aiWorkplaceType: string | null;
};

const LABELS: Record<KnownWorkplace, string> = {
  REMOTE: "Distans",
  HYBRID: "Hybrid",
  ONSITE: "På plats",
};

const BASIS_SUFFIX: Record<WorkplaceBasis, string> = {
  source: "",
  ai: " enligt AI",
  text: " enligt annonstexten",
};

function known(value: string | null): KnownWorkplace | null {
  return value !== null && value in LABELS ? (value as KnownWorkplace) : null;
}

/**
 * Arbetsformen som gäller för en matchning: källans uppgift först, sedan AI:ns
 * bedömning och sist det som lästs ur annonstexten. Null när ingen vet.
 * Samma ordning som i workplaceWhere, så att chip och filter stämmer överens.
 */
export function effectiveWorkplace({
  job,
  aiWorkplaceType,
}: WorkplaceFields): { type: KnownWorkplace; basis: WorkplaceBasis } | null {
  const jobType = known(job.workplaceType);
  if (jobType && !job.workplaceInferred) {
    return { type: jobType, basis: "source" };
  }
  const aiType = known(aiWorkplaceType);
  if (aiType) return { type: aiType, basis: "ai" };
  return jobType ? { type: jobType, basis: "text" } : null;
}

/** Filtret Arbetsform, med samma ordning som effectiveWorkplace. */
export function workplaceWhere(
  workplace: KnownWorkplace,
): Prisma.JobMatchWhereInput {
  return {
    OR: [
      { job: { workplaceType: workplace, workplaceInferred: false } },
      {
        workplaceType: workplace,
        job: {
          OR: [{ workplaceType: "UNKNOWN" }, { workplaceInferred: true }],
        },
      },
      {
        // AI:n sparar aldrig UNKNOWN, utan null.
        workplaceType: null,
        job: { workplaceType: workplace, workplaceInferred: true },
      },
    ],
  };
}

export function workplaceLabel(
  workplace: ReturnType<typeof effectiveWorkplace>,
) {
  return workplace
    ? `${LABELS[workplace.type]}${BASIS_SUFFIX[workplace.basis]}`
    : "Arbetsform ej angiven";
}
