import "server-only";

import { z } from "zod";

import { httpUrlSchema } from "@/integrations/shared/http-url";

import { cleanHtml, htmlToText } from "@/integrations/shared/html";
import { termMatches } from "@/integrations/shared/term-matching";

export const TEAMTAILOR_SITES = [
  {
    slug: "jobsolution",
    name: "Job Solution",
    baseUrl: "https://jobsolutionsweden.teamtailor.com",
  },
  {
    slug: "nexer-tech-talent",
    name: "Nexer Tech Talent",
    baseUrl: "https://techtalent.nexergroup.com",
  },
  { slug: "ants", name: "Ants", baseUrl: "https://jobb.ants.se" },
  {
    slug: "nexer-recruit",
    name: "Nexer Recruit",
    baseUrl: "https://lediga-jobb.nexerrecruit.com",
  },
  { slug: "amendo", name: "Amendo", baseUrl: "https://jobb.amendo.se" },
  {
    slug: "thalamus-it",
    name: "Thalamus IT",
    baseUrl: "https://jobb.thalamusit.se",
  },
  { slug: "planima", name: "Planima", baseUrl: "https://jobb.planima.se" },
  { slug: "avaron", name: "Avaron", baseUrl: "https://jobs.avaron.se" },
  // Poolias egen sida poolia.se/lediga-jobb hämtar annonserna härifrån.
  { slug: "poolia", name: "Poolia", baseUrl: "https://karriar.poolia.se" },
  // Listan länkar även till systersajten jobb.skillexecutive.se.
  {
    slug: "skill",
    name: "Skill",
    baseUrl: "https://jobb.skill.se",
    extraHosts: ["jobb.skillexecutive.se"],
  },
  { slug: "uniflex", name: "Uniflex", baseUrl: "https://karriar.uniflex.se" },
  { slug: "jurek", name: "Jurek", baseUrl: "https://jobb.jurek.se" },
  { slug: "hero", name: "Hero", baseUrl: "https://career.hero.se" },
  { slug: "prevas", name: "Prevas", baseUrl: "https://prevas.teamtailor.com" },
  // Använd domänen som annonslänkarna i flödet ligger på, inte bolagets
  // <slug>.teamtailor.com. Annars sorteras alla annonser bort (allowedHosts).
  { slug: "castra", name: "Castra", baseUrl: "https://karriar.castra.se" },
  { slug: "b3", name: "B3 Consulting Group", baseUrl: "https://bli.b3.se" },
  { slug: "wise", name: "Wise", baseUrl: "https://jobs.wise.se" },
  // Bara Academic Works egna tjänster, inte jobben hos deras kunder.
  {
    slug: "academic-work",
    name: "Academic Work",
    baseUrl: "https://career.academicwork.se",
  },
  { slug: "kry", name: "Kry", baseUrl: "https://career.kry.se" },
  {
    slug: "vardaga",
    name: "Vardaga",
    baseUrl: "https://vardaga.teamtailor.com",
  },
  { slug: "ahlens", name: "Åhléns", baseUrl: "https://jobb.ahlens.se" },
  {
    slug: "clas-ohlson",
    name: "Clas Ohlson",
    baseUrl: "https://jobb.clasohlson.com",
  },
  { slug: "oatly", name: "Oatly", baseUrl: "https://careers.oatly.com" },
  { slug: "boozt", name: "Boozt", baseUrl: "https://careers.booztgroup.com" },
  { slug: "avanza", name: "Avanza", baseUrl: "https://career.avanza.se" },
] as const;

export const teamtailorHitSchema = z.object({
  id: z.string().min(1),
  url: httpUrlSchema,
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().nullable(),
  description: z.string().nullable(),
  employmentType: z.string().nullable(),
  workplaceType: z.enum(["REMOTE", "HYBRID", "ONSITE", "UNKNOWN"]),
  publishedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
});

export type TeamtailorHit = z.infer<typeof teamtailorHitSchema>;
export type TeamtailorSite = (typeof TEAMTAILOR_SITES)[number];

const addressSchema = z
  .object({
    addressLocality: z.string().nullish(),
    addressRegion: z.string().nullish(),
    addressCountry: z
      .union([z.string(), z.object({ name: z.string().optional() })])
      .nullish(),
  })
  .optional();

