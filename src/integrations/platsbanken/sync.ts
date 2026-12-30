import "server-only";

import {
  searchPlatsbanken,
  type PlatsbankenHit,
} from "@/integrations/platsbanken/client";
import { mapWithConcurrency } from "@/integrations/shared/concurrency";
import { normalizePlace } from "@/integrations/shared/counties";
import { matchesPlaces } from "@/integrations/shared/places";
import {
  syncScrapedSourceForProfile,
  type FetchedHits,
  type ScrapedJobHit,
  type SearchCriteria,
  type SourceSyncResult,
} from "@/integrations/shared/scraped-sync";

const PLATSBANKEN_SOURCE = {
  slug: "platsbanken",
  name: "Platsbanken",
  baseUrl: "https://arbetsformedlingen.se/platsbanken/annonser",
  kind: "API" as const,
};

export function syncPlatsbankenForProfile(
  userId: string,
  profileId: string,
): Promise<SourceSyncResult> {
  return syncScrapedSourceForProfile({
    userId,
    profileId,
    source: PLATSBANKEN_SOURCE,
    fetchHits: fetchPlatsbankenHits,
    verifyStoredPlaces: true,
  });
}

const MAX_SEARCH_TERMS = 10;
const PLATSBANKEN_CONCURRENCY = 4;

/**
 * Söker på roller, inte på nyckelord. Varje fråga till JobTech breddar
 * resultatet, så ett nyckelord som "Git" skulle ge alla Git-jobb på orten.
 * Nyckelorden används i stället för att ranka träffarna. Saknar profilen
 * roller söks på nyckelorden.
 */
export function getSearchQueries(profile: {
  roles: string[];
  keywords: string[];
}) {
  return getSearchTerms(
    profile.roles.length > 0 ? profile.roles : profile.keywords,
  );
}

/** Unika sökord (skiftlägesokänsligt), högst MAX_SEARCH_TERMS stycken. */
export function getSearchTerms(values: string[]): Array<string | undefined> {
  const unique = new Map<string, string>();
  for (const value of values) {
    const term = value.trim();
    const key = term.toLocaleLowerCase("sv-SE");
    if (term && !unique.has(key)) unique.set(key, term);
  }
  const terms = [...unique.values()].slice(0, MAX_SEARCH_TERMS);
  return terms.length > 0 ? terms : [undefined];
}

/** Platserna att söka på. undefined är hela landet. */
function searchAreas({ locations, nationwide, remoteOnly }: SearchCriteria) {
  if (remoteOnly || locations.length === 0) return [undefined];
  return nationwide ? [...locations, undefined] : locations;
}

/** Ska orten kontrolleras? Inte när jobb i hela landet är välkomna. */
function checksArea(profile: SearchCriteria, location: string | undefined) {
  return profile.remoteNationwide
    ? location !== undefined
    : !profile.nationwide;
}

async function fetchPlatsbankenHits(
  profile: SearchCriteria,
): Promise<FetchedHits> {
  const locations = searchAreas(profile);
  const queries = locations.flatMap((location) =>
    getSearchQueries(profile).map((term) => ({ location, term })),
  );

  // Platser × sökord kan bli 30 anrop. Några åt gången håller "Hämta jobb"
  // inom tidsgränsen utan att belasta JobTech för hårt. En sökning som
  // misslyckas (t.ex. timeout) fäller inte de andra.
  const results = await mapWithConcurrency(
    queries,
    PLATSBANKEN_CONCURRENCY,
    ({ location, term }) =>
      searchPlatsbanken({
        keywords: term ? [term] : [],
        location,
        // I hela landet söks bara distansjobb, på orterna även hybrid.
        ...(profile.remoteNationwide && !location ? { remote: true } : {}),
      }).catch((error: unknown) => {
        console.error(
          "Platsbanken: en sökning misslyckades:",
          error instanceof Error ? error.name : "okänt fel",
        );
        return null;
      }),
  );

  if (results.every((result) => result === null)) {
    throw new Error("Platsbanken kunde inte nås.");
  }

  const hitsById = new Map<string, PlatsbankenHit>();
  for (const [index, result] of results.entries()) {
    const checkArea = checksArea(profile, queries[index]?.location);
    for (const hit of result?.hits ?? []) {
      // Platsbanken struntar i en ort den inte känner igen och svarar då med
      // jobb från hela landet, så orten kontrolleras här.
      if (!checkArea || isInArea(hit, profile.locations)) {
        hitsById.set(hit.id, hit);
      }
    }
  }
  return {
    hits: [...hitsById.values()].map(mapPlatsbankenHit),
    complete: results.every((result) => result !== null),
  };
}

function addressesOf(hit: PlatsbankenHit) {
  return [hit.workplace_address, ...(hit.workplace_addresses ?? [])].filter(
    (address) => address !== null && address !== undefined,
  );
}

/** Sant om någon av annonsens arbetsorter finns bland profilens platser. */
export function isInArea(hit: PlatsbankenHit, locations: string[]) {
  return matchesPlaces(locations, {
    title: hit.headline,
    description: hit.description?.text ?? null,
    places: placesOf(hit),
  });
}

function placesOf(hit: PlatsbankenHit) {
  return addressesOf(hit)
    .flatMap(({ city, municipality, region }) => [city, municipality, region])
    .filter((place): place is string => Boolean(place?.trim()));
}

/** Alla arbetsorter, t.ex. "Solna, Linköping, Göteborg". */
function locationOf(hit: PlatsbankenHit) {
  const places = new Map<string, string>();
  for (const { city, municipality, region } of addressesOf(hit)) {
    const place = (city?.trim() || municipality || region)?.trim();
    if (place && !places.has(normalizePlace(place))) {
      places.set(normalizePlace(place), place);
    }
  }
  return [...places.values()].join(", ") || null;
}

export function mapPlatsbankenHit(hit: PlatsbankenHit): ScrapedJobHit {
  return {
    id: hit.id,
    url: hit.webpage_url,
    title: hit.headline,
    company:
      hit.employer?.name ?? hit.employer?.workplace ?? "Okänd arbetsgivare",
    location: locationOf(hit),
    places: placesOf(hit),
    description: hit.description?.text ?? null,
    publishedAt: hit.publication_date ?? null,
    expiresAt: hit.application_deadline ?? null,
    employmentType: hit.employment_type?.label ?? null,
    workplaceType: mapWorkplaceType(hit.workplace_model?.label),
  };
}

export function mapWorkplaceType(label: string | null | undefined) {
  const normalized = label?.toLocaleLowerCase("sv-SE") ?? "";
  if (normalized.includes("hybrid")) return "HYBRID" as const;
  if (normalized.includes("distans") || normalized.includes("remote")) {
    return "REMOTE" as const;
  }
  if (normalized.includes("arbetsplats") || normalized.includes("på plats")) {
    return "ONSITE" as const;
  }
  return "UNKNOWN" as const;
}
