import { describe, expect, it } from "vitest";

import { parseJobDescription } from "@/lib/job-description";

describe("parseJobDescription", () => {
  it("delar upp annonsen i rubriker, stycken och listor", () => {
    expect(
      parseJobDescription(
        "Om jobbet\nVi söker en erfaren webbdesigner.\n\nDu har:\n• Körkort\n- Vana av React\n\nVälkommen med din ansökan!",
      ),
    ).toEqual([
      { type: "heading", text: "Om jobbet" },
      { type: "paragraph", text: "Vi söker en erfaren webbdesigner." },
      { type: "heading", text: "Du har:" },
      { type: "list", items: ["Körkort", "Vana av React"] },
      { type: "paragraph", text: "Välkommen med din ansökan!" },
    ]);
  });

  it("håller ihop korta faktarader och gör bara den första till rubrik", () => {
    expect(
      parseJobDescription(
        "Kreativ webbdesigner\nPlats: Linköping\nOmfattning: Heltid\nVerktyg\nFigma\nPhotoshop",
      ),
    ).toEqual([
      { type: "heading", text: "Kreativ webbdesigner" },
      { type: "paragraph", text: "Plats: Linköping\nOmfattning: Heltid" },
      { type: "heading", text: "Verktyg" },
      { type: "paragraph", text: "Figma\nPhotoshop" },
    ]);
  });

  it("delar en lång text utan radbrytningar mellan meningar", () => {
    const sentence =
      "Vi bygger tjänster som används av många människor varje dag.";
    const text = Array.from({ length: 20 }, () => sentence).join(" ");
    const blocks = parseJobDescription(text);

    expect(blocks.length).toBeGreaterThan(3);
    expect(
      blocks
        .map((block) => (block.type === "list" ? "" : block.text))
        .join(" "),
    ).toBe(text);
    for (const block of blocks) {
      expect(block.type === "paragraph" && block.text.endsWith(".")).toBe(true);
    }
  });

  it("sätter ihop rader som är brutna mitt i en mening", () => {
    expect(
      parseJobDescription(
        "Vi behandlar cirka 50 000 patienter per år, varav cirka tjugo\nprocent läggs in på sjukhuset.",
      ),
    ).toEqual([
      {
        type: "paragraph",
        text: "Vi behandlar cirka 50 000 patienter per år, varav cirka tjugo procent läggs in på sjukhuset.",
      },
    ]);
  });

  it("klarar tom text", () => {
    expect(parseJobDescription(" \n ")).toEqual([]);
  });
});
