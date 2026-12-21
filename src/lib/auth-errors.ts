type AuthError = {
  code?: string | null;
  status?: number | null;
};

export type AuthErrorMode =
  | "sign-in"
  | "sign-up"
  | "change-password"
  | "delete-account"
  | "reset-password";

const fallbackMessages: Record<AuthErrorMode, string> = {
  "sign-in": "Inloggningen misslyckades. Försök igen.",
  "sign-up": "Kontot kunde inte skapas. Försök igen.",
  "change-password": "Lösenordet kunde inte bytas. Försök igen.",
  "delete-account": "Kontot kunde inte raderas. Försök igen.",
  "reset-password": "Lösenordet kunde inte återställas. Försök igen.",
};

/**
 * Översätter better-auths fel till svenska. better-auths egna meddelanden är
 * på engelska och visas aldrig direkt.
 */
export function authErrorMessage(
  error: AuthError,
  mode: AuthErrorMode,
): string {
  const code = error.code ?? "";

  if (error.status === 429) {
    return "För många försök. Vänta en stund och försök igen.";
  }
  if (code === "BANNED_USER") {
    return "Ditt konto är spärrat. Kontakta oss om du tror att det är fel.";
  }
  if (code === "EMAIL_NOT_VERIFIED") {
    // better-auth skickar en ny länk innan felet returneras (sendOnSignIn).
    return "Du behöver bekräfta din e-postadress först. Vi har skickat en ny länk till din inkorg. Hittar du den inte, titta i skräpposten.";
  }
  if (code === "INVALID_NAME") {
    return "Ange ett namn på 2–80 tecken, utan webbadresser eller e-postadresser.";
  }
  if (code.includes("INVALID_EMAIL_OR_PASSWORD")) {
    return "Fel e-post eller lösenord.";
  }
  if (code === "INVALID_PASSWORD") {
    return mode === "delete-account"
      ? "Lösenordet stämmer inte."
      : "Nuvarande lösenord stämmer inte.";
  }
  if (code === "INVALID_TOKEN") {
    return "Länken är ogiltig eller har gått ut. Begär en ny länk.";
  }
  if (code === "SESSION_EXPIRED" || code === "UNAUTHORIZED") {
    return "Du behöver logga in igen innan du kan göra det här.";
  }
  if (code.includes("ALREADY_EXISTS")) {
    return "Det finns redan ett konto med den e-postadressen. Logga in i stället.";
  }
  if (code.includes("PASSWORD_TOO_SHORT")) {
    return "Lösenordet är för kort. Använd minst 8 tecken.";
  }
  if (code.includes("PASSWORD_TOO_LONG")) {
    return "Lösenordet är för långt.";
  }
  if (code.includes("INVALID_EMAIL")) {
    return "Ange en giltig e-postadress.";
  }

  return fallbackMessages[mode];
}

/**
 * Felkoden som better-auth lägger i adressen (`/sign-in?error=…`) när en
 * inloggning via Google, Facebook eller LinkedIn misslyckas. Koden kommer
 * från adressen och visas aldrig som den är.
 */
export function socialErrorMessage(code: string): string {
  switch (code.toLowerCase()) {
    case "account_not_linked":
      return "Det finns redan ett konto med den e-postadressen. Logga in med e-post och lösenord.";
    case "email_not_found":
      return "Vi fick ingen e-postadress från tjänsten. Ge den tillgång till din e-post, eller skapa ett konto med e-post och lösenord.";
    case "email_not_verified":
      return "Du behöver bekräfta din e-postadress först. Vi har skickat en länk till din inkorg. Hittar du den inte, titta i skräpposten.";
    case "access_denied":
      return "Inloggningen avbröts.";
    case "banned_user":
      return "Ditt konto är spärrat. Kontakta oss om du tror att det är fel.";
    default:
      return "Inloggningen misslyckades. Försök igen.";
  }
}
