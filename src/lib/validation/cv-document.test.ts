import { describe, expect, it } from "vitest";

import {
  CV_LIMITS,
  cvContentErrors,
  cvContentSchema,
  emptyCvContent,
  saveCvSchema,
} from "@/lib/validation/cv-document";

const empty = emptyCvContent({
  name: "Anna Andersson",
  email: "anna@exempel.se",
});

const job = {
  id: "a",
  title: "Utvecklare",
  employer: "Exempelbolaget",
  location: "",
  start: "2020-01",
  end: "2022",
  current: false,
  description: "",
};

describe("CV-innehåll", () => {
  it("godtar ett CV med bara namn", () => {
    expect(cvContentSchema.safeParse({ ...empty, email: "" }).success).toBe(
      true,
    );
  });

  it("pekar ut fältet som är fel", () => {
    expect(
      cvContentErrors({
        ...empty,
        name: " ",
        email: "anna",
        experience: [job, { ...job, title: "" }],
      }),
    ).toEqual({
      name: "Fyll i ditt namn.",
      email: "Ange en giltig e-postadress.",
      "experience.1.title": "Fyll i en titel.",
    });
  });

  it.each(["", "2024", "2024-03"])("godtar datumet %j", (start) => {
    expect(
      cvContentErrors({ ...empty, experience: [{ ...job, start, end: "" }] }),
    ).toEqual({});
  });

  it.each(["2024-13", "24", "mars 2024", "2024-3"])(
    "nekar datumet %j",
    (start) => {
      expect(
        cvContentErrors({ ...empty, experience: [{ ...job, start, end: "" }] }),
      ).toHaveProperty(["experience.0.start"]);
    },
  );

  it("nekar slutdatum före startdatum, men inte för pågående jobb", () => {
    const wrong = { ...job, start: "2022-05", end: "2022-01" };

    expect(cvContentErrors({ ...empty, experience: [wrong] })).toHaveProperty([
      "experience.0.end",
    ]);
    expect(
      cvContentErrors({ ...empty, experience: [{ ...wrong, current: true }] }),
    ).toEqual({});
    // Bara år på det ena: samma år räknas som rätt ordning.
    expect(
      cvContentErrors({
        ...empty,
        experience: [{ ...job, start: "2022-05", end: "2022" }],
      }),
    ).toEqual({});
  });

  it("lägger till https:// på länkar", () => {
    const parsed = cvContentSchema.parse({
      ...empty,
      links: [{ id: "a", url: "linkedin.com/in/anna" }],
    });

    expect(parsed.links[0].url).toBe("https://linkedin.com/in/anna");
  });

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "data:text/html,x",
    "inte en länk",
  ])("nekar länken %j", (url) => {
    expect(
      cvContentErrors({ ...empty, links: [{ id: "a", url }] }),
    ).toHaveProperty(["links.0.url"]);
  });

  it("begränsar antalet poster", () => {
    expect(
      cvContentErrors({
        ...empty,
        skills: Array.from({ length: CV_LIMITS.skills + 1 }, () => "React"),
      }),
    ).toHaveProperty("skills");
  });

  it("kastar okända fält", () => {
    expect(cvContentSchema.parse({ ...empty, userId: "x" })).not.toHaveProperty(
      "userId",
    );
  });

  it("nekar okänd mall och färger som inte är hexkoder", () => {
    const save = (template: string, accentColor: string) =>
      saveCvSchema.safeParse({
        content: empty,
        design: { template, accentColor },
        savedAt: null,
      });

    expect(save("modern", "#1F3A5F").data?.design.accentColor).toBe("#1f3a5f");
    expect(save("okänd", "#1f3a5f").success).toBe(false);
    expect(save("modern", "red;background:url(x)").success).toBe(false);
  });
});
