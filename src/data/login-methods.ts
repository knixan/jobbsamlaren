import "server-only";

import { prisma } from "@/lib/prisma";

/** better-auths providerId för konton med e-post och lösenord. */
export const PASSWORD_PROVIDER_ID = "credential";

export type LoginMethods = {
  /** Kontot har ett lösenord (e-post och lösenord). */
  hasPassword: boolean;
  /** Kopplade leverantörer, t.ex. "google", i den ordning de kopplades. */
  providers: string[];
};

/** Hur användaren kan logga in. Bara användarens egna konton läses. */
export async function getLoginMethods(userId: string): Promise<LoginMethods> {
  const accounts = await prisma.account.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: { providerId: true },
  });

  return {
    hasPassword: accounts.some(
      (account) => account.providerId === PASSWORD_PROVIDER_ID,
    ),
    providers: accounts
      .map((account) => account.providerId)
      .filter((providerId) => providerId !== PASSWORD_PROVIDER_ID),
  };
}