const jobPostingSchema = z.object({
  "@type": z.literal("JobPosting"),
  title: z.string().min(1),
  description: z.string().optional(),
  datePosted: z.string().optional(),
  validThrough: z.string().optional(),
  employmentType: z.union([z.string(), z.array(z.string())]).optional(),
  jobLocationType: z.string().optional(),
  hiringOrganization: z.object({ name: z.string().min(1) }).optional(),
  jobLocation: z
    .union([
      z.object({ address: addressSchema }),
      z.array(z.object({ address: addressSchema })),
    ])
    .optional(),
});

/**
 * Bolagets JSON Feed på /jobs.json. Posterna valideras en och en, så att en
 * trasig annons inte tar med sig resten av bolaget.
 */
const feedSchema = z.object({
  next_url: z.string().nullish(),
  items: z.array(z.unknown()),
});

const feedItemSchema = z.object({
  url: httpUrlSchema,
  _jobposting: jobPostingSchema,
});

type FeedItem = z.infer<typeof feedItemSchema>;

/** 100 annonser per sida. De största, Vardaga och Uniflex, har runt 180. */
const MAX_FEED_PAGES = 15;

/** En annons i /jobs.md: "- [Titel](url) — Ort, Ort · Avdelning". */
const CARD_LINE = /^- \[(.*)\]\((https:\/\/[^)\s]+)\)(?: — (.*))?$/gm;
const MORE_RESULTS = /^_More results: (https:\/\/\S+?)_\s*$/m;

export async function searchTeamtailorSite(
  site: TeamtailorSite,
  options: { keywords: string[]; locations: string[] },
) {
  const [items, cardTexts] = await Promise.all([
    fetchFeedItems(site),
    fetchCardTexts(site),
  ]);

  const hits = items
    .filter((item) => {
      // Kortet har avdelningen ("Lager & logistik") och orterna som bolaget
      // visar, flödet har alla orter även när kortet säger "Flera platser".
      const text = [
        cardTexts.get(item.url),
        item._jobposting.title,
        ...placesOf(item._jobposting),
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("sv-SE");
      return matchesProfile(text, options);
    })
    .map((item) => toHit(site, item));

  return { hits };
}

/**
 * Domänerna som bolagets annonser får ligga på: sajtens egen och eventuella
 * systersajter. En annons på någon annan domän tas aldrig med, så att ett
 * ändrat eller kapat flöde inte kan peka användaren vart som helst.
 */
function allowedHosts(site: TeamtailorSite) {
  return new Set([
    new URL(site.baseUrl).hostname,
    ...("extraHosts" in site ? site.extraHosts : []),
  ]);
}

/** Annonsens adress, eller null om den inte är en annons hos bolaget. */
function jobUrl(value: string, hosts: Set<string>) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !hosts.has(url.hostname)) return null;
  // Annonser på andra språk ligger under t.ex. /da/jobs/ eller /en-GB/jobs/.
  if (!url.pathname.includes("/jobs/")) return null;
  return url.toString();
}

async function fetchFeedItems(site: TeamtailorSite) {
  const hosts = allowedHosts(site);
  const items = new Map<string, FeedItem>();
  let posts = 0;
  let readable = 0;
  const accept = "application/feed+json, application/json";
  await fetchPages(site, "/jobs.json", accept, (body) => {
    const feed = feedSchema.parse(JSON.parse(body));
    posts += feed.items.length;
    for (const raw of feed.items) {
      const parsed = feedItemSchema.safeParse(raw);
      if (!parsed.success) continue;
      readable += 1;
      const url = jobUrl(parsed.data.url, hosts);
      if (url && !items.has(url)) items.set(url, { ...parsed.data, url });
    }
    return feed.items.length > 0 ? feed.next_url : null;
  });
  // Har Teamtailor bytt format ska bolaget räknas som nere. Annars ser det ut
  // som att bolaget saknar jobb, och olästa matchningar städas bort efter en
  // vecka.
  if (posts > 0 && readable === 0) {
    throw new Error("Teamtailor-flödet hade inga annonser som gick att läsa.");
  }
  return [...items.values()];
}

