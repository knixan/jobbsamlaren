import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  profileFindFirst: vi.fn(),
  sourceUpsert: vi.fn(),
  jobUpsert: vi.fn(),
  jobUpdate: vi.fn(),
  matchUpdate: vi.fn(),
  matchUpsert: vi.fn(),
  matchUpdateMany: vi.fn(),
  matchDeleteMany: vi.fn(),
  matchFindMany: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    searchProfile: { findFirst: mocks.profileFindFirst },
    jobSource: { upsert: mocks.sourceUpsert },
    job: { upsert: mocks.jobUpsert, update: mocks.jobUpdate },
    jobMatch: {
      update: mocks.matchUpdate,
      upsert: mocks.matchUpsert,
      updateMany: mocks.matchUpdateMany,
      deleteMany: mocks.matchDeleteMany,
      findMany: mocks.matchFindMany,
    },
  },
}));

import { syncScrapedSourceForProfile } from "@/integrations/shared/scraped-sync";

describe("delad synk för jobbträffar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.profileFindFirst.mockResolvedValue({
      id: "profile-1",
      roles: ["Frontendutvecklare"],
      keywords: ["React"],
      locations: ["Örebro"],
      workplaceTypes: [],
      excludedTerms: [],
      maxExperienceYears: null,
      sources: [{ jobSource: { slug: "kommun" } }],
    });
    mocks.sourceUpsert.mockResolvedValue({ id: "source-1" });
    mocks.matchFindMany.mockResolvedValue([]);
  });

  it("removes only stale unread matches when reconciliation is enabled", async () => {
    await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi.fn().mockResolvedValue([]),
      removeStaleUnreadMatches: true,
    });

    expect(mocks.matchDeleteMany).toHaveBeenCalledWith({
      where: {
        searchProfileId: "profile-1",
        progress: "UNREAD",
        hiddenAt: null,
        job: { sourceId: "source-1" },
      },
    });
  });

  it("preserves unread matches returned by the current sync", async () => {
    mocks.jobUpsert.mockResolvedValue({ id: "job-1" });

    await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi.fn().mockResolvedValue([
        {
          id: "kommun:1",
          url: "https://example.com/jobb/1",
          title: "Frontendutvecklare",
          company: "Exempelkommun",
          location: "Örebro",
          description: null,
          publishedAt: null,
        },
      ]),
      removeStaleUnreadMatches: true,
    });

    expect(mocks.matchDeleteMany).toHaveBeenCalledWith({
      where: {
        searchProfileId: "profile-1",
        progress: "UNREAD",
        hiddenAt: null,
        job: { sourceId: "source-1" },
        jobId: { notIn: ["job-1"] },
      },
    });
  });

  it("tar inte bort olästa jobb när källan bara svarade delvis", async () => {
    await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi.fn().mockResolvedValue({ hits: [], complete: false }),
      removeStaleUnreadMatches: true,
    });

    // Bara rensningen av utgångna annonser körs, inte den av saknade jobb.
    expect(mocks.matchDeleteMany).toHaveBeenCalledTimes(1);
    expect(mocks.matchDeleteMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        job: expect.objectContaining({ OR: expect.any(Array) }),
      }),
    });
  });

  it("ändrar aldrig användarens status eller dolda jobb", async () => {
    mocks.jobUpsert.mockResolvedValue({ id: "job-1" });

    await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi.fn().mockResolvedValue([
        {
          id: "kommun:1",
          url: "https://example.com/jobb/1",
          title: "Frontendutvecklare",
          company: "Exempelkommun",
          location: "Örebro",
          description: null,
          publishedAt: null,
        },
      ]),
    });

    const upsert = mocks.matchUpsert.mock.calls[0]?.[0];
    expect(upsert.update).not.toHaveProperty("hiddenAt");
    expect(upsert.update).not.toHaveProperty("progress");
    expect(upsert.update).toMatchObject({ filterExcluded: false });
    // Nyckelordsskälen skrivs bara på matchningar som AI inte har rankat.
    expect(mocks.matchUpdateMany).toHaveBeenCalledWith({
      where: {
        searchProfileId: "profile-1",
        jobId: "job-1",
        relevanceScore: null,
      },
      data: { reasons: ["Matchande roller: Frontendutvecklare."] },
    });
  });

  it("markerar jobb som filtret utesluter utan att röra statusen", async () => {
    mocks.profileFindFirst.mockResolvedValue({
      id: "profile-1",
      roles: ["Frontendutvecklare"],
      keywords: ["chef"],
      locations: ["Örebro"],
      workplaceTypes: [],
      excludedTerms: ["chef"],
      maxExperienceYears: null,
      sources: [{ jobSource: { slug: "kommun" } }],
    });
    mocks.jobUpsert.mockResolvedValue({ id: "job-1" });

    await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi.fn().mockResolvedValue([
        {
          id: "kommun:2",
          url: "https://example.com/jobb/2",
          title: "IT-chef",
          company: "Exempelkommun",
          location: "Örebro",
          description: null,
          publishedAt: null,
        },
      ]),
    });

    const upsert = mocks.matchUpsert.mock.calls[0]?.[0];
    expect(upsert.create).toMatchObject({ filterExcluded: true });
    expect(upsert.create).not.toHaveProperty("progress");
    expect(upsert.update).toMatchObject({
      filterExcluded: true,
      relevanceScore: null,
    });
    expect(upsert.update).not.toHaveProperty("progress");
    expect(mocks.matchUpdateMany).not.toHaveBeenCalled();
  });

  it("räknar nya, borttagna och uteslutna jobb", async () => {
    mocks.profileFindFirst.mockResolvedValue({
      id: "profile-1",
      roles: ["Frontendutvecklare"],
      keywords: ["chef"],
      locations: ["Örebro"],
      workplaceTypes: [],
      excludedTerms: ["chef"],
      maxExperienceYears: null,
      sources: [{ jobSource: { slug: "kommun" } }],
    });
    mocks.jobUpsert.mockResolvedValue({ id: "job-1" });
    mocks.matchFindMany.mockResolvedValueOnce([
      // Borttagen av användaren: räknas som borttagen, även om den är en chef-tjänst.
      { hiddenAt: new Date(), job: { externalId: "kommun:borttagen" } },
      // Redan i listan: varken ny eller borttagen.
      { hiddenAt: null, job: { externalId: "kommun:sedd" } },
    ]);
    const hit = (id: string, title: string) => ({
      id,
      url: `https://example.com/jobb/${id}`,
      title,
      company: "Exempelkommun",
      location: "Örebro",
      description: null,
      publishedAt: null,
    });

    const result = await syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source: {
        slug: "kommun",
        name: "Kommunala jobbsidor",
        baseUrl: "https://example.com",
        kind: "SCRAPER",
      },
      fetchHits: vi
        .fn()
        .mockResolvedValue([
          hit("kommun:ny", "Frontendutvecklare"),
          hit("kommun:sedd", "Frontendutvecklare"),
          hit("kommun:borttagen", "IT-chef"),
          hit("kommun:chef", "Enhetschef"),
        ]),
    });

    expect(mocks.matchFindMany).toHaveBeenCalledWith({
      where: { searchProfileId: "profile-1", job: { sourceId: "source-1" } },
      select: {
        hiddenAt: true,
        workplaceType: true,
        job: { select: { externalId: true } },
      },
    });
    expect(result).toEqual({
      fetched: 4,
      saved: 4,
      new: 1,
      hidden: 1,
      excluded: 1,
    });
  });

  const source = {
    slug: "kommun",
    name: "Kommunala jobbsidor",
    baseUrl: "https://example.com",
    kind: "SCRAPER" as const,
  };
  const sync = (
    options: Partial<Parameters<typeof syncScrapedSourceForProfile>[0]>,
  ) =>
    syncScrapedSourceForProfile({
      userId: "user-1",
      profileId: "profile-1",
      source,
      fetchHits: vi.fn().mockResolvedValue([]),
      ...options,
    });

  it("sparar inte nya jobb som saknar profilens ord", async () => {
    const result = await sync({
      fetchHits: vi.fn().mockResolvedValue([
        {
          id: "kommun:3",
          url: "https://example.com/jobb/3",
          title: "Värmepumpstekniker",
          company: "Exempelkommun",
          location: "Örebro",
          description: null,
          publishedAt: null,
        },
      ]),
    });

    expect(result).toMatchObject({ fetched: 1, saved: 0, new: 0, excluded: 0 });
    expect(mocks.jobUpsert).not.toHaveBeenCalled();
  });

  it("sparar arbetsformen som tolkad när den läses ur annonstexten", async () => {
    mocks.jobUpsert.mockResolvedValue({ id: "job-1" });
    const hit = {
      id: "kommun:4",
      url: "https://example.com/jobb/4",
      title: "Frontendutvecklare",
      company: "Exempelkommun",
      location: "Örebro",
      description: "Arbetsform: Hybrid",
      publishedAt: null,
    };

    await sync({
      fetchHits: vi
        .fn()
        .mockResolvedValue([
          hit,
          { ...hit, id: "kommun:5", workplaceType: "ONSITE" },
        ]),
    });

    expect(
      mocks.jobUpsert.mock.calls.map(([{ create }]) => [
        create.workplaceType,
        create.workplaceInferred,
      ]),
    ).toEqual([
      ["HYBRID", true],
      ["ONSITE", false],
    ]);
  });

  it("flyttar gamla jobb som inte längre passar till Exkluderade", async () => {
    const stored = (jobId: string, title: string, location: string) => ({
      jobId,
      workplaceType: null,
      job: {
        title,
        location,
        description: null,
        workplaceType: "UNKNOWN",
        workplaceInferred: false,
      },
    });
    mocks.matchFindMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        stored("ratt", "Frontendutvecklare", "Örebro"),
        stored("fel-ort", "Frontendutvecklare", "Stockholm"),
        stored("utan-ord", "Kock", "Örebro"),
      ]);

    await sync({ verifyStoredPlaces: true });

    expect(
      mocks.matchUpdate.mock.calls.map(([{ where, data }]) => [
        where.searchProfileId_jobId.jobId,
        data.filterExcluded,
        data.reasons,
      ]),
    ).toEqual([
      [
        "fel-ort",
        true,
        ["Exkluderad: Stockholm gick inte att koppla till profilens platser."],
      ],
      [
        "utan-ord",
        true,
        ["Exkluderad: ingen roll och inget nyckelord finns i annonsen."],
      ],
    ]);
    // Bara jobb under Nya: aldrig sparade, sökta eller borttagna jobb.
    expect(mocks.matchFindMany.mock.calls[1]?.[0].where).toMatchObject({
      hiddenAt: null,
      progress: { in: ["UNREAD", "READ"] },
    });
  });

  it("tolkar om en sparad arbetsform som lästes ur annonstexten", async () => {
    const stored = (jobId: string, workplaceInferred: boolean) => ({
      jobId,
      workplaceType: null,
      job: {
        title: "Frontendutvecklare",
        location: "Örebro",
        description: "Att arbeta helt på distans är inte möjligt.",
        workplaceType: "REMOTE",
        workplaceInferred,
      },
    });
    mocks.matchFindMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        stored("tolkad", true),
        stored("fran-kallan", false),
      ]);

    await sync({});

    expect(
      mocks.jobUpdate.mock.calls.map(([{ where, data }]) => [where.id, data]),
    ).toEqual([
      ["tolkad", { workplaceType: "ONSITE", workplaceInferred: true }],
    ]);
  });
});
