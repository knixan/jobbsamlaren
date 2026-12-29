import { saveCvAction, type SaveCvResult } from "@/app/(app)/documents/actions";
import {
  saveCvSchema,
  type CvContent,
  type SaveCvInput,
} from "@/lib/validation/cv-document";
import type { DocumentDesign } from "@/lib/document-design";

type Cv = { content: CvContent; design: DocumentDesign };

const NO_ANSWER: SaveCvResult = {
  status: "error",
  message:
    "CV:t kunde inte sparas. Kontrollera att du har internet och är inloggad (logga in i en ny flik) och försök igen.",
};

/** Schemat ger fälten samma ordning, så att två CV:n går att jämföra. */
function fingerprint({ content, design }: Cv) {
  return JSON.stringify(
    saveCvSchema.safeParse({ content, design, savedAt: null }).data,
  );
}

/**
 * Sparar CV:t. Bryts nätet innan svaret kommer kan servern ha sparat ändå, och
 * då ser nästa försök ut som en krock med en annan flik. Därför läggs försök
 * utan svar i unanswered: är det ett av dem som ligger på servern är det vår
 * egen version, och den får skrivas över.
 */
export async function saveCv(
  input: SaveCvInput & Cv,
  unanswered: string[],
): Promise<SaveCvResult> {
  async function send(savedAt: string | null) {
    try {
      return await saveCvAction({ ...input, savedAt });
    } catch {
      unanswered.push(fingerprint(input));
      return NO_ANSWER;
    }
  }

  let response = await send(input.savedAt);
  if (
    response.status === "conflict" &&
    response.current &&
    unanswered.includes(fingerprint(response.current))
  ) {
    response = await send(response.current.savedAt);
  }
  if (response.status === "success") unanswered.length = 0;
  return response;
}
