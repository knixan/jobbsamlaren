import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { BriefcaseBusinessIcon, SparklesIcon } from "lucide-react";

import { PageHeading } from "@/components/app/page-heading";
import { JobListSkeleton } from "@/components/jobs/job-list-skeleton";
import { ClearMatchesButton } from "@/components/jobs/clear-matches-button";
import { EmptyJobList } from "@/components/jobs/empty-job-list";
import { GettingStarted } from "@/components/jobs/getting-started";
import { JobCard } from "@/components/jobs/job-card";
import { JobFilters } from "@/components/jobs/job-filters";
import {
  JobSelectionBar,
  JobSelectionProvider,
} from "@/components/jobs/job-selection";
import { JobLettersProvider } from "@/components/jobs/job-letters";
import { RestoreAllButton } from "@/components/jobs/restore-all-button";
import { StatusTabs } from "@/components/jobs/status-tabs";
import { SyncProfileButton } from "@/components/jobs/sync-profile-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { getSavedLetters, letterDefaults } from "@/data/cover-letters";
import { getSavedCv } from "@/data/cv";
import { aiRequirements } from "@/lib/ai-requirements";
import {
  dashboardMatchesWhere,
  jobCardMatchSelect,
  newTabEmptyReason,
  startOfDay,
} from "@/lib/dashboard-matches";
import {
  clearableMatchesWhere,
  parseStatusTab,
  STATUS_TABS,
  statusTabOf,
  statusTabWhere,
  type StatusTab,
} from "@/lib/job-status";
import { hasLetterFacts } from "@/lib/letter-facts";
import { prisma } from "@/lib/prisma";
import {
  dashboardHref,
  MAX_SHOWN,
  PAGE_SIZE,
  parseDashboardFilters,
  showAllValue,
} from "@/lib/validation/dashboard-filters";
import { requireCurrentUser } from "@/lib/session";
import { cn, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Dina jobb" };

type DashboardSearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

export default function DashboardPage({
  searchParams,
}: {
  searchParams: DashboardSearchParams;
}) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Översikt"
        title="Dina jobb"
        description="Jobb från dina källor, samlade och rankade mot dina sökprofiler."
        aside={<BriefcaseBusinessIcon aria-hidden="true" className="size-8" />}
      />
      <Suspense fallback={<JobListSkeleton />}>
        <DashboardResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function DashboardResults({
  searchParams,
}: {
  searchParams: DashboardSearchParams;
}) {
  const [user, rawQuery] = await Promise.all([
    requireCurrentUser(),
    searchParams,
  ]);
  const query = parseDashboardFilters(rawQuery);
  // Sessionen är cachad, så Next vet inte att läsningarna nedan sker per request.
  await io();
  const [profiles, geminiCredential, userProfile, savedCv] = await Promise.all([
    prisma.searchProfile.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, lastSyncedAt: true },
    }),
    prisma.geminiCredential.findUnique({
      where: { userId: user.id },
      select: { id: true },
    }),
    prisma.userProfile.findUnique({
      where: { userId: user.id },
      select: { experience: true, projects: true, education: true },
    }),
    getSavedCv(user.id),
  ]);
  const readiness = {
    hasGeminiKey: geminiCredential !== null,
    hasLetterFacts: hasLetterFacts(savedCv, userProfile),
  };

  if (profiles.length === 0) {
    return <GettingStarted {...readiness} />;
  }

  const selectedProfile =
    profiles.find((profile) => profile.id === query.profile) ?? profiles[0];
  if (!selectedProfile) return null;

  const tab = parseStatusTab(query.status);
  const removedTab = tab === "removed";
  const startOfToday = startOfDay();

  // Filtren utom status. Antalet per flik räknas med samma filter.
  const whereOptions = {
    userId: user.id,
    searchProfileId: selectedProfile.id,
    filters: query,
    startOfToday,
  };
  const baseWhere = dashboardMatchesWhere(whereOptions);
  const removedWhere = dashboardMatchesWhere({
    ...whereOptions,
    removed: true,
  });

  const [matches, groupedCounts, removedCount, clearableCount, letters] =
    await Promise.all([
      prisma.jobMatch.findMany({
        where: removedTab
          ? removedWhere
          : { AND: [baseWhere, statusTabWhere(tab)] },
        // Postgres lägger NULL först vid DESC. Orankade och odaterade jobb ska
        // hamna sist, och jobb utan publiceringsdatum sorteras på när de hittades.
        // Borttagna: senast borttagna först.
        orderBy: removedTab
          ? [{ hiddenAt: "desc" }, { job: { firstSeenAt: "desc" } }]
          : query.sort === "date"
            ? [
                { job: { publishedAt: { sort: "desc", nulls: "last" } } },
                { job: { firstSeenAt: "desc" } },
              ]
            : [
                { relevanceScore: { sort: "desc", nulls: "last" } },
                { keywordScore: "desc" },
                { job: { publishedAt: { sort: "desc", nulls: "last" } } },
                { job: { firstSeenAt: "desc" } },
              ],
        take: query.visa,
        select: jobCardMatchSelect,
      }),
      prisma.jobMatch.groupBy({
        by: ["progress", "filterExcluded"],
        where: baseWhere,
        _count: { _all: true },
      }),
      prisma.jobMatch.count({ where: removedWhere }),
      prisma.jobMatch.count({
        where: { AND: [baseWhere, clearableMatchesWhere] },
      }),
      getSavedLetters(user.id),
    ]);
  const requirements = aiRequirements(readiness);
  const missingForAi = requirements.classify ?? requirements.coverLetter;

  const counts = Object.fromEntries(
    STATUS_TABS.map(({ value }) => [value, 0]),
  ) as Record<StatusTab, number>;
  for (const row of groupedCounts) {
    counts[statusTabOf(row)] += row._count._all;
  }
  counts.removed = removedCount;

  const filters = { ...query, profile: selectedProfile.id, status: tab };
  // Byte av flik börjar om från första sidan.
  const hrefForTab = (status: StatusTab) =>
    dashboardHref({ ...filters, status, visa: undefined });
  // Listan visar högst MAX_SHOWN jobb, så "alla" går bara att lova under det.
  const canShowMore = matches.length < counts[tab] && query.visa < MAX_SHOWN;
  const showAllHref = dashboardHref({
    ...filters,
    visa: showAllValue(counts[tab]),
  });
  const showAllLabel =
    counts[tab] > MAX_SHOWN ? `Visa de första ${MAX_SHOWN}` : "Visa alla";
  const listFilters = {
    q: query.q,
    location: query.location,
    source: query.source,
    workplace: query.workplace,
  };

  const sources = await prisma.jobSource.findMany({
    where: {
      jobs: {
        some: {
          matches: {
            some: {
              searchProfileId: selectedProfile.id,
              hiddenAt: removedTab ? { not: null } : null,
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
    select: { slug: true, name: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <nav className="flex flex-wrap gap-2" aria-label="Sökprofiler">
        {profiles.map((profile) => (
          <Link
            key={profile.id}
            href={`/dashboard?profile=${profile.id}`}
            prefetch
            className={cn(
              buttonVariants({
                size: "sm",
                variant:
                  profile.id === selectedProfile.id ? "default" : "outline",
              }),
            )}
          >
            {profile.name}
          </Link>
        ))}
      </nav>

      <SyncProfileButton
        key={selectedProfile.id}
        profileId={selectedProfile.id}
        lastSyncedAt={
          selectedProfile.lastSyncedAt
            ? formatDateTime(selectedProfile.lastSyncedAt)
            : null
        }
      />

      <JobFilters filters={filters} sources={sources} />

      {missingForAi ? (
        <Alert>
          <SparklesIcon aria-hidden="true" />
          <AlertTitle>
            {requirements.classify
              ? "AI-ranka och Personligt brev kräver en Gemini-nyckel"
              : "Personligt brev kräver ett sparat CV eller Om mig"}
          </AlertTitle>
          <AlertDescription>
            {requirements.classify
              ? "Med din egen nyckel från Google AI Studio kan jobben rankas mot profilen och du kan få förslag på personliga brev."
              : "AI skriver breven utifrån dina jobb, utbildningar och projekt. Spara ditt CV eller fyll i dem under Om mig."}{" "}
            <Link
              href={missingForAi.href}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              {missingForAi.linkLabel}
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}

      <StatusTabs active={tab} counts={counts} hrefFor={hrefForTab} />

      <div className="flex items-center justify-between">
        <div className="flex flex-wrap items-center gap-x-3">
          <p className="text-sm font-semibold text-foreground">
            {counts[tab]} jobb
            {matches.length < counts[tab] ? ` · visar ${matches.length}` : ""}
          </p>
          {canShowMore ? (
            <Link
              href={showAllHref}
              scroll={false}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              {showAllLabel}
            </Link>
          ) : null}
        </div>
        {tab === "new" ? (
          <ClearMatchesButton
            // Ny profil: ångra-raden gäller den förra profilens rensning.
            key={selectedProfile.id}
            searchProfileId={selectedProfile.id}
            clearableCount={clearableCount}
            filters={listFilters}
          />
        ) : removedTab && matches.length > 0 ? (
          <RestoreAllButton
            searchProfileId={selectedProfile.id}
            filters={listFilters}
          />
        ) : null}
      </div>

      <JobLettersProvider letters={letters} {...letterDefaults(user, savedCv)}>
        <JobSelectionProvider
          // Ny flik, profil eller nya filter: urvalet börjar om.
          key={JSON.stringify([selectedProfile.id, tab, listFilters])}
          visibleIds={matches.map((match) => match.jobId)}
        >
          <JobSelectionBar
            searchProfileId={selectedProfile.id}
            tab={tab}
            total={counts[tab]}
            filters={listFilters}
          />

          {matches.length === 0 ? (
            <EmptyJobList
              tab={tab}
              newReason={newTabEmptyReason({
                lastSyncedAt: selectedProfile.lastSyncedAt,
                filters: listFilters,
              })}
              editProfileHref={`/profiles/${selectedProfile.id}`}
              removedCount={removedCount}
              removedHref={hrefForTab("removed")}
            />
          ) : (
            <section
              className="grid gap-3"
              aria-label={`Jobb för ${selectedProfile.name}`}
            >
              {matches.map((match) => (
                <JobCard
                  key={match.jobId}
                  match={match}
                  startOfToday={startOfToday}
                  aiRequirements={requirements}
                  removed={removedTab}
                />
              ))}
              {canShowMore ? (
                <div className="flex flex-wrap justify-center gap-2">
                  <Link
                    href={dashboardHref({
                      ...filters,
                      visa: query.visa + PAGE_SIZE,
                    })}
                    scroll={false}
                    className={cn(buttonVariants({ variant: "outline" }))}
                  >
                    Visa fler ({counts[tab] - matches.length} till)
                  </Link>
                  <Link
                    href={showAllHref}
                    scroll={false}
                    className={cn(buttonVariants({ variant: "outline" }))}
                  >
                    {showAllLabel}
                  </Link>
                </div>
              ) : null}
            </section>
          )}
        </JobSelectionProvider>
      </JobLettersProvider>
    </div>
  );
}
