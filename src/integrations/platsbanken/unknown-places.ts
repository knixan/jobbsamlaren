import "server-only";

import { recognizesPlace } from "@/integrations/platsbanken/client";
import { mapWithConcurrency } from "@/integrations/shared/concurrency";
import { isKnownPlace } from "@/integrations/shared/places";

/**
 * Platser som varken är kommun, län eller en ort som Platsbanken känner till,
 * oftast felstavningar. En okänd ort ger jobb från hela landet eller inga alls.
 * Svarar inte Platsbanken räknas orten som känd, så att det går att spara.
 */
export async function findUnknownPlaces(locations: string[]) {
  const candidates = locations.filter((location) => !isKnownPlace(location));
  const results = await mapWithConcurrency(candidates, 5, async (location) => ({
    location,
    recognized: await recognizesPlace(location).catch(() => true),
  }));
  return results
    .filter(({ recognized }) => !recognized)
    .map(({ location }) => location);
}
