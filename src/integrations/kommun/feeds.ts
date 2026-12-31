import "server-only";

import { z } from "zod";

import { htmlToText } from "@/integrations/shared/html";

/**
 * Sidor som laddar in annonserna med JavaScript. HTML:en är tom, men samma
 * domän har annonserna som JSON.
 */
export type MunicipalFeed = {
  kind: "SITEVISION_POSITIONS" | "VISMA_ASSIGNMENTS";
  url: string;
};

export type FeedJob = {
  /** Det som sidan själv sätter in i länken till annonsen. */
  reference: string;
  title: string;
  description: string | null;
  employmentType: string | null;
  town: string | null;
  county: string | null;
  publishedAt: string | null;
  expiresAt: string | null;
};

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}/)
  .transform((value) => value.slice(0, 10))
  .nullish()
  .catch(null);

const nameSchema = z.object({ name: z.string() }).nullish().catch(null);
const vismaNameSchema = z.object({ Name: z.string() }).nullish().catch(null);

const positionSchema = z.object({
  guid: z.string().regex(/^[0-9a-f-]{36}$/i),
  title: z.string().trim().min(2),
  publishStartDate: dateSchema,
  applicationEndDate: dateSchema,
  employmentType: nameSchema,
});

const assignmentSchema = z.object({
  "@AssignmentId": z.string().regex(/^\d+$/),
  IsInternal: z.string().nullish(),
  PublishStartDate: dateSchema,
  ApplicationEndDate: dateSchema,
  Localization: z.object({
    AssignmentLoc: z.object({
      AssignmentTitle: z.string().trim().min(2),
      WorkDescr: z.string().nullish(),
      Municipality: vismaNameSchema,
      County: vismaNameSchema,
      EmploymentType: vismaNameSchema,
    }),
  }),
});

const positionsFeedSchema = z.object({ positions: z.array(z.unknown()) });
const assignmentsFeedSchema = z.object({
  Assignmentlist: z.object({
    Assignments: z.object({ Assignment: z.unknown() }).nullish(),
  }),
});

/** Sista ansökningsdag: annonsen räknas som utgången dagen efter. */
export function endOfDay(date: string | null | undefined) {
  return date ? `${date}T23:59:59+01:00` : null;
}

/** Annonserna i flödet. Enstaka trasiga annonser hoppas över. */
export function parseMunicipalFeed(
  data: unknown,
  kind: MunicipalFeed["kind"],
  sourceName: string,
): FeedJob[] {
  const { items, jobs } =
    kind === "SITEVISION_POSITIONS"
      ? parsePositions(data, sourceName)
      : parseAssignments(data, sourceName);
  if (items > 0 && jobs.length === 0) throw unexpectedFormat(sourceName);
  return jobs.filter((job) => job !== "INTERNAL");
}

type ParsedFeed = { items: number; jobs: Array<FeedJob | "INTERNAL"> };

function parsePositions(data: unknown, sourceName: string): ParsedFeed {
  const feed = positionsFeedSchema.safeParse(data);
  if (!feed.success) throw unexpectedFormat(sourceName);

  const jobs = feed.data.positions.flatMap((item) => {
    const parsed = positionSchema.safeParse(item);
    if (!parsed.success) return [];
    const position = parsed.data;
    return [
      {
        reference: position.guid,
        title: position.title,
        description: null,
        employmentType: position.employmentType?.name ?? null,
        town: null,
        county: null,
        publishedAt: position.publishStartDate ?? null,
        expiresAt: endOfDay(position.applicationEndDate),
      },
    ];
  });
  return { items: feed.data.positions.length, jobs };
}

function parseAssignments(data: unknown, sourceName: string): ParsedFeed {
  const feed = assignmentsFeedSchema.safeParse(data);
  if (!feed.success) throw unexpectedFormat(sourceName);

  // Flödet är XML som gjorts om till JSON: en ensam annons är inte en lista.
  const assignment = feed.data.Assignmentlist.Assignments?.Assignment ?? [];
  const items = Array.isArray(assignment) ? assignment : [assignment];

  const jobs = items.flatMap((item): Array<FeedJob | "INTERNAL"> => {
    const parsed = assignmentSchema.safeParse(item);
    if (!parsed.success) return [];
    // Interna tjänster går bara att söka för dem som redan är anställda.
    if (parsed.data.IsInternal === "1") return ["INTERNAL"];
    const ad = parsed.data.Localization.AssignmentLoc;
    return [
      {
        reference: parsed.data["@AssignmentId"],
        title: ad.AssignmentTitle,
        description: ad.WorkDescr ? htmlToText(ad.WorkDescr) || null : null,
        employmentType: ad.EmploymentType?.Name ?? null,
        town: ad.Municipality?.Name ?? null,
        county: ad.County?.Name ?? null,
        publishedAt: parsed.data.PublishStartDate ?? null,
        expiresAt: endOfDay(parsed.data.ApplicationEndDate),
      },
    ];
  });
  return { items: items.length, jobs };
}

function unexpectedFormat(sourceName: string) {
  return new Error(`${sourceName} returnerade ett oväntat annonsformat.`);
}
