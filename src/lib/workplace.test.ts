import { describe, expect, it } from "vitest";

import {
  effectiveWorkplace,
  workplaceLabel,
  workplaceWhere,
} from "@/lib/workplace";

const label = (
  workplaceType: string,
  workplaceInferred: boolean,
  aiWorkplaceType: string | null = null,
) =>
  workplaceLabel(
    effectiveWorkplace({
      job: { workplaceType, workplaceInferred },
      aiWorkplaceType,
    }),
  );

describe("arbetsformen på jobbkortet", () => {
  it("litar på källan före AI och annonstext", () => {
    expect(label("ONSITE", false, "REMOTE")).toBe("På plats");
  });

  it("säger när arbetsformen är tolkad", () => {
    expect(label("HYBRID", true)).toBe("Hybrid enligt annonstexten");
    expect(label("HYBRID", true, "REMOTE")).toBe("Distans enligt AI");
    expect(label("UNKNOWN", false, "REMOTE")).toBe("Distans enligt AI");
  });

  it("säger när ingen vet", () => {
    expect(label("UNKNOWN", false)).toBe("Arbetsform ej angiven");
  });
});

/** Prövar ett Prisma-filter mot en rad, för de villkor som workplaceWhere har. */
function matches(where: object, row: object): boolean {
  return Object.entries(where).every(([key, condition]) => {
    if (key === "OR") {
      return (condition as object[]).some((option) => matches(option, row));
    }
    const value = (row as Record<string, unknown>)[key];
    return condition !== null && typeof condition === "object"
      ? matches(condition, value as object)
      : value === condition;
  });
}

describe("filtret Arbetsform", () => {
  const types = ["REMOTE", "HYBRID", "ONSITE"] as const;
  const rows = [...types, "UNKNOWN"].flatMap((jobType) =>
    [true, false].flatMap((workplaceInferred) =>
      [...types, null].map((aiWorkplaceType) => ({
        job: { workplaceType: jobType, workplaceInferred },
        workplaceType: aiWorkplaceType,
      })),
    ),
  );

  it.each(types)("visar samma jobb som chipet %s", (type) => {
    const filtered = rows.filter((row) => matches(workplaceWhere(type), row));
    const labelled = rows.filter(
      ({ job, workplaceType }) =>
        effectiveWorkplace({ job, aiWorkplaceType: workplaceType })?.type ===
        type,
    );

    expect(filtered).toEqual(labelled);
    expect(filtered.length).toBeGreaterThan(0);
  });
});
