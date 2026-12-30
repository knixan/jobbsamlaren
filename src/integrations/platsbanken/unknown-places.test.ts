import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { findUnknownPlaces } from "@/integrations/platsbanken/unknown-places";

const concepts = (location: string[]) =>
  Response.json({ total: { value: 0 }, freetext_concepts: { location } });

describe("findUnknownPlaces", () => {
  afterEach(() => vi.restoreAllMocks());

  it("frågar bara om orter som inte är kommuner eller län", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) =>
        concepts(
          new URL(String(input)).searchParams.get("q") === "Mantorp"
            ? ["mantorp"]
            : [],
        ),
      );

    await expect(
      findUnknownPlaces(["Linköping", "Östergötland", "Mantorp", "Mottala"]),
    ).resolves.toEqual(["Mottala"]);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("stoppar inte sparandet när Platsbanken är nere", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("timeout"));

    await expect(findUnknownPlaces(["Mottala"])).resolves.toEqual([]);
  });
});
