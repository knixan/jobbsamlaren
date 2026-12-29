import { z } from "zod";

import { documentDesignSchema } from "@/lib/validation/document-design";
import { httpUrlSchema } from "@/lib/validation/http-url";

/** Högsta antal poster per avsnitt. */
export const CV_LIMITS = {
  links: 6,
  experience: 20,
  education: 20,
  projects: 20,
  skills: 40,
  languages: 10,
} as const;

/** Längsta text i presentation, beskrivningar och Övrigt. */
export const CV_TEXT_MAX = 2000;

function text(max: number) {
  return z
    .string()
    .trim()
    .max(max, `Högst ${max.toLocaleString("sv-SE")} tecken.`);
}

function required(max: number, message: string) {
  return text(max).min(1, message);
}

function list<Item extends z.ZodType>(item: Item, max: number) {
  return z.array(item).max(max, `Högst ${max} poster.`);
}

/** Skiljer posterna åt i formuläret. Betyder inget på servern. */
const itemId = z.string().min(1).max(40);

const dateMessage = "Skriv år eller år och månad, t.ex. 2024 eller 2024-03.";

export const cvDateSchema = z
  .string()
  .trim()
  .regex(/^((19|20)\d{2}(-(0[1-9]|1[0-2]))?)?$/, dateMessage);

/**
 * En länk utan https:// får det tillagt, så att "linkedin.com/in/anna"
 * fungerar. Andra protokoll (javascript:, data:) nekas av httpUrlSchema.
 */
const linkSchema = z
  .string()
  .trim()
  .max(300, "Länken får vara högst 300 tecken.")
  .transform((url) =>
    url === "" || /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`,
  )
  .pipe(
    z.union([z.literal(""), httpUrlSchema], {
      error: "Ange en giltig länk, t.ex. https://linkedin.com/in/ditt-namn.",
    }),
  );

const period = {
  start: cvDateSchema,
  end: cvDateSchema,
  /** Pågående jobb eller studier. Slutdatumet används då inte. */
  current: z.boolean(),
};

function endsAfterStart(item: {
  start: string;
  end: string;
  current: boolean;
}) {
  if (item.current || !item.start || !item.end) return true;
  // Saknar något av datumen månad jämförs bara åren.
  const length = Math.min(item.start.length, item.end.length);
  return item.start.slice(0, length) <= item.end.slice(0, length);
}

const periodError = {
  message: "Slutdatumet är före startdatumet.",
  path: ["end"],
};

export const cvContentSchema = z.object({
  name: required(100, "Fyll i ditt namn."),
  headline: text(120),
  email: z.union([z.literal(""), z.email("Ange en giltig e-postadress.")], {
    error: "Ange en giltig e-postadress.",
  }),
  phone: text(40),
  location: text(100),
  links: list(z.object({ id: itemId, url: linkSchema }), CV_LIMITS.links),
  summary: text(CV_TEXT_MAX),
  experience: list(
    z
      .object({
        id: itemId,
        title: required(120, "Fyll i en titel."),
        employer: text(120),
        location: text(100),
        ...period,
        description: text(CV_TEXT_MAX),
      })
      .refine(endsAfterStart, periodError),
    CV_LIMITS.experience,
  ),
  education: list(
    z
      .object({
        id: itemId,
        title: required(120, "Fyll i utbildningens namn."),
        school: text(120),
        ...period,
        description: text(CV_TEXT_MAX),
      })
      .refine(endsAfterStart, periodError),
    CV_LIMITS.education,
  ),
  projects: list(
    z.object({
      id: itemId,
      title: required(120, "Fyll i projektets namn."),
      url: linkSchema,
      description: text(CV_TEXT_MAX),
    }),
    CV_LIMITS.projects,
  ),
  skills: list(required(80, "Fyll i en kompetens."), CV_LIMITS.skills),
  languages: list(
    z.object({
      id: itemId,
      name: required(60, "Fyll i språket."),
      level: text(60),
    }),
    CV_LIMITS.languages,
  ),
  other: text(CV_TEXT_MAX),
});

export type CvContent = z.infer<typeof cvContentSchema>;

export const saveCvSchema = z.object({
  content: cvContentSchema,
  design: documentDesignSchema,
  /** När CV:t som sidan öppnade med sparades, eller null om det inte fanns. */
  savedAt: z.iso.datetime().nullable(),
});

export type SaveCvInput = z.input<typeof saveCvSchema>;

export function emptyCvContent({
  name,
  email,
}: {
  name: string;
  email: string;
}): CvContent {
  return {
    name,
    headline: "",
    email,
    phone: "",
    location: "",
    links: [],
    summary: "",
    experience: [],
    education: [],
    projects: [],
    skills: [],
    languages: [],
    other: "",
  };
}

/**
 * Felen per fält, med sökvägen som nyckel (till exempel "experience.0.title").
 * Bara första felet per fält tas med.
 */
export function cvContentErrors(content: unknown): Record<string, string> {
  const parsed = cvContentSchema.safeParse(content);
  if (parsed.success) return {};

  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    errors[issue.path.join(".")] ??= issue.message;
  }
  return errors;
}
