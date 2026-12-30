import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { mapWithConcurrency } from "@/integrations/shared/concurrency";
import {
  evaluateHit,
  isRemoteOnly,
  searchLocations,
  wantsRemoteNationwide,
} from "@/integrations/shared/evaluation";
import { inferWorkplaceType } from "@/integrations/shared/infer-workplace";
import {
  isNationwide,
  matchesPlaces,
  splitPlaces,
} from "@/integrations/shared/places";
import { prisma } from "@/lib/prisma";
import { effectiveWorkplace } from "@/lib/workplace";

export type ScrapedJobHit = {
  id: string;
  url: string;
  title: string;
  company: string;
  location: string | null;
  /** Alla orter, kommuner och län, när källan anger fler än i location. */
  places?: string[];
  description: string | null;
  publishedAt: string | null;
  expiresAt?: string | null;
  employmentType?: string | null;
  workplaceType?: "REMOTE" | "HYBRID" | "ONSITE" | "UNKNOWN";
};

/**
 * Träffarna från en källa. `complete: false` betyder att en del av källan inte
 * svarade (t.ex. en av flera kommunsidor), så jobb som saknas är inte borta.
 */
export type FetchedHits = { hits: ScrapedJobHit[]; complete: boolean };

type ScrapedSource = {
  slug: string;
  name: string;
  baseUrl: string;
  kind: "API" | "SCRAPER";
};

export type SearchCriteria = {
  roles: string[];
  keywords: string[];
  /** Profilens orter utan arbetsformer ("Remote") och utan "Sverige". */
  locations: string[];
  /** Sök i hela landet: se remoteNationwide, eller profilen anger Sverige. */
  nationwide: boolean;
  /** Distansjobb från hela landet, men hybridjobb bara från orterna. */
  remoteNationwide: boolean;
  /** Profilen vill bara ha distansjobb. */
  remoteOnly: boolean;
};

type SyncScrapedSourceOptions = {
  userId: string;
  profileId: string;
  source: ScrapedSource;
  fetchHits: (
    criteria: SearchCriteria,
  ) => Promise<ScrapedJobHit[] | FetchedHits>;
  /**
   * Ta bort olästa matchningar som inte kom med i den här synken. Bara för
   * källor som alltid returnerar hela listan (annars försvinner jobb som bara
   * hamnade utanför en sida). Hoppas över när källan svarade ofullständigt.
   */
  removeStaleUnreadMatches?: boolean;
  /**
   * Prova även orten på sparade jobb som inte kom med i den här synken. För
   * källor där en felstavad ort tidigare gav jobb från hela landet.
   */
  verifyStoredPlaces?: boolean;
};

/** Olästa jobb som inte setts på så här länge räknas som borttagna hos källan. */
export const STALE_AFTER_DAYS = 7;

const DATABASE_CONCURRENCY = 5;

