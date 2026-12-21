import { userNameSchema } from "@/lib/validation/auth";

/** Namnet när leverantören inte ger något som klarar namnkontrollen. */
export const FALLBACK_SOCIAL_NAME = "Jobbsökare";

/**
 * Namnet från Google, Apple, Facebook eller LinkedIn, om det klarar samma
 * kontroll som vid registrering. Apple skickar namnet bara första gången och
 * ibland inte alls; då används ett neutralt namn i stället för att stoppa
 * inloggningen.
 */
export function safeSocialName(name: unknown): string {
  const parsed = userNameSchema.safeParse(name);
  return parsed.success ? parsed.data : FALLBACK_SOCIAL_NAME;
}
