import { describe, expect, it } from "vitest";

import { aiRequirements } from "@/lib/ai-requirements";

describe("krav för AI-funktionerna", () => {
  it("kräver nyckel för båda när nyckeln saknas", () => {
    const result = aiRequirements({
      hasGeminiKey: false,
      hasLetterFacts: true,
    });

    expect(result.classify?.href).toBe("/settings");
    expect(result.importCv?.href).toBe("/settings");
    expect(result.coverLetter?.href).toBe("/settings");
  });

  it("kräver CV eller Om mig för brevet men inte för rankningen", () => {
    const result = aiRequirements({
      hasGeminiKey: true,
      hasLetterFacts: false,
    });

    expect(result.classify).toBeNull();
    expect(result.coverLetter?.href).toBe("/documents");
  });

  it("kräver inget när allt finns", () => {
    expect(
      aiRequirements({ hasGeminiKey: true, hasLetterFacts: true }),
    ).toEqual({ classify: null, importCv: null, coverLetter: null });
  });
});
