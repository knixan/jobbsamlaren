import { describe, expect, it } from "vitest";

import { effectiveWorkplace, workplaceLabel } from "@/lib/workplace";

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
