import { describe, expect, it, vi } from "vitest";

import { cvContentErrors, CV_LIMITS } from "@/lib/validation/cv-document";
import { toCvContent, type CvImport } from "@/lib/validation/cv-import";

const job = {
  title: "Utvecklare",
  employer: "Exempelbolaget",
  location: "Linköping",
  start: "2020-01",
  end: "2022",
  current: false,
  description: "- Byggde kundportal\n- Ledde två personer",
};

const base: CvImport = {
  name: "Anna Andersson",
  headline: "Utvecklare",
  email: "anna@exempel.se",
  phone: "070-000 00 00",
  location: "Linköping",
  links: ["linkedin.com/in/anna"],
  summary: "Nyfiken.",
  experience: [job],
  education: [],
  projects: [],
  skills: ["React"],
  languages: [{ name: "Svenska", level: "modersmål" }],
  other: "",
};

describe("AI-svar till CV-formuläret", () => {
  it("behåller texten och ger ett innehåll som går att spara", () => {
    const content = toCvContent(base);

    expect(content.experience[0]).toMatchObject(job);
    expect(content.links[0].url).toBe("https://linkedin.com/in/anna");
    expect(cvContentErrors(content)).toEqual({});
  });

  it("tömmer värden som inte är giltiga i stället för att fälla hela CV:t", () => {
    const content = toCvContent({
      ...base,
      email: "ingen e-post",
      links: ["javascript:alert(1)", "inte en länk"],
      experience: [{ ...job, start: "mars 2020", end: "nu" }],
      projects: [
        { title: "Karta", url: "javascript:alert(1)", description: "" },
      ],
    });

    expect(content.email).toBe("");
    expect(content.links).toEqual([]);
    expect(content.experience[0]).toMatchObject({ start: "", end: "" });
    expect(content.projects[0].url).toBe("");
    expect(cvContentErrors(content)).toEqual({});
  });

  it("kortar för långa texter och listor", () => {
    const content = toCvContent({
      ...base,
      summary: "a".repeat(5000),
      experience: Array.from({ length: 50 }, () => job),
      skills: Array.from({ length: 100 }, (_, index) => `Kompetens ${index}`),
    });

    expect(content.experience).toHaveLength(CV_LIMITS.experience);
    expect(new Set(content.experience.map(({ id }) => id)).size).toBe(
      CV_LIMITS.experience,
    );
    expect(content.skills).toHaveLength(CV_LIMITS.skills);
    expect(cvContentErrors(content)).toEqual({});
  });

  it("tar bort dubbletter, tomma poster och styrtecken", () => {
    const content = toCvContent({
      ...base,
      name: "Anna\u0000 Andersson",
      skills: ["React", "react", " ", "TypeScript"],
      languages: [{ name: "", level: "flytande" }],
    });

    expect(content.name).toBe("Anna Andersson");
    expect(content.skills).toEqual(["React", "TypeScript"]);
    expect(content.languages).toEqual([]);
  });

  it("nollställer slutdatumet för pågående jobb", () => {
    const content = toCvContent({
      ...base,
      experience: [{ ...job, end: "2022", current: true }],
    });

    expect(content.experience[0]).toMatchObject({ end: "", current: true });
  });

  it("sätter ihop meningar som bröts vid radens slut i filen", () => {
    const summary = (text: string) =>
      toCvContent({ ...base, summary: text }).summary;

    expect(
      summary(
        "Utvecklare med bakgrund i design. Jag arbetar med hela kedjan,\nfrån behovsanalys till driftsättning. Vana vid verktyg som React,\nNext.js och AI-\nassister.",
      ),
    ).toBe(
      "Utvecklare med bakgrund i design. Jag arbetar med hela kedjan, från behovsanalys till driftsättning. Vana vid verktyg som React, Next.js och AI-\nassister.",
    );
    expect(
      summary("Van att jobba med tillgänglighet, SEO och AI-\nassister"),
    ).toBe("Van att jobba med tillgänglighet, SEO och AI-assister");
    expect(
      summary("Jag har arbetat länge med både frontend-\noch backendkod"),
    ).toBe("Jag har arbetat länge med både frontend- och backendkod");
  });

  it.each([
    "- Byggde en kundportal i React och Next.js\n- Ledde två personer i teamet",
    "Ansvarade för hela utvecklingen av kundportalen.\nLedde ett team.",
    "Byggde en kundportal i React och Next.js\nLedde ett team på fyra personer",
    "\uf0b7 Byggde en kundportal i React och Next.js\n\uf0b7 ledde ett team",
    "● Byggde en kundportal i React och Next.js\n● ledde ett team",
    "Arbetat inom äldreomsorg i mer än 10 år\nAnsvarig för medicindelning",
    "B-körkort\nReferenser lämnas på begäran",
    "Ett första stycke som är tillräckligt långt\n\nett andra stycke",
  ])("behåller radbrytningarna i %j", (text) => {
    expect(toCvContent({ ...base, other: text }).other).toBe(text);
  });

  it("delar upp kompetenser som är grupperade på en rad", () => {
    const { skills } = toCvContent({
      ...base,
      skills: [
        "Frontend: React, Next.js, TypeScript, Tailwind CSS, shadcn/ui, Material UI, Three.js, Figma",
        "HTML,CSS",
        "Testning (enhet, e2e)",
        "CI/CD: GitHub Actions",
      ],
    });

    expect(skills).toEqual([
      "React",
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "shadcn/ui",
      "Material UI",
      "Three.js",
      "Figma",
      "HTML",
      "CSS",
      "Testning (enhet, e2e)",
      "CI/CD: GitHub Actions",
    ]);
  });

  it.each([
    { name: "Svenska", level: "och engelska" },
    { name: "Svenska och engelska", level: "" },
  ])("delar upp språken i %j", (language) => {
    const { languages } = toCvContent({ ...base, languages: [language] });

    expect(languages.map(({ name, level }) => [name, level])).toEqual([
      ["Svenska", ""],
      ["Engelska", ""],
    ]);
  });

  it.each<Partial<CvImport>>([
    { skills: [Array.from({ length: 41 }, (_, i) => `V${i}`).join(", ")] },
    { skills: ["Van vid att leda projekt ".repeat(5)] },
    { headline: "a".repeat(121) },
    { experience: [{ ...job, description: "a".repeat(2001) }] },
    { experience: [{ ...job, start: "våren 2020" }] },
    { email: "ingen e-post" },
  ])("säger till när något inte kunde föras över", (changes) => {
    const onLoss = vi.fn();

    toCvContent(base, onLoss);
    expect(onLoss).not.toHaveBeenCalled();
    toCvContent({ ...base, ...changes }, onLoss);
    expect(onLoss).toHaveBeenCalled();
  });

  it("förstår datum som skrivits på andra sätt", () => {
    const { experience } = toCvContent({
      ...base,
      experience: [{ ...job, start: "2020-3", end: "2021-11-30" }],
    });

    expect(experience[0]).toMatchObject({ start: "2020-03", end: "2021-11" });
  });

  it("behåller gruppnamn som behövs för att förstå delarna", () => {
    expect(
      toCvContent({
        ...base,
        skills: [
          "Truckkort: A1, A4, B1",
          "Körkort: B, BE",
          "Verktyg: Git, npm",
        ],
      }).skills,
    ).toEqual(["Truckkort: A1, A4, B1", "Körkort: B, BE", "Git", "npm"]);
  });

  it.each([
    "Svenska och engelska i tal och skrift",
    "Svenska, modersmål",
    "Svenska (tal och skrift)",
  ])("delar inte språket %j", (name) => {
    const { languages } = toCvContent({
      ...base,
      languages: [{ name, level: "" }],
    });

    expect(languages.map((language) => language.name)).toEqual([name]);
  });
});
