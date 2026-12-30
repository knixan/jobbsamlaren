import { describe, expect, it } from "vitest";

import { inferWorkplaceType } from "@/integrations/shared/infer-workplace";

const infer = (description: string, title = "Systemutvecklare") =>
  inferWorkplaceType({ title, description });

describe("inferWorkplaceType", () => {
  it.each([
    ["Du arbetar helt på distans.", "REMOTE"],
    ["Plats: Distans – du arbetar hemifrån", "REMOTE"],
    ["This is a fully remote position.", "REMOTE"],
    ["Arbetssätt: distansarbete", "REMOTE"],
    ["Plats: Stockholm (hybrid, 2-3 dagar på plats)", "HYBRID"],
    ["Central Stockholm, with a hybrid working model", "HYBRID"],
    ["Jobba hemifrån oavsett var i landet du befinner dig.", "REMOTE"],
    ["Arbetsform: Hybrid, med arbete på plats tre dagar i veckan", "HYBRID"],
    ["Work Model: Hybrid – Up to 25% remote work", "HYBRID"],
    ["Vi erbjuder möjlighet till distansarbete.", "HYBRID"],
    ["Möjlighet att arbeta hemifrån två dagar i veckan.", "HYBRID"],
    ["Arbetet utförs på plats på vårt kontor.", "ONSITE"],
    ["Det finns inga möjligheter till distansarbete.", "ONSITE"],
    ["Du kan inte arbeta hemifrån i den här rollen.", "ONSITE"],
  ])("%s → %s", (text, expected) => {
    expect(infer(text)).toBe(expected);
  });

  it.each([
    "Du bygger lösningar i hybrid cloud.",
    "Du ger remote support till våra kunder.",
    "Vi har flera medarbetare på distans runt om i landet.",
    "Berätta om du föredrar på plats, hybrid eller remote.",
    "Vi söker dig som gillar React.",
  ])("gissar inte på %s", (text) => {
    expect(infer(text)).toBe("UNKNOWN");
  });

  it("läser arbetsformen ur titeln", () => {
    expect(infer("", "Fullstackutvecklare (Remote)")).toBe("REMOTE");
    expect(infer("", "Säljare på distans – jobba hemifrån")).toBe("UNKNOWN");
    expect(infer("", "Hybrid Cloud Engineer")).toBe("UNKNOWN");
  });
});
