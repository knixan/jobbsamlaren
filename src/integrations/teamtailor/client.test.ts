import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  searchTeamtailorSite,
  TEAMTAILOR_SITES,
  matchesProfile,
} from "@/integrations/teamtailor/client";

const SITE = TEAMTAILOR_SITES[0];
const BASE = new URL(SITE.baseUrl).origin;
const HOST = new URL(SITE.baseUrl).hostname;

type Posting = Record<string, unknown>;

const posting = (title: string, extra: Posting = {}): Posting => ({
  "@type": "JobPosting",
  title,
  ...extra,
});

const item = (url: string, jobPosting: Posting) => ({
  id: crypto.randomUUID(),
  url,
  title: jobPosting.title,
  _jobposting: jobPosting,
});

const place = (
  addressLocality: string,
  addressRegion: string | null = null,
) => ({
  "@type": "Place",
  address: { addressLocality, addressRegion, addressCountry: "SE" },
});

/** En giltig annons, för tester som bara räknar sidor. */
const anyJob = item(`${BASE}/jobs/1-lagerarbetare`, posting("Lagerarbetare"));

/**
 * Svarar som en Teamtailor-sajt: sidorna i `json` på /jobs.json och sidorna i
 * `md` på /jobs.md (sida 1 först). En sida utöver listan är tom.
 */
function mockSite({ json = [], md = [] }: { json?: unknown[]; md?: string[] }) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(String(input));
    const page = Number(url.searchParams.get("page") ?? "1");
    if (url.pathname === "/jobs.json") {
      return Response.json(json[page - 1] ?? { items: [] });
    }
    if (url.pathname === "/jobs.md") return new Response(md[page - 1] ?? "");
    return new Response("", { status: 404 });
  });
}

const requested = (fetchSpy: ReturnType<typeof mockSite>) =>
  fetchSpy.mock.calls.map(([input]) => new URL(String(input)));

