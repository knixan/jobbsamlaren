import { describe, expect, it } from "vitest";

import { searchProfileSchema } from "@/lib/validation/search-profile";

const giltigProfil = {
  id: "cjld2cjxh0000qzrmn831i7rn",
  name: "Frontend i Stockholm",
  roles: "Frontendutvecklare",
  keywords: "React",
  locations: "Stockholm",
  workplaceTypes: ["HYBRID"],
  excludedTerms: "",
  sourceSlugs: ["platsbanken"],
  active: true,
};

describe("searchProfileSchema, roller och nyckelord", () => {
  it("godkänner en profil utan roller", () => {
    const parsed = searchProfileSchema.parse({ ...giltigProfil, roles: "" });

    expect(parsed.roles).toEqual([]);
  });

  it("räknar bara kommatecken och mellanslag som inga roller", () => {
    expect(
      searchProfileSchema.parse({ ...giltigProfil, roles: " , ," }).roles,
    ).toEqual([]);
  });

  it("godkänner en profil med bara roller", () => {
    const parsed = searchProfileSchema.parse({ ...giltigProfil, keywords: "" });

    expect(parsed.keywords).toEqual([]);
  });

  it("kräver minst en roll eller ett nyckelord", () => {
    const result = searchProfileSchema.safeParse({
      ...giltigProfil,
      roles: "",
      keywords: "",
    });

    expect(result.error?.issues[0]?.message).toBe(
      "Ange minst en roll eller ett nyckelord.",
    );
  });
});

describe("searchProfileSchema, okända orter", () => {
  it("tillåter dem bara när kryssrutan är ikryssad", () => {
    const allow = (value?: string | null) =>
      searchProfileSchema.safeParse({
        ...giltigProfil,
        allowUnknownLocations: value,
      });

    expect(allow("true").data?.allowUnknownLocations).toBe(true);
    expect(allow(null).data?.allowUnknownLocations).toBe(false);
    expect(allow().data?.allowUnknownLocations).toBe(false);
    expect(allow("ja").success).toBe(false);
  });
});

describe("searchProfileSchema, högsta erfarenhetskrav", () => {
  it("gör ett tömt fält till null, så att ett sparat krav kan tas bort", () => {
    const parsed = searchProfileSchema.parse({
      ...giltigProfil,
      maxExperienceYears: "",
    });

    expect(parsed.maxExperienceYears).toBeNull();
  });

  it("gör ett saknat fält till null, inte 0", () => {
    expect(
      searchProfileSchema.parse({ ...giltigProfil, maxExperienceYears: null })
        .maxExperienceYears,
    ).toBeNull();
    expect(
      searchProfileSchema.parse(giltigProfil).maxExperienceYears,
    ).toBeNull();
  });

  it("tar emot antal år som text från formuläret", () => {
    expect(
      searchProfileSchema.parse({ ...giltigProfil, maxExperienceYears: "3" })
        .maxExperienceYears,
    ).toBe(3);
    expect(
      searchProfileSchema.parse({ ...giltigProfil, maxExperienceYears: "0" })
        .maxExperienceYears,
    ).toBe(0);
  });

  it("nekar fler än 50 år och decimaler", () => {
    expect(
      searchProfileSchema.safeParse({
        ...giltigProfil,
        maxExperienceYears: "51",
      }).success,
    ).toBe(false);
    expect(
      searchProfileSchema.safeParse({
        ...giltigProfil,
        maxExperienceYears: "2.5",
      }).success,
    ).toBe(false);
  });

  it("säger till om för många nyckelord i stället för att kasta resten", () => {
    const keywords = (count: number) =>
      searchProfileSchema.safeParse({
        ...giltigProfil,
        keywords: Array.from({ length: count }, (_, i) => `Ord ${i}`).join(","),
      });

    expect(keywords(30).data?.keywords).toHaveLength(30);
    expect(keywords(31).error?.issues[0].message).toContain("Högst 30");
  });
});
