import { z } from "zod";

import { isWorkplaceLocation, JOB_SOURCE_SLUGS } from "@/lib/job-sources";

/** Högsta antal roller, nyckelord, platser eller uteslutna ord. */
const MAX_LIST_ITEMS = 30;

const commaSeparatedList = (required: boolean) =>
  z
    .string()
    .transform((value) => [
      ...new Set(
        value
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    ])
    .refine((items) => !required || items.length > 0, "Ange minst ett värde.")
    .refine(
      (items) => items.length <= MAX_LIST_ITEMS,
      `Högst ${MAX_LIST_ITEMS} värden per fält. Ta bort några och spara igen.`,
    )
    .refine(
      (items) => items.every((item) => item.length <= 80),
      "Varje värde får vara högst 80 tecken.",
    );

/**
 * Högsta antal sökprofiler per användare. Cron hämtar de profiler som väntat
 * längst, så många profiler från en användare skulle tränga undan andras.
 */
export const MAX_SEARCH_PROFILES = 10;

export const searchProfileSchema = z
  .object({
    id: z.string().cuid().optional(),
    name: z
      .string()
      .trim()
      .min(2, "Namnet måste innehålla minst 2 tecken.")
      .max(80, "Namnet får vara högst 80 tecken."),
    // Minst en roll eller ett nyckelord krävs, se nedan. Utan roller söker
    // synken på nyckelorden.
    roles: commaSeparatedList(false),
    keywords: commaSeparatedList(false),
    locations: commaSeparatedList(true).refine(
      (items) => !items.some(isWorkplaceLocation),
      "Ange orter som plats. Välj Distans eller Hybrid under Arbetsformer i stället.",
    ),
    workplaceTypes: z
      .array(z.enum(["REMOTE", "HYBRID", "ONSITE"]))
      .min(1, "Välj minst en arbetsform."),
    excludedTerms: commaSeparatedList(false),
    // Tomt blir null, inte undefined: Prisma hoppar över undefined vid
    // uppdatering, så ett sparat krav skulle annars inte gå att ta bort.
    maxExperienceYears: z.preprocess(
      (value) =>
        value === "" || value === null || value === undefined ? null : value,
      z.coerce.number().int().min(0).max(50).nullable(),
    ),
    sourceSlugs: z
      .array(z.enum(JOB_SOURCE_SLUGS))
      .min(1, "Välj minst en jobbkälla."),
    active: z.boolean(),
    // Kryssrutan "Spara ändå" efter varningen för okända orter. Sparas inte.
    allowUnknownLocations: z
      .literal("true", "Kontrollera formuläret.")
      .nullish()
      .transform((value) => value === "true"),
  })
  .refine(({ roles, keywords }) => roles.length + keywords.length > 0, {
    path: ["roles"],
    message: "Ange minst en roll eller ett nyckelord.",
  });

export const searchProfileIdSchema = z.string().cuid();
