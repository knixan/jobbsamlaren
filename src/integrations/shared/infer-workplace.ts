type InferredWorkplace = "REMOTE" | "HYBRID" | "ONSITE" | "UNKNOWN";

const LABEL = String.raw`(?:arbetsform|arbetssätt|arbetsmodell|arbetsplats|plats|ort|arbetsort|placering|placeringsort|location|work model|workplace|work mode)\s*:\s*`;

/** "remote support" och "remote team" handlar inte om var man arbetar. */
const REMOTE = String.raw`(?:remotely|remote(?!\s+(?:team|support|access|sens|server|desktop|diagnos|monitor|control|site|office|service|maint)))`;

const WORK = String.raw`(?<!\p{L})(?:arbeta(?:r|s)?|arbete|jobba(?:r)?|jobb|work(?:ing)?)(?!\p{L})`;

/** Annonsen räknar bara upp alternativ: "på plats, hybrid eller remote". */
const LISTS_ALTERNATIVES =
  /hybrid\s*(?:,|\/|eller|or)\s*(?:remote|distans|på distans|på plats|on-?site)|(?:remote|distans)\s*(?:,|\/|eller|or)\s*hybrid/iu;

/** Nekandet står före ("inte på distans") eller efter ("distans är inte möjligt"). */
const NOT_REMOTE = new RegExp(
  [
    String.raw`(?<!\p{L})(?:inte|ej|inga|ingen|inget|no|not)(?!\p{L})(?!\s+(?:bara|enbart|only))[^,;:]{0,45}(?:distans|hemifrån|remote|hybrid)`,
    String.raw`(?:distans|hemifrån|remote|hybrid)\p{L}*(?:\s+(?!(?:om|när|if|when)\s)\p{L}+){0,4}\s+(?:inte|ej|inget|not)\s+(?!(?:bara|enbart|only)\s)(?:\p{L}+\s+){0,2}(?:möjlig|aktuell|tillåt|alternativ|available|possible|option|offered|allowed)`,
    String.raw`(?:distans|hemifrån|remote|hybrid)\p{L}*\s+(?:erbjuds|förekommer|tillämpas|accepteras|godkänns|ges)\s+(?:tyvärr\s+)?(?:inte|ej)(?!\p{L})(?!\s+(?:bara|enbart))`,
    String.raw`(?:distans|hemifrån|remote|hybrid)\p{L}*(?:\s+work)?\s*:\s*(?:nej|no)(?!\p{L})`,
  ].join("|"),
  "iu",
);

const HYBRID_WORK = new RegExp(
  [
    String.raw`hybrid(?:arbet|modell|basis|anställ|roll|tjänst|upplägg|jobb)`,
    String.raw`\(hybrid(?!\p{L})|hybrid[\s-]+(?:work|model|role|position|set-?up|arrangement|arbets|arbete|upplägg)`,
    String.raw`${WORK}\s+hybrid(?!\p{L})`,
    String.raw`${LABEL}[^:]{0,40}hybrid(?!\p{L})`,
    String.raw`#li-hybrid`,
  ].join("|"),
  "iu",
);

const FULLY_REMOTE = new RegExp(
  [
    String.raw`(?<!\p{L})(?:helt|fullt|100\s*%)\s+(?:flexibelt\s+)?(?:på\s+)?(?:distans|remote|hemifrån)`,
    String.raw`(?:fully|100\s*%|full)[\s-]+remote`,
    String.raw`remote[\s-]first|#li-remote|work from anywhere|distanstjänst`,
    String.raw`${LABEL}(?:helt\s+)?(?:på\s+)?(?:distans(?:arbete)?|remote|hemifrån)(?!\p{L})`,
  ].join("|"),
  "iu",
);

/** "Jobba hemifrån oavsett var du bor": bara tillsammans med distansarbete. */
const ANYWHERE =
  /oavsett var|var som helst i|var du än|varifrån du vill|anywhere in|från hela (?:landet|sverige)/iu;

const SOME_REMOTE = new RegExp(
  [
    String.raw`distansarbet`,
    String.raw`${WORK}[^:;]{0,45}(?:på distans|hemifrån|from home|${REMOTE})`,
    String.raw`remote\s+work`,
  ].join("|"),
  "iu",
);

const ONSITE_ONLY = new RegExp(
  [
    String.raw`(?:arbetet|tjänsten|rollen|jobbet)\s+(?:utförs|är|sker|kräver)[^,;]{0,30}på plats`,
    String.raw`(?:helt|100\s*%)\s+på plats|(?:fully|100\s*%)\s+on-?site|#li-onsite`,
    String.raw`${LABEL}(?:på plats|(?:primarily\s+)?on-?site)`,
  ].join("|"),
  "iu",
);

/** "Utvecklare (Remote)", "Säljare – distans", men inte "Hybrid Cloud Engineer". */
const TITLE_WORKPLACE =
  /(?:^|[(\-–—|,/]\s*)(?:100\s*%\s*)?(remote|distans|på distans|hybrid)\s*(?:$|[)\-–—|,/])/iu;

/**
 * Läser arbetsformen ur annonsen när källan inte anger den. Försiktig: bara
 * möjlighet till distansarbete räknas som hybrid, och distans kräver att
 * annonsen säger att arbetet sker helt på distans.
 */
export function inferWorkplaceType({
  title,
  location,
  description,
}: {
  title: string;
  location?: string | null;
  description: string | null;
}): InferredWorkplace {
  for (const text of [title, location ?? ""]) {
    if (LISTS_ALTERNATIVES.test(text)) continue;
    const word = text.match(TITLE_WORKPLACE)?.[1]?.toLocaleLowerCase("sv-SE");
    if (word) return word === "hybrid" ? "HYBRID" : "REMOTE";
  }

  const sentences = (description ?? "")
    .split(/[.!?•\n\r]+/)
    .filter((sentence) => !LISTS_ALTERNATIVES.test(sentence));
  const allowed = sentences.filter((sentence) => !NOT_REMOTE.test(sentence));

  if (allowed.some((sentence) => HYBRID_WORK.test(sentence))) return "HYBRID";
  if (
    allowed.some(
      (sentence) =>
        FULLY_REMOTE.test(sentence) ||
        (ANYWHERE.test(sentence) && SOME_REMOTE.test(sentence)),
    )
  ) {
    return "REMOTE";
  }
  if (allowed.some((sentence) => SOME_REMOTE.test(sentence))) return "HYBRID";
  if (
    allowed.length < sentences.length ||
    sentences.some((sentence) => ONSITE_ONLY.test(sentence))
  ) {
    return "ONSITE";
  }
  return "UNKNOWN";
}
