import { useState } from "react";

import type { SavedLetter } from "@/data/cover-letters";

/**
 * Breven från servern, med det som nyss sparades inräknat. Sidan laddas om en
 * stund efter sparningen, och öppnas brevet igen innan dess skulle den gamla
 * texten visas eller AI skriva ett nytt brev i onödan.
 */
export function useSavedLetters(letters: SavedLetter[]) {
  const [recent, setRecent] = useState<{
    letter: SavedLetter;
    /** Listan när brevet sparades. Kommer en ny lista gäller den. */
    basedOn: SavedLetter[];
  } | null>(null);

  const current =
    recent?.basedOn === letters
      ? [recent.letter, ...letters.filter(({ id }) => id !== recent.letter.id)]
      : letters;

  return {
    letters: current,
    remember: (letter: SavedLetter) => setRecent({ letter, basedOn: letters }),
  };
}
