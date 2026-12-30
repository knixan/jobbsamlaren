import { describe, expect, it } from "vitest";

import { EXAMPLE_CV } from "@/components/documents/example-documents";
import type { SavedCv } from "@/data/cv";
import { DEFAULT_DOCUMENT_DESIGN } from "@/lib/document-design";
import { cvToLetterText, hasCvFacts, hasLetterFacts } from "@/lib/letter-facts";
import { emptyCvContent, type CvContent } from "@/lib/validation/cv-document";

const empty = emptyCvContent({ name: "Anna", email: "anna@exempel.se" });
const noProfile = { experience: "", projects: "", education: "" };

function saved(content: Partial<CvContent>): SavedCv {
  return {
    status: "ok",
    content: { ...empty, ...content },
    design: DEFAULT_DOCUMENT_DESIGN,
    savedAt: "2026-12-30T10:00:00.000Z",
  };
}

describe("Underlag för personligt brev", () => {
  it("räcker inte med ett CV utan jobb, utbildning och projekt", () => {
    const cv = saved({ headline: "Utvecklare", skills: ["React"] });

    expect(hasCvFacts(cv)).toBe(false);
    expect(hasLetterFacts(cv, null)).toBe(false);
  });

  it.each(["experience", "education", "projects"] as const)(
    "räcker med %s i CV:t",
    (section) => {
      const cv = saved({ [section]: EXAMPLE_CV[section].slice(0, 1) });

      expect(hasLetterFacts(cv, null)).toBe(true);
    },
  );

  it.each(["experience", "projects", "education"] as const)(
    "räcker med %s i Om mig",
    (field) => {
      const profile = { ...noProfile, [field]: "Butikssäljare i två år." };

      expect(hasLetterFacts({ status: "missing" }, profile)).toBe(true);
      expect(hasLetterFacts({ status: "invalid" }, profile)).toBe(true);
    },
  );

  it("räcker inte med ett tomt Om mig eller ett CV som inte går att läsa", () => {
    expect(hasLetterFacts({ status: "missing" }, noProfile)).toBe(false);
    expect(hasLetterFacts({ status: "missing" }, null)).toBe(false);
    expect(hasLetterFacts({ status: "invalid" }, null)).toBe(false);
  });
});

describe("CV:t som text till AI", () => {
  it("tar med det som brevet behöver", () => {
    const text = cvToLetterText({
      ...EXAMPLE_CV,
      skills: ["Budget", "Planering"],
      languages: [
        { id: "1", name: "Svenska", level: "Modersmål" },
        { id: "2", name: "Tyska", level: "" },
      ],
    });

    expect(text).toContain("Yrkestitel:\nProjektledare");
    expect(text).toContain("- Koordinator, Kommunen, 2017 – 2021\nPlanerade");
    expect(text).toContain("- Projektledning, Yrkeshögskolan, 2015 – 2017");
    expect(text).toContain("- Ny bokningstjänst\nLedde arbetet");
    expect(text).toContain("Kompetenser:\nBudget, Planering");
    expect(text).toContain("Språk:\nSvenska (Modersmål), Tyska");
  });

  it("tar aldrig med kontaktuppgifter, länkar, orter eller Övrigt", () => {
    const text = cvToLetterText({
      ...EXAMPLE_CV,
      email: "hemlig@exempel.se",
      phone: "070-123 45 67",
      location: "Hemgatan 1",
      links: [{ id: "1", url: "https://exempel.se/profil" }],
      experience: EXAMPLE_CV.experience.map((item) => ({
        ...item,
        location: "Jobborten",
      })),
      projects: EXAMPLE_CV.projects.map((item) => ({
        ...item,
        url: "https://exempel.se/projekt",
      })),
      other: "Referens: Bo Berg",
    });

    for (const secret of [
      "hemlig@",
      "070-123",
      "Hemgatan",
      "exempel.se",
      "Jobborten",
      "Bo Berg",
    ]) {
      expect(text).not.toContain(secret);
    }
  });

  it("utelämnar tomma avsnitt", () => {
    expect(cvToLetterText(empty)).toBe("");
    expect(cvToLetterText({ ...empty, skills: ["React"] })).toBe(
      "Kompetenser:\nReact",
    );
  });

  it("kapar varje avsnitt för sig, så att de senare kommer med", () => {
    const [job] = EXAMPLE_CV.experience;
    const text = cvToLetterText({
      ...EXAMPLE_CV,
      experience: Array.from({ length: 20 }, () => ({
        ...job!,
        description: "x".repeat(2000),
      })),
    });

    expect(text.length).toBeLessThan(15_000);
    expect(text).toContain("Ny bokningstjänst");
  });
});
