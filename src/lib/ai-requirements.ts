/** Vad användaren har som AI-funktionerna kräver. Läses på servern. */
export type AiReadiness = {
  hasGeminiKey: boolean;
  /** Ett sparat CV eller Om mig att skriva brev utifrån, se hasLetterFacts. */
  hasLetterFacts: boolean;
};

export type AiRequirement = {
  /** Kort förklaring som visas vid den avstängda knappen. */
  reason: string;
  /** Var användaren fixar det. */
  href: "/settings" | "/documents";
  linkLabel: string;
};

const NEEDS_KEY: AiRequirement = {
  reason: "Kräver en Gemini-nyckel",
  href: "/settings",
  linkLabel: "Lägg till Gemini-nyckel",
};

const NEEDS_FACTS: AiRequirement = {
  reason: "Kräver ett sparat CV eller Om mig",
  href: "/documents",
  linkLabel: "Lägg till CV",
};

/**
 * Det som saknas för AI-ranka, CV-import och Personligt brev, eller null om funktionen
 * går att använda. Servern kontrollerar samma sak igen vid anropet.
 */
export function aiRequirements({ hasGeminiKey, hasLetterFacts }: AiReadiness) {
  return {
    classify: hasGeminiKey ? null : NEEDS_KEY,
    importCv: hasGeminiKey ? null : NEEDS_KEY,
    coverLetter: !hasGeminiKey
      ? NEEDS_KEY
      : hasLetterFacts
        ? null
        : NEEDS_FACTS,
  };
}
