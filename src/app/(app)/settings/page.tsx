import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";

import { FormCardSkeleton } from "@/components/app/form-card-skeleton";
import { PageHeading } from "@/components/app/page-heading";
import { AccountDataCard } from "@/components/settings/account-data-card";
import { ChangePasswordForm } from "@/components/settings/change-password-form";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { GeminiKeyForm } from "@/components/settings/gemini-key-form";
import { SocialLoginCard } from "@/components/settings/social-login-card";
import { getGeminiCredentialStatus } from "@/data/gemini-credentials";
import { getLoginMethods } from "@/data/login-methods";
import { requireCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Inställningar",
};

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Konto"
        title="Inställningar"
        description="Hantera integrationer, lösenord och ditt konto."
        size="compact"
      />
      <div className="flex max-w-2xl flex-col gap-6">
        <Suspense
          fallback={
            <FormCardSkeleton label="Laddar Gemini-nyckeln…" fields={1} />
          }
        >
          <GeminiSettings />
        </Suspense>
        <Suspense
          fallback={<FormCardSkeleton label="Laddar kontot…" fields={3} />}
        >
          <AccountSettings />
        </Suspense>
      </div>
    </div>
  );
}

/** Lösenord och radering beror på om kontot har ett lösenord. */
async function AccountSettings() {
  const user = await requireCurrentUser();
  await io();
  const { hasPassword, providers } = await getLoginMethods(user.id);

  return (
    <>
      {hasPassword ? (
        <ChangePasswordForm />
      ) : (
        <SocialLoginCard providers={providers} />
      )}
      <AccountDataCard />
      <section aria-labelledby="riskzon" className="mt-4 flex flex-col gap-3">
        <h2
          id="riskzon"
          className="text-sm font-semibold tracking-wide text-destructive uppercase"
        >
          Riskzon
        </h2>
        <DeleteAccountForm requiresPassword={hasPassword} />
      </section>
    </>
  );
}

async function GeminiSettings() {
  const user = await requireCurrentUser();
  // Sessionen är cachad, så Next vet inte att läsningen nedan sker per request.
  await io();
  const status = await getGeminiCredentialStatus(user.id);

  return (
    <GeminiKeyForm
      configured={status.configured}
      lastFour={status.lastFour}
      validatedAt={
        status.validatedAt
          ? new Intl.DateTimeFormat("sv-SE", {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(status.validatedAt)
          : null
      }
    />
  );
}
