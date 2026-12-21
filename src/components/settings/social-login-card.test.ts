import { describe, expect, it } from "vitest";

import { formatProviderNames } from "@/components/settings/social-login-card";

describe("namnen på inloggningstjänsterna", () => {
  it("skriver en, två och tre tjänster som svensk text", () => {
    expect(formatProviderNames([])).toBe("en annan tjänst");
    expect(formatProviderNames(["google"])).toBe("Google");
    expect(formatProviderNames(["google", "linkedin"])).toBe(
      "Google och LinkedIn",
    );
    expect(formatProviderNames(["google", "facebook", "linkedin"])).toBe(
      "Google, Facebook och LinkedIn",
    );
  });
});