describe("Teamtailor-flödet", () => {
  afterEach(() => vi.restoreAllMocks());

  it("läser en annons i flödet till ett jobb", async () => {
    mockSite({
      json: [
        {
          next_url: null,
          items: [
            item(
              `${BASE}/jobs/123-react-developer`,
              posting("React Developer", {
                description: "<p>Bygg appar med React.</p>",
                datePosted: "2026-12-01T00:00:00+01:00",
                validThrough: "2027-01-05T23:59:59+01:00",
                employmentType: "FULL_TIME",
                jobLocationType: "TELECOMMUTE",
                hiringOrganization: { name: "Exempel AB" },
                jobLocation: [
                  place("Stockholm", "Stockholms län"),
                  place("Stockholm"),
                ],
              }),
            ),
          ],
        },
      ],
    });

    const { hits } = await searchTeamtailorSite(SITE, {
      keywords: ["React"],
      locations: ["Stockholm"],
    });

    expect(hits).toEqual([
      {
        id: `${HOST}:123-react-developer`,
        url: `${BASE}/jobs/123-react-developer`,
        title: "React Developer",
        company: "Exempel AB",
        location: "Stockholm, Stockholms län",
        description: "Bygg appar med React.",
        employmentType: "FULL_TIME",
        workplaceType: "REMOTE",
        publishedAt: "2026-12-01T00:00:00+01:00",
        expiresAt: "2027-01-05T23:59:59+01:00",
      },
    ]);
  });

  it("hämtar bara flödena, inte annonssidorna", async () => {
    const fetchSpy = mockSite({
      json: [
        {
          items: [
            item(`${BASE}/jobs/1-lagerarbetare`, posting("Lagerarbetare")),
          ],
        },
      ],
    });

    const { hits } = await searchTeamtailorSite(SITE, {
      keywords: ["Lagerarbetare"],
      locations: [],
    });

    expect(hits).toHaveLength(1);
    expect(
      requested(fetchSpy)
        .map((url) => url.pathname)
        .sort(),
    ).toEqual(["/jobs.json", "/jobs.md"]);
  });

  it("följer nästa-länken till sista sidan", async () => {
    mockSite({
      json: [
        {
          next_url: `${BASE}/jobs.json?page=2&per_page=100`,
          items: [
            item(`${BASE}/jobs/1-lagerarbetare`, posting("Lagerarbetare")),
          ],
        },
        {
          next_url: null,
          items: [
            item(`${BASE}/jobs/2-lagerarbetare`, posting("Lagerarbetare")),
          ],
        },
      ],
    });

    const { hits } = await searchTeamtailorSite(SITE, {
      keywords: ["Lagerarbetare"],
      locations: [],
    });

    expect(hits.map((hit) => hit.id)).toEqual([
      `${HOST}:1-lagerarbetare`,
      `${HOST}:2-lagerarbetare`,
    ]);
  });

  it("följer inte nästa-länken till en annan värd eller över http", async () => {
    for (const nextUrl of [
      "https://falsk.example/jobs.json?page=2",
      `http://${HOST}/jobs.json?page=2`,
    ]) {
      const fetchSpy = mockSite({
        json: [{ next_url: nextUrl, items: [anyJob] }],
      });

      await searchTeamtailorSite(SITE, { keywords: ["x"], locations: [] });

      const jsonRequests = requested(fetchSpy).filter(
        (url) => url.pathname === "/jobs.json",
      );
      expect(jsonRequests.map(String)).toEqual([`${BASE}/jobs.json`]);
      vi.restoreAllMocks();
    }
  });

  it("stannar när nästa-länken pekar på en sida som redan hämtats", async () => {
    const fetchSpy = mockSite({
      json: [{ next_url: `${BASE}/jobs.json`, items: [anyJob] }],
    });

    await searchTeamtailorSite(SITE, { keywords: ["x"], locations: [] });

    expect(
      requested(fetchSpy).filter((url) => url.pathname === "/jobs.json"),
    ).toHaveLength(1);
  });

  it("hämtar högst 15 sidor", async () => {
    const pages = Array.from({ length: 30 }, (_, index) => ({
      next_url: `${BASE}/jobs.json?page=${index + 2}`,
      items: [anyJob],
    }));
    const fetchSpy = mockSite({ json: pages });

    await searchTeamtailorSite(SITE, { keywords: ["x"], locations: [] });

    expect(
      requested(fetchSpy).filter((url) => url.pathname === "/jobs.json"),
    ).toHaveLength(15);
  });

  it("hoppar över en ogiltig post och tar med resten", async () => {
    mockSite({
      json: [
        {
          items: [
            item("javascript:alert(1)", posting("Lagerarbetare")),
            item(`${BASE}/jobs/2-lagerarbetare`, { "@type": "Organization" }),
            item(`${BASE}/jobs/3-lagerarbetare`, posting("Lagerarbetare")),
          ],
        },
      ],
    });

    const { hits } = await searchTeamtailorSite(SITE, {
      keywords: ["Lagerarbetare"],
      locations: [],
    });

    expect(hits.map((hit) => hit.id)).toEqual([`${HOST}:3-lagerarbetare`]);
  });

  it("ger samma id som förut för en annons på ett annat språk", async () => {
    // Id:t byggdes så när annonserna skrapades från HTML. Ändras det dubbleras
    // sparade jobb, så det här testet låser formatet.
    mockSite({
      json: [
        {
          items: [
            item(
              `${BASE}/da/jobs/7-linux-developer`,
              posting("Linux Developer"),
            ),
          ],
        },
      ],
    });

    const { hits } = await searchTeamtailorSite(SITE, {
      keywords: ["Linux"],
      locations: [],
    });

    expect(hits.map((hit) => hit.id)).toEqual([`${HOST}:bs/7-linux-developer`]);
  });

  it("räknar bolaget som nere när jobs.json svarar med fel", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      new URL(String(input)).pathname === "/jobs.json"
        ? new Response("", { status: 500 })
        : new Response(""),
    );

    await expect(
      searchTeamtailorSite(SITE, { keywords: ["x"], locations: [] }),
    ).rejects.toThrow("Teamtailor svarade med status 500");
  });

  it("räknar bolaget som nere när jobs.md svarar med fel", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      new URL(String(input)).pathname === "/jobs.md"
        ? new Response("", { status: 503 })
        : Response.json({ items: [] }),
    );

    await expect(
      searchTeamtailorSite(SITE, { keywords: ["x"], locations: [] }),
    ).rejects.toThrow("Teamtailor svarade med status 503");
  });

  it("räknar bolaget som nere när ingen annons i flödet går att läsa", async () => {
    // Byter Teamtailor format ska det synas som ett fel, inte som noll jobb.
    mockSite({
      json: [
        {
          items: [
            { url: `${BASE}/jobs/1-lagerarbetare`, title: "Lagerarbetare" },
            { url: `${BASE}/jobs/2-lagerarbetare`, title: "Lagerarbetare" },
          ],
        },
      ],
    });

    await expect(
      searchTeamtailorSite(SITE, { keywords: ["Lager"], locations: [] }),
    ).rejects.toThrow("Teamtailor");
  });

  it("räknar ett bolag utan lediga jobb som lyckat", async () => {
    mockSite({ json: [{ next_url: null, items: [] }] });

    await expect(
      searchTeamtailorSite(SITE, { keywords: ["Lager"], locations: [] }),
    ).resolves.toEqual({ hits: [] });
  });

  it("räknar bolaget som nere när flödet inte är JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("<html></html>"),
    );

    await expect(
      searchTeamtailorSite(SITE, { keywords: ["x"], locations: [] }),
    ).rejects.toThrow();
  });
});

