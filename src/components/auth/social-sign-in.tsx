"use client";

import { Suspense, useState, type ComponentProps } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircleIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";
import { socialErrorMessage } from "@/lib/auth-errors";
import type { SocialProviderId } from "@/lib/env";
import { cn } from "@/lib/utils";

type SocialSignInProps = {
  providers: SocialProviderId[];
  /** Sidan man skickas tillbaka till om inloggningen misslyckas. */
  errorPath: "/sign-in" | "/sign-up";
  /** Låser knapparna medan e-postformuläret skickas. */
  disabled?: boolean;
};

const PROVIDERS: Record<
  SocialProviderId,
  { label: string; Icon: (props: ComponentProps<"svg">) => React.ReactNode }
> = {
  google: { label: "Google", Icon: GoogleIcon },
  facebook: { label: "Facebook", Icon: FacebookIcon },
  linkedin: { label: "LinkedIn", Icon: LinkedInIcon },
};

/**
 * Knappar för att logga in med Google, Facebook eller LinkedIn. better-auth
 * skickar användaren till leverantören och tillbaka till /dashboard, eller
 * till errorPath med ?error=… om något går fel.
 */
export function SocialSignIn({
  providers,
  errorPath,
  disabled = false,
}: SocialSignInProps) {
  const [pendingProvider, setPendingProvider] =
    useState<SocialProviderId | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signIn(provider: SocialProviderId) {
    setPendingProvider(provider);
    setError(null);

    try {
      const response = await authClient.signIn.social({
        provider,
        callbackURL: "/dashboard",
        errorCallbackURL: errorPath,
      });
      if (response.error) {
        setError(socialErrorMessage(response.error.code ?? ""));
        setPendingProvider(null);
      }
      // Annars lämnar webbläsaren sidan; knappen fortsätter snurra till dess.
    } catch {
      setError("Det gick inte att nå Jobbsamlaren. Försök igen.");
      setPendingProvider(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Felkoden läses från adressen, som bara finns i webbläsaren. */}
      <Suspense fallback={null}>
        <SocialErrorFromUrl hidden={error !== null} />
      </Suspense>
      {error ? <SocialErrorAlert message={error} /> : null}

      <div className="grid gap-3 min-[360px]:grid-cols-2">
        {providers.map((provider, index) => {
          const { label, Icon } = PROVIDERS[provider];
          const isPending = pendingProvider === provider;
          // Udda antal: den sista knappen tar hela bredden.
          const isLastOdd =
            index === providers.length - 1 && providers.length % 2 === 1;

          return (
            <Button
              key={provider}
              type="button"
              variant="outline"
              size="lg"
              className={cn(isLastOdd && "min-[360px]:col-span-2")}
              disabled={disabled || pendingProvider !== null}
              aria-label={`Fortsätt med ${label}`}
              onClick={() => signIn(provider)}
            >
              {isPending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <Icon data-icon="inline-start" aria-hidden="true" />
              )}
              {label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

function SocialErrorFromUrl({ hidden }: { hidden: boolean }) {
  const code = useSearchParams().get("error");
  if (!code || hidden) {
    return null;
  }
  return <SocialErrorAlert message={socialErrorMessage(code)} />;
}

function SocialErrorAlert({ message }: { message: string }) {
  return (
    <Alert variant="destructive">
      <AlertCircleIcon aria-hidden="true" />
      <AlertTitle>Det gick inte</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

function GoogleIcon(props: ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function FacebookIcon(props: ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <path
        fill="#0866FF"
        d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"
      />
    </svg>
  );
}

function LinkedInIcon(props: ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <path
        fill="#0A66C2"
        d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.937 1.637-1.931 3.37-1.931 3.601 0 4.267 2.37 4.267 4.892v4.91zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
      />
    </svg>
  );
}
