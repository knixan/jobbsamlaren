import {
  COUNTIES,
  countiesForPlace,
  namesCounty,
  normalizePlace,
} from "@/integrations/shared/counties";

const NATIONWIDE = new Set(["sverige", "hela sverige", "hela landet"]);

/** Sant om platsen betyder hela landet, t.ex. "Sverige". */
export function isNationwide(place: string) {
  return NATIONWIDE.has(normalizePlace(place));
}

/** Sant om orten är Sverige, ett län eller en kommun. */
export function isKnownPlace(place: string) {
  return isNationwide(place) || countiesForPlace(place).length > 0;
}

function mentions(text: string, place: string) {
  const escaped = normalizePlace(place).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(
    `(?<![\\p{L}\\p{N}])${escaped}(?:s)?(?![\\p{L}\\p{N}])`,
    "u",
  ).test(normalizePlace(text));
}

function samePlace(wanted: string, place: string) {
  if (normalizePlace(wanted) === normalizePlace(place)) return true;
  // Ett län i profilen täcker alla orter i länet. En kommun gör det inte.
  return COUNTIES.some(
    (county) =>
      namesCounty(wanted, county.name) &&
      countiesForPlace(place).includes(county.name),
  );
}

/** Annonsens platser ur dess platstext, t.ex. "Östergötlands län, Linköping". */
export function splitPlaces(location: string | null | undefined) {
  return (location ?? "")
    .split(",")
    .map((place) => place.trim())
    .filter(Boolean);
}

type PlacedJob = {
  title: string;
  description: string | null;
  /** Annonsens orter, kommuner och län. */
  places: string[];
};

/** Sant om någon av annonsens arbetsorter hör till profilens platser. */
export function matchesPlaces(
  locations: string[],
  { title, description, places }: PlacedJob,
) {
  if (locations.length === 0 || locations.some(isNationwide)) return true;

  return locations.some((wanted) => {
    if (places.some((place) => samePlace(wanted, place))) return true;
    if (mentions(title, wanted)) return true;
    // Mindre orter (Mantorp) står ofta bara i texten. Det räcker också när
    // annonsen helt saknar ort. Annars avgör annonsens egna orter.
    return (
      (!isKnownPlace(wanted) || places.length === 0) &&
      mentions(description ?? "", wanted)
    );
  });
}

function editDistance(a: string, b: string) {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        previous[j]! + 1,
        current[j - 1]! + 1,
        previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[b.length]!;
}

/** Närmaste kommun till ett felstavat namn: "Mottala" → "Motala". */
export function suggestPlace(place: string) {
  const wanted = normalizePlace(place);
  if (wanted.length < 4) return null;
  const maxDistance = wanted.length >= 8 ? 2 : 1;
  let best: { name: string; distance: number } | null = null;
  for (const name of COUNTIES.flatMap((county) => [...county.municipalities])) {
    const distance = editDistance(wanted, normalizePlace(name));
    if (distance <= maxDistance && (!best || distance < best.distance)) {
      best = { name, distance };
    }
  }
  return best?.name ?? null;
}