describe("Teamtailor tar bara med annonser på bolagets egen sajt", () => {
  afterEach(() => vi.restoreAllMocks());

  it("hoppar över en annons som ligger på en annan domän", async () => {
    mockSite({
      json: [
        {
          items: [
            item(
              "https://falsk.example/jobs/9-react-developer",
              posting("React Developer"),
            ),
          ],
        },
      ],
    });

    const { hits } = await searchTeamtailorSite(SITE, {
      keywords: ["React"],
      locations: [],
    });

    expect(hits).toEqual([]);
  });

  it("tar med annonser från Skills systersajt", async () => {
    const skill = TEAMTAILOR_SITES.find((site) => site.slug === "skill")!;
    mockSite({
      json: [
        {
          items: [
            item(
              "https://jobb.skillexecutive.se/jobs/7-react-developer",
              posting("React Developer"),
            ),
          ],
        },
      ],
    });

    const { hits } = await searchTeamtailorSite(skill, {
      keywords: ["React"],
      locations: [],
    });

    expect(hits.map((hit) => hit.url)).toEqual([
      "https://jobb.skillexecutive.se/jobs/7-react-developer",
    ]);
  });
});

describe("Teamtailor-matchning mot kortet i jobs.md", () => {
  afterEach(() => vi.restoreAllMocks());

  const truck = item(
    `${BASE}/jobs/1-truckforare`,
    posting("Truckförare till kund", { jobLocation: [place("Göteborg")] }),
  );
  const search = () =>
    searchTeamtailorSite(SITE, {
      keywords: ["Lager"],
      locations: ["Göteborg"],
    });

  it("matchar på avdelningen, som bara finns på kortet", async () => {
    mockSite({
      json: [{ items: [truck] }],
      md: [
        `- [Truckförare till kund](${truck.url}) — Göteborg · Lager & Logistik\n`,
      ],
    });

    expect((await search()).hits).toHaveLength(1);
  });

  it("matchar bara titel och ort när kortet saknas", async () => {
    mockSite({ json: [{ items: [truck] }], md: [""] });

    expect((await search()).hits).toEqual([]);
  });

  it("läser en rad med hakparenteser i titeln", async () => {
    mockSite({
      json: [{ items: [truck] }],
      md: [
        `- [Truckförare [natt]](${truck.url}) — Göteborg · Lager & Logistik\n`,
      ],
    });

    expect((await search()).hits).toHaveLength(1);
  });

  it("följer nästa sida i jobs.md", async () => {
    mockSite({
      json: [{ items: [truck] }],
      md: [
        `# Jobs\n\n- [Annat jobb](${BASE}/jobs/2-annat) — Malmö\n\n_More results: ${BASE}/jobs.md?page=2&per_page=100_\n`,
        `- [Truckförare till kund](${truck.url}) — Göteborg · Lager & Logistik\n`,
      ],
    });

    expect((await search()).hits).toHaveLength(1);
  });

  it("matchar en ort från flödet när kortet säger Flera platser", async () => {
    const job = item(
      `${BASE}/jobs/3-iam-systemutvecklare`,
      posting("IAM-systemutvecklare", {
        jobLocation: [place("Luleå"), place("Stockholm")],
      }),
    );
    mockSite({
      json: [{ items: [job] }],
      md: [`- [IAM-systemutvecklare](${job.url}) — Flera platser · IT\n`],
    });

    const { hits } = await searchTeamtailorSite(SITE, {
      keywords: ["Systemutvecklare"],
      locations: ["Stockholm"],
    });

    expect(hits.map((hit) => hit.location)).toEqual(["Luleå, Stockholm"]);
  });
});

