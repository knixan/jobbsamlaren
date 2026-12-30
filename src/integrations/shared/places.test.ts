import { describe, expect, it } from "vitest";

import {
  isKnownPlace,
  matchesPlaces,
  suggestPlace,
} from "@/integrations/shared/places";

const job = (places: string[], title = "Kock", description = "") => ({
  title,
  description,
  places,
});

describe("matchesPlaces", () => {
  it.each([
    [["Linköping"], ["Linkoping", "Östergötlands län"], true],
    [["Östergötland"], ["Kisa", "Kinda", "Östergötlands län"], true],
    [["Linköping"], ["Kisa", "Kinda", "Östergötlands län"], false],
    [["Mottala"], ["Stockholm", "Stockholms län"], false],
    [["Sverige", "Mjölby"], ["Kiruna"], true],
    [["Linköping"], [], false],
  ])("%j mot %j ger %s", (locations, places, expected) => {
    expect(matchesPlaces(locations, job(places))).toBe(expected);
  });

  it("hittar en mindre ort i annonstexten", () => {
    const text = "Butiken ligger i Mantorp.";
    expect(matchesPlaces(["Mantorp"], job(["Mjölby"], "Kock", text))).toBe(
      true,
    );
  });

  it("räknar inte en kommun som bara nämns i texten", () => {
    const text = "Vi har även kontor i Linköping.";
    expect(matchesPlaces(["Linköping"], job(["Solna"], "Kock", text))).toBe(
      false,
    );
  });

  it("använder titeln när annonsen saknar ort", () => {
    expect(
      matchesPlaces(
        ["Norrköping"],
        job([], "CNC-tekniker Norrköping/Finspång"),
      ),
    ).toBe(true);
  });
});

describe("kända platser", () => {
  it.each(["Motala", "östergötland", "Skåne län", "Sverige"])(
    "känner igen %s",
    (place) => expect(isKnownPlace(place)).toBe(true),
  );

  it("föreslår närmaste kommun, men bara när den är nära", () => {
    expect(suggestPlace("Mottala")).toBe("Motala");
    expect(suggestPlace("norköping")).toBe("Norrköping");
    expect(suggestPlace("värderstad")).toBeNull();
  });
});