export async function syncScrapedSourceForProfile({
  userId,
  profileId,
  source: sourceConfig,
  fetchHits,
  removeStaleUnreadMatches = false,
  verifyStoredPlaces = false,
}: SyncScrapedSourceOptions) {
  const profile = await prisma.searchProfile.findFirst({
    where: { id: profileId, userId },
    select: {
      id: true,
      roles: true,
      keywords: true,
      locations: true,
      workplaceTypes: true,
      excludedTerms: true,
      maxExperienceYears: true,
      sources: { select: { jobSource: { select: { slug: true } } } },
    },
  });

  if (!profile) throw new Error("Sökprofilen kunde inte hittas.");
  if (
    !profile.sources.some(
      ({ jobSource }) => jobSource.slug === sourceConfig.slug,
    )
  ) {
    throw new Error(`${sourceConfig.name} är inte vald för sökprofilen.`);
  }

  const source = await prisma.jobSource.upsert({
    where: { slug: sourceConfig.slug },
    create: sourceConfig,
    update: { name: sourceConfig.name, baseUrl: sourceConfig.baseUrl },
  });

  const places = searchLocations(profile.locations);
  const remoteOnly = isRemoteOnly(profile.workplaceTypes);
  const remoteNationwide = wantsRemoteNationwide(profile.workplaceTypes);
  const nationwide = remoteNationwide || places.some(isNationwide);
  const fetched = await fetchHits({
    roles: profile.roles,
    keywords: profile.keywords,
    locations: places.filter((place) => !isNationwide(place)),
    nationwide,
    remoteNationwide,
    remoteOnly,
  });
  const { hits, complete } = Array.isArray(fetched)
    ? { hits: fetched, complete: true }
    : fetched;

  // Profilens matchningar från källan sedan tidigare, för att kunna säga hur
  // många jobb som är nya och hur många användaren redan har tagit bort.
  const existingMatches = await prisma.jobMatch.findMany({
    where: { searchProfileId: profile.id, job: { sourceId: source.id } },
    select: {
      hiddenAt: true,
      workplaceType: true,
      job: { select: { externalId: true } },
    },
  });
  const existingByExternalId = new Map(
    existingMatches.map((match) => [match.job.externalId, match]),
  );
  const counts = { new: 0, hidden: 0, excluded: 0 };

  // Några träffar åt gången: hundratals annonser i följd tar för lång tid.
  const savedJobIds = await mapWithConcurrency(
    hits,
    DATABASE_CONCURRENCY,
    async (hit) => {
      const data = mapHit(hit, source.id);
      const existing = existingByExternalId.get(hit.id);
      const evaluation = evaluateHit(profile, {
        ...hit,
        workplaceType: workplaceOf(data, existing?.workplaceType),
      });
      // Jobb utan koppling till profilen sparas inte. Finns de sedan tidigare
      // flyttas de till Exkluderade av filter.
      if (evaluation.irrelevant && !existing) return null;
      if (existing && existing.hiddenAt !== null) counts.hidden += 1;
      else if (evaluation.excluded) counts.excluded += 1;
      else if (!existing) counts.new += 1;
      const job = await prisma.job.upsert({
        where: {
          sourceId_externalId: { sourceId: source.id, externalId: hit.id },
        },
        create: data,
        update: { ...data, firstSeenAt: undefined, lastSeenAt: new Date() },
        select: { id: true },
      });

      // Synken rör aldrig användarens status (progress) eller dolda jobb.
      // Den sätter bara om profilens filter utesluter jobbet.
      await prisma.jobMatch.upsert({
        where: {
          searchProfileId_jobId: {
            searchProfileId: profile.id,
            jobId: job.id,
          },
        },
        create: {
          searchProfileId: profile.id,
          jobId: job.id,
          reasons: evaluation.reasons,
          keywordScore: evaluation.keywordScore,
          filterExcluded: evaluation.excluded,
        },
        update: {
          keywordScore: evaluation.keywordScore,
          filterExcluded: evaluation.excluded,
          // En utesluten matchning visar varför. AI:ns ranking gäller inte
          // längre, så den rankas om när jobbet tas med igen.
          ...(evaluation.excluded
            ? { reasons: evaluation.reasons, relevanceScore: null }
            : {}),
        },
      });

      if (!evaluation.excluded) {
        // Nyckelordsskälen skriver aldrig över AI:ns skäl.
        await prisma.jobMatch.updateMany({
          where: {
            searchProfileId: profile.id,
            jobId: job.id,
            relevanceScore: null,
          },
          data: { reasons: evaluation.reasons },
        });
      }
      return job.id;
    },
  );
  const currentJobIds = savedJobIds.filter((id) => id !== null);

  if (removeStaleUnreadMatches && complete) {
    await prisma.jobMatch.deleteMany({
      where: {
        searchProfileId: profile.id,
        progress: "UNREAD",
        // Dolda matchningar sparas, annars dyker jobbet upp igen om det återkommer.
        hiddenAt: null,
        job: { sourceId: source.id },
        ...(currentJobIds.length > 0
          ? { jobId: { notIn: currentJobIds } }
          : {}),
      },
    });
  }

  await removeExpiredUnreadMatches(profile.id, source.id);
  await excludeStoredMatches({
    profile,
    sourceId: source.id,
    currentJobIds,
    // Svarade inte hela källan kan jobb på rätt ort saknas bland träffarna.
    locations: verifyStoredPlaces && complete && !nationwide ? places : [],
  });

  return { fetched: hits.length, saved: currentJobIds.length, ...counts };
}

/**
 * Provar profilens filter på sparade jobb som inte kom med i synken. Annars
 * ligger jobb från en gammal sökning kvar under Nya när profilen har ändrats.
 * Bara jobb under Nya berörs, och de flyttas till Exkluderade av filter. Hittar
 * en senare synk jobbet på rätt ort tas det med igen.
 */