describe("Teamtailor-matchning på kortet", () => {
  it("hittar en engelsk titel för en svensk roll", () => {
    expect(
      matchesProfile("frontend developer stockholm", {
        keywords: ["Frontendutvecklare"],
        locations: ["Stockholm"],
      }),
    ).toBe(true);
  });

  it("kräver fortfarande att orten stämmer", () => {
    expect(
      matchesProfile("frontend developer göteborg", {
        keywords: ["Frontendutvecklare"],
        locations: ["Stockholm"],
      }),
    ).toBe(false);
  });
});

describe("Teamtailor-bolagens namn", () => {
  afterEach(() => vi.restoreAllMocks());

  function mockPosting(hiringOrganizationName: string) {
    mockSite({
      json: [
        {
          items: [
            item(
              `${BASE}/jobs/1-supportspecialist`,
              posting("Supportspecialist", {
                hiringOrganization: { name: hiringOrganizationName },
              }),
            ),
          ],
        },
      ],
    });
  }

  it("tar bort mellanslag runt bolagsnamnet", async () => {
    mockPosting("Amendo ");
    const { hits } = await searchTeamtailorSite(SITE, {
      keywords: ["support"],
      locations: [],
    });
    expect(hits[0]?.company).toBe("Amendo");
  });

  it("använder sidans namn när bolagsnamnet bara är mellanslag", async () => {
    mockPosting("   ");
    const { hits } = await searchTeamtailorSite(SITE, {
      keywords: ["support"],
      locations: [],
    });
    expect(hits[0]?.company).toBe(SITE.name);
  });
});

describe("Teamtailor-bolagen", () => {
  it("har unika slugs och värdnamn, eftersom jobbets id byggs av värdnamnet", () => {
    const slugs = TEAMTAILOR_SITES.map((site) => site.slug);
    const hosts = TEAMTAILOR_SITES.map(
      (site) => new URL(site.baseUrl).hostname,
    );
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(hosts).size).toBe(hosts.length);
  });

  it("har bara https-adresser utan sökväg, så /jobs.json kan läggas på", () => {
    for (const site of TEAMTAILOR_SITES) {
      const url = new URL(site.baseUrl);
      expect(url.protocol).toBe("https:");
      expect(url.pathname).toBe("/");
    }
  });
});
