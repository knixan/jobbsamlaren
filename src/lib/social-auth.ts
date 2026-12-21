import "server-only";

import type { SocialProviders } from "better-auth/social-providers";

import { getSocialEnv } from "@/lib/env";
import { safeSocialName } from "@/lib/social-name";

/**
 * Namnet och inget annat från leverantörens profil. Profilbilden sparas
 * inte, och namnet byts mot ett neutralt om det inte klarar namnkontrollen
 * (validateNewUser) – annars stoppas inloggningen.
 */
export function mapSocialProfile(profile: { name?: unknown }) {
  return { name: safeSocialName(profile.name), image: undefined };
}

/**
 * better-auths socialProviders för de leverantörer som har nycklar.
 * Facebook och LinkedIn kan ge en obekräftad e-postadress; med e-post
 * påslagen måste den då bekräftas, som vid vanlig registrering.
 */
export function buildSocialProviders(emailEnabled: boolean): SocialProviders {
  const socialEnv = getSocialEnv();
  const providers: SocialProviders = {};

  if (socialEnv.google) {
    providers.google = {
      ...socialEnv.google,
      prompt: "select_account",
      mapProfileToUser: mapSocialProfile,
    };
  }

  if (socialEnv.facebook) {
    providers.facebook = {
      ...socialEnv.facebook,
      requireEmailVerification: emailEnabled,
      mapProfileToUser: mapSocialProfile,
    };
  }

  if (socialEnv.linkedin) {
    providers.linkedin = {
      ...socialEnv.linkedin,
      requireEmailVerification: emailEnabled,
      mapProfileToUser: mapSocialProfile,
    };
  }

  return providers;
}
