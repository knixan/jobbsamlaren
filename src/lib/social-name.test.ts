import { describe, expect, it } from "vitest";

import { FALLBACK_SOCIAL_NAME, safeSocialName } from "@/lib/social-name";

describe("namnet från Google, Facebook och LinkedIn", () => {
  it("behåller ett vanligt namn", () => {
    expect(safeSocialName("Anna Andersson")).toBe("Anna Andersson");
  });

  it("tar bort mellanslag runt namnet", () => {
    expect(safeSocialName("  Åsa Öberg ")).toBe("Åsa Öberg");
  });

  it("använder ett neutralt namn när namnet saknas", () => {
    expect(safeSocialName(undefined)).toBe(FALLBACK_SOCIAL_NAME);
    expect(safeSocialName("")).toBe(FALLBACK_SOCIAL_NAME);
    expect(safeSocialName(null)).toBe(FALLBACK_SOCIAL_NAME);
  });

  it("använder ett neutralt namn när namnet är för kort", () => {
    expect(safeSocialName("A")).toBe(FALLBACK_SOCIAL_NAME);
  });

  it("släpper aldrig igenom en länk eller e-postadress som namn", () => {
    expect(safeSocialName("Vinn pengar på falsk-bank.se")).toBe(
      FALLBACK_SOCIAL_NAME,
    );
    expect(safeSocialName("anna@exempel.se")).toBe(FALLBACK_SOCIAL_NAME);
  });

  it("använder ett neutralt namn när namnet är för långt", () => {
    expect(safeSocialName("A".repeat(81))).toBe(FALLBACK_SOCIAL_NAME);
  });

  it("godkänner själva reservnamnet i namnkontrollen", () => {
    expect(safeSocialName(FALLBACK_SOCIAL_NAME)).toBe(FALLBACK_SOCIAL_NAME);
  });
});
