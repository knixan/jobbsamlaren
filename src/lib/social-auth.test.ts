import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildSocialProviders, mapSocialProfile } from "@/lib/social-auth";

const originalEnvironment = { ...process.env };

describe("leverantörerna i better-auth", () => {
  beforeEach(() => {
    for (const prefix of ["GOOGLE", "FACEBOOK", "LINKEDIN"]) {
      delete process.env[`${prefix}_CLIENT_ID`];
      delete process.env[`${prefix}_CLIENT_SECRET`];
    }
  });

  afterEach(() => {
    process.env = { ...originalEnvironment };
  });

  it("slår inte på någon leverantör utan nycklar", () => {
    expect(buildSocialProviders(true)).toEqual({});
  });

  it("slår bara på leverantörer med nycklar", () => {
    process.env.GOOGLE_CLIENT_ID = "google-id";
    process.env.GOOGLE_CLIENT_SECRET = "google-hemlighet";

    const providers = buildSocialProviders(true);

    expect(Object.keys(providers)).toEqual(["google"]);
    expect(providers.google).toMatchObject({
      clientId: "google-id",
      clientSecret: "google-hemlighet",
    });
  });

  it("kräver bekräftad e-post för Facebook och LinkedIn när e-post är påslagen", () => {
    for (const prefix of ["FACEBOOK", "LINKEDIN"]) {
      process.env[`${prefix}_CLIENT_ID`] = "id";
      process.env[`${prefix}_CLIENT_SECRET`] = "hemlighet";
    }

    const withEmail = buildSocialProviders(true);
    expect(withEmail.facebook).toMatchObject({
      requireEmailVerification: true,
    });
    expect(withEmail.linkedin).toMatchObject({
      requireEmailVerification: true,
    });

    // Utan Resend går inget bekräftelsemejl att skicka.
    const withoutEmail = buildSocialProviders(false);
    expect(withoutEmail.facebook).toMatchObject({
      requireEmailVerification: false,
    });
  });

  it("sparar aldrig profilbilden och tvättar namnet", () => {
    expect(
      mapSocialProfile({ name: "Anna Andersson", picture: "https://bild" } as {
        name: string;
      }),
    ).toEqual({ name: "Anna Andersson", image: undefined });
    expect(mapSocialProfile({ name: "www.reklam.se" }).name).toBe("Jobbsökare");
  });
});