/** Kortets text per annonsadress, i gemener. */
async function fetchCardTexts(site: TeamtailorSite) {
  const hosts = allowedHosts(site);
  const texts = new Map<string, string>();
  await fetchPages(site, "/jobs.md", "text/markdown", (body) => {
    let lines = 0;
    for (const [, title, href, details] of body.matchAll(CARD_LINE)) {
      lines += 1;
      const url = href ? jobUrl(href, hosts) : null;
      if (!url || texts.has(url)) continue;
      texts.set(
        url,
        cleanHtml(`${title} ${details ?? ""}`).toLocaleLowerCase("sv-SE"),
      );
    }
    return lines > 0 ? body.match(MORE_RESULTS)?.[1] : null;
  });
  return texts;
}

/**
 * Hämtar sida efter sida. `readPage` läser en sida och returnerar adressen
 * till nästa. Nästa sida hämtas bara från sajtens egen värd, aldrig två
 * gånger och högst MAX_FEED_PAGES sidor, så att ett flöde inte kan skicka
 * servern till andra adresser eller runt i en slinga.
 */
async function fetchPages(
  site: TeamtailorSite,
  path: string,
  accept: string,
  readPage: (body: string) => string | null | undefined,
) {
  const host = new URL(site.baseUrl).hostname;
  const visited = new Set<string>();
  let url: URL | null = new URL(path, site.baseUrl);
  for (let page = 0; url && page < MAX_FEED_PAGES; page += 1) {
    visited.add(url.toString());
    const response = await fetch(url, requestOptions(accept));
    if (!response.ok) {
      throw new Error(`Teamtailor svarade med status ${response.status}.`);
    }
    url = nextPageUrl(readPage(await response.text()), host, visited);
  }
}

function nextPageUrl(
  value: string | null | undefined,
  host: string,
  visited: Set<string>,
) {
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== host) return null;
  return visited.has(url.toString()) ? null : url;
}

/**
 * Kortets text (titel, ort och avdelning) mot profilen. Roller matchas med
 * synonymer, så "Frontendutvecklare" hittar "Frontend Developer".
 */
export function matchesProfile(
  text: string,
  { keywords, locations }: { keywords: string[]; locations: string[] },
) {
  const keywordMatch = keywords.some((value) => termMatches(value, text));
  const locationMatch =
    locations.length === 0 ||
    locations.some((value) => text.includes(value.toLocaleLowerCase("sv-SE")));
  return keywordMatch && locationMatch;
}

type JobPosting = z.infer<typeof jobPostingSchema>;

/** Orter och regioner i annonsen, utan dubbletter. */
function placesOf(posting: JobPosting) {
  const locations = Array.isArray(posting.jobLocation)
    ? posting.jobLocation
    : posting.jobLocation
      ? [posting.jobLocation]
      : [];
  const places = locations.flatMap(({ address }) => [
    address?.addressLocality,
    address?.addressRegion,
  ]);
  return [
    ...new Set(places.filter((place): place is string => Boolean(place))),
  ];
}

function toHit(site: TeamtailorSite, { url, _jobposting: posting }: FeedItem) {
  const location = placesOf(posting).join(", ");
  const remote = posting.jobLocationType?.toUpperCase().includes("TELECOMMUTE");

  return teamtailorHitSchema.parse({
    // Samma id som när annonserna skrapades från HTML, så att sparade jobb
    // känns igen. Därför blir /da/jobs/1-x till "bs/1-x": det ser konstigt ut
    // men får inte ändras utan en migrering av sparade jobb.
    id: `${new URL(site.baseUrl).hostname}:${new URL(url).pathname.slice("/jobs/".length)}`,
    url,
    title: posting.title,
    // Trimmas: Amendo skickar t.ex. "Amendo " med mellanslag på slutet.
    company: posting.hiringOrganization?.name.trim() || site.name,
    location: location || null,
    description: posting.description ? htmlToText(posting.description) : null,
    employmentType: Array.isArray(posting.employmentType)
      ? posting.employmentType.join(", ")
      : (posting.employmentType ?? null),
    workplaceType: remote ? "REMOTE" : "UNKNOWN",
    publishedAt: posting.datePosted ?? null,
    expiresAt: posting.validThrough ?? null,
  });
}

function requestOptions(accept: string): RequestInit {
  return {
    headers: {
      Accept: accept,
      "User-Agent": "Jobbsamlaren/1.0 (+https://www.jobbsamlaren.se)",
    },
    signal: AbortSignal.timeout(15_000),
  };
}
