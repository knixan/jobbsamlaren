import { describe, expect, it } from "vitest";

import { contrastRatio, hexToHsv, hsvToHex, isHexColor } from "@/lib/color";
import {
  ACCENT_COLORS,
  documentColors,
  MIN_TEXT_CONTRAST,
} from "@/lib/document-design";

const extremes = [
  "#ffffff",
  "#000000",
  "#ffff00",
  "#fff6d9",
  "#00ff00",
  "#ff0000",
  "#0000ff",
  "#777777",
  "#767676",
  "#1abc9c",
];

describe("Färger i dokumenten", () => {
  it.each([...extremes, ...ACCENT_COLORS.map(({ value }) => value)])(
    "ger läsbar text med färgen %s",
    (color) => {
      const colors = documentColors(color);

      expect(
        contrastRatio(colors.onAccent, colors.accent),
      ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(
        contrastRatio(colors.accentText, "#ffffff"),
      ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      expect(
        contrastRatio(colors.accentText, colors.tint),
      ).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
      // --doc-soft i document.css: kontaktuppgifterna i mallen Nordisk.
      expect(contrastRatio("#555c68", colors.tint)).toBeGreaterThanOrEqual(
        MIN_TEXT_CONTRAST,
      );
    },
  );

  it("ändrar inte en färg som redan går att läsa", () => {
    expect(documentColors("#1f3a5f")).toMatchObject({
      accent: "#1f3a5f",
      accentText: "#1f3a5f",
      onAccent: "#ffffff",
    });
  });

  it("räknar kontrast som WCAG", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
  });

  it.each([...extremes, "#1f3a5f", "#9a4a2f"])(
    "omvandlar %s till HSV och tillbaka",
    (color) => {
      expect(hsvToHex(hexToHsv(color))).toBe(color);
    },
  );

  it("godtar bara sexsiffriga hexfärger", () => {
    expect(isHexColor("#1F3a5f")).toBe(true);
    expect(isHexColor("#fff")).toBe(false);
    expect(isHexColor("red")).toBe(false);
    expect(isHexColor("#1f3a5f;}")).toBe(false);
  });
});