async function excludeStoredMatches({
  profile,
  sourceId,
  currentJobIds,
  locations,
}: {
  profile: Parameters<typeof evaluateHit>[0] & { id: string };
  sourceId: string;
  currentJobIds: string[];
  /** Tom lista: orten prövas inte. */
  locations: string[];
}) {
  const stored = await prisma.jobMatch.findMany({
    where: {
      searchProfileId: profile.id,
      hiddenAt: null,
      filterExcluded: false,
      progress: { in: ["UNREAD", "READ"] },
      job: { sourceId },
      jobId: { notIn: currentJobIds },
    },
    select: {
      jobId: true,
      workplaceType: true,
      job: {
        select: {
          title: true,
          location: true,
          description: true,
          workplaceType: true,
          workplaceInferred: true,
        },
      },
    },
  });

  await mapWithConcurrency(stored, DATABASE_CONCURRENCY, async (match) => {
    const workplace = resolveWorkplace(match.job);
    if (workplace.workplaceType !== match.job.workplaceType) {
      await prisma.job.update({
        where: { id: match.jobId },
        data: workplace,
        select: { id: true },
      });
    }

    const evaluation = evaluateHit(profile, {
      title: match.job.title,
      description: match.job.description,
      location: match.job.location,
      workplaceType: workplaceOf(workplace, match.workplaceType),
    });
    const wrongPlace = !matchesPlaces(locations, {
      title: match.job.title,
      description: match.job.description,
      places: splitPlaces(match.job.location),
    });
    if (!evaluation.excluded && !wrongPlace) return;

    await prisma.jobMatch.update({
      where: {
        searchProfileId_jobId: {
          searchProfileId: profile.id,
          jobId: match.jobId,
        },
      },
      data: {
        filterExcluded: true,
        relevanceScore: null,
        keywordScore: 0,
        reasons: [
          ...(evaluation.excluded ? evaluation.reasons : []),
          ...(wrongPlace
            ? [
                match.job.location
                  ? `Exkluderad: ${match.job.location} gick inte att koppla till profilens platser.`
                  : "Exkluderad: annonsen anger ingen av profilens platser.",
              ]
            : []),
        ],
      },
      select: { jobId: true },
    });
  });
}

type JobWorkplace = {
  workplaceType: NonNullable<ScrapedJobHit["workplaceType"]>;
  workplaceInferred: boolean;
};

/**
 * Källans arbetsform, annars den som går att läsa ur annonstexten. En tolkning
 * som sparats tidigare görs om, så att bättre regler även når gamla jobb.
 */
function resolveWorkplace(job: {
  title: string;
  location: string | null;
  description: string | null;
  workplaceType?: ScrapedJobHit["workplaceType"];
  workplaceInferred?: boolean;
}): JobWorkplace {
  const { workplaceType = "UNKNOWN", workplaceInferred = false } = job;
  if (workplaceType !== "UNKNOWN" && !workplaceInferred) {
    return { workplaceType, workplaceInferred };
  }
  const inferred = inferWorkplaceType(job);
  return {
    workplaceType: inferred,
    workplaceInferred: inferred !== "UNKNOWN",
  };
}

/** Arbetsformen som filtret prövar, med AI:ns bedömning inräknad. */
function workplaceOf(job: JobWorkplace, aiWorkplaceType: string | null = null) {
  return effectiveWorkplace({ job, aiWorkplaceType })?.type ?? "UNKNOWN";
}

/**
 * Resultatet av en synk mot en källa. `new` är jobb som kom in i listan för
 * första gången, `hidden` jobb som användaren redan har tagit bort och
 * `excluded` jobb som profilens filter utesluter.
 */
export type SourceSyncResult = Awaited<
  ReturnType<typeof syncScrapedSourceForProfile>
>;

/**
 * Tar bort olästa matchningar vars annons har gått ut eller inte setts hos
 * källan på STALE_AFTER_DAYS dagar. Lästa, intressanta, sökta, inte aktuella
 * och dolda jobb rörs inte.
 */
export async function removeExpiredUnreadMatches(
  searchProfileId: string,
  sourceId: string,
  now = new Date(),
) {
  const staleBefore = new Date(
    now.getTime() - STALE_AFTER_DAYS * 24 * 60 * 60 * 1000,
  );
  await prisma.jobMatch.deleteMany({
    where: {
      searchProfileId,
      progress: "UNREAD",
      hiddenAt: null,
      job: {
        sourceId,
        OR: [{ lastSeenAt: { lt: staleBefore } }, { expiresAt: { lt: now } }],
      },
    },
  });
}

function mapHit(
  hit: ScrapedJobHit,
  sourceId: string,
): Prisma.JobUncheckedCreateInput & JobWorkplace {
  return {
    sourceId,
    externalId: hit.id,
    title: hit.title,
    company: hit.company,
    location: hit.location,
    description: hit.description,
    url: hit.url,
    employmentType: hit.employmentType ?? null,
    ...resolveWorkplace(hit),
    publishedAt: parseDate(hit.publishedAt),
    expiresAt: parseDate(hit.expiresAt),
  };
}

function parseDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
