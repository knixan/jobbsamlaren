import { describe, expect, it } from "vitest";

import { formatCvPeriod, formatCvUrl } from "@/lib/cv-format";

const period = (start: string, end: string, current = false) =>
  formatCvPeriod({ start, end, current });

describe("Datum och länkar i CV:t", () => {
  it("skriver månad och år på svenska", () => {
    expect(period("2020-01", "2024-05")).toBe("jan 2020 – maj 2024");
    expect(period("2020", "2024-12")).toBe("2020 – dec 2024");
  });

  it("visar pågående även om ett slutdatum finns kvar", () => {
    expect(period("2020", "2021", true)).toBe("2020 – pågående");
    expect(period("", "", true)).toBe("Pågående");
  });

  it("utelämnar det som saknas", () => {
    expect(period("2020", "")).toBe("2020");
    expect(period("", "2021")).toBe("2021");
    expect(period("2020", "2020")).toBe("2020");
    expect(period("", "")).toBe("");
  });

  it("kortar länkar", () => {
    expect(formatCvUrl("https://www.linkedin.com/in/anna/")).toBe(
      "linkedin.com/in/anna",
    );
  });
});
