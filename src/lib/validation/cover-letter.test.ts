import { describe, expect, it } from "vitest";

import { DEFAULT_DOCUMENT_DESIGN } from "@/lib/document-design";
import {
  coverLetterResponseSchema,
  generateCoverLetterRequestSchema,
  LETTER_BODY_MAX,
  LETTER_TITLE_MAX,
  saveCoverLetterSchema,
} from "@/lib/validation/cover-letter";

describe("Validering av personligt brev-begäran", () => {
  it("accepterar giltig begäran", () => {
    const result = generateCoverLetterRequestSchema.safeParse({
      jobId: "cm1234567890abcde",
      searchProfileId: "cm1234567890fghij",
    });
    expect(result.success).toBe(true);
  });

  it("avvisar ogiltigt jobb-id", () => {
    expect(
      generateCoverLetterRequestSchema.safeParse({
        jobId: "not-a-cuid",
        searchProfileId: "cm1234567890fghij",
      }).success,
    ).toBe(false);
  });
});

describe("Validering av personligt brev-svar", () => {
  it("accepterar giltigt svar", () => {
    const result = coverLetterResponseSchema.safeParse({
      coverLetter: "A".repeat(200),
    });
    expect(result.success).toBe(true);
  });

  it("avvisar för kort brev", () => {
    expect(
      coverLetterResponseSchema.safeParse({ coverLetter: "Kort" }).success,
    ).toBe(false);
  });

  it("avvisar för långt brev", () => {
    expect(
      coverLetterResponseSchema.safeParse({
        coverLetter: "A".repeat(10_001),
      }).success,
    ).toBe(false);
  });
});

describe("Validering av brev som sparas", () => {
  const letter = {
    title: "Projektledare",
    body: "Hej!",
    design: DEFAULT_DOCUMENT_DESIGN,
    jobId: null,
    target: null,
  };

  it("godtar ett eget brev och tar bort luft runt texten", () => {
    const parsed = saveCoverLetterSchema.parse({
      ...letter,
      title: "  Projektledare ",
      body: "\nHej!\n\nMed vänlig hälsning\n",
    });

    expect(parsed.title).toBe("Projektledare");
    expect(parsed.body).toBe("Hej!\n\nMed vänlig hälsning");
  });

  it.each([
    ["tomt namn", { title: " " }, "Ge brevet ett namn."],
    ["tomt brev", { body: " " }, "Brevet är tomt."],
    ["för långt namn", { title: "a".repeat(LETTER_TITLE_MAX + 1) }, "högst"],
    ["för långt brev", { body: "a".repeat(LETTER_BODY_MAX + 1) }, "högst"],
    [
      "färg som inte är en hexkod",
      { design: { template: "modern", accentColor: "red;x:y" } },
      "hexkod",
    ],
  ])("nekar %s", (_name, changes, message) => {
    const result = saveCoverLetterSchema.safeParse({ ...letter, ...changes });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain(message);
  });

  it("nekar ogiltiga id:n", () => {
    const target = { id: "inte-ett-id", savedAt: "2026-12-29T18:00:00.000Z" };

    expect(saveCoverLetterSchema.safeParse({ ...letter, target }).success).toBe(
      false,
    );
    expect(
      saveCoverLetterSchema.safeParse({ ...letter, jobId: "x" }).success,
    ).toBe(false);
  });
});
