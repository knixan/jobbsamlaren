import { z } from "zod";

import {
  CV_LIMITS,
  CV_TEXT_MAX,
  cvContentSchema,
  cvDateSchema,
  type CvContent,
} from "@/lib/validation/cv-document";

const text = z.string();

const period = { start: text, end: text, current: z.boolean() };

/**
 * AI-svaret när ett gammalt CV läses in. Bara formen kontrolleras här;
 * toCvContent kortar och rensar värdena så att de ryms i formuläret.
 */
export const cvImportSchema = z.object({
  name: text,
  headline: text,
  email: text,
  phone: text,
  location: text,
  links: z.array(text),
  summary: text,
  experience: z.array(
    z.object({
      title: text,
      employer: text,
      location: text,
      ...period,
      description: text,
    }),
  ),
  education: z.array(
    z.object({ title: text, school: text, ...period, description: text }),
  ),
  projects: z.array(z.object({ title: text, url: text, description: text })),
  skills: z.array(text),
  languages: z.array(z.object({ name: text, level: text })),
  other: text,
});

export type CvImport = z.infer<typeof cvImportSchema>;

const linkSchema = cvContentSchema.shape.links.element.shape.url;

/** Styrtecken från trasiga PDF:er går inte att spara i databasen. */
function clean(value: string, max: number) {
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .trim()
    .slice(0, max)
    .trim();
}

/** \p{S} och \p{Co} täcker ●, ➢ och punkttecken från Words egna typsnitt. */
const LIST_ITEM = /^(?:[-–—•*·‣\p{S}\p{Co}]|o|\d+[.)])\s/u;

/** Raden slutar mitt i en mening: med komma, bindestreck eller ett småord. */
const ENDS_MID_SENTENCE =
  /(?:,|\p{L}-|\s(?:och|eller|samt|i|på|av|för|med|till|från|som|att|om|vid|en|ett|den|det|de|and|or|of|in|to|the|a|with|for))$/u;

const SKILL_MAX = 80;

/** Kortare rader än så är oftast egna rader, inte brutna av sidans kant. */
const WRAPPED_LINE_MIN = 30;

/**
 * Sätter ihop meningar som bröts där raden tog slut i den gamla filen.
 * Punktlistor, stycken och korta rader behåller sina radbrytningar. Är det
 * osäkert får raden stå kvar: en extra radbrytning är lättare att rätta än
 * två meningar som flutit ihop.
 */
function joinWrappedLines(value: string) {
  const lines = value.split(/\r?\n/).map((line) => line.trim());
  return lines.reduce((result, line, index) => {
    if (index === 0) return line;
    const previous = lines[index - 1];
    const isWrapped =
      line !== "" &&
      !LIST_ITEM.test(line) &&
      previous.length >= WRAPPED_LINE_MIN &&
      (/^\p{Ll}/u.test(line) || ENDS_MID_SENTENCE.test(previous));
    if (!isWrapped) return `${result}\n${line}`;
    // "AI-" + "assister" är ett ord, men "frontend-" + "och backend" är två.
    const isSplitWord =
      /\p{L}-$/u.test(previous) && !/^(?:och|eller|and|or)\s/i.test(line);
    return isSplitWord ? result + line : `${result} ${line}`;
  }, "");
}

/** Gruppnamn som inte säger något om själva kompetensen. */
const GROUP_NAMES =
  /^(?:frontend|backend|full-?stack|mobil|webb?|design|övrigt|other|verktyg|tools|teknik(?:er)?|tech(?:nologies)?|språk|programmeringsspråk|(?:programming )?languages|ramverk|frameworks|bibliotek|libraries|databas(?:er)?|databases?|devops|drift|moln|cloud|testning|testing|metoder|system|program(?:vara)?|kompetenser|skills)$/i;

/**
 * "Frontend: React, Next.js" blir React och Next.js. Andra rubriker behövs för
 * att förstå delarna, så "Truckkort: A1, A4" förblir en kompetens.
 */
function splitSkills(value: string) {
  const [, group, items] = /^([^:,]{1,40}):\s+([^]+)$/.exec(value.trim()) ?? [];
  const isGroup = group !== undefined && GROUP_NAMES.test(group.trim());
  if (group && !isGroup && value.trim().length <= SKILL_MAX) return [value];
  // Komman inom parentes hör till kompetensen: "Testning (enhet, e2e)".
  const parts = (isGroup ? items : value).split(/,(?!\d)\s*(?![^(]*\))/);
  return isGroup && parts.length === 1 ? [value] : parts;
}

const LANGUAGE_LEVEL =
  /^(?:modersmål|flytande|god|goda|grundläggande|mycket|obehindrat|tal|skrift|native|fluent|basic|good)$/i;

/** "Svenska och engelska" blir två språk, även när AI delat det fel. */
function splitLanguages({ name, level }: { name: string; level: string }) {
  const levelIsLanguage = /^(?:och|and|&)\s+\p{L}+$/iu.test(level.trim());
  const joined = levelIsLanguage ? `${name} ${level.trim()}` : name;
  const names = joined.trim().split(/,\s+|\s+(?:och|and|&)\s+/i);
  // Dela bara när varje del ser ut som ett språk, inte "i tal och skrift".
  const areLanguages = names.every(
    (part) => /^\p{L}+$/u.test(part) && !LANGUAGE_LEVEL.test(part),
  );
  if (names.length === 1 || !areLanguages) return [{ name, level }];
  return names.map((language) => ({
    name: language.charAt(0).toUpperCase() + language.slice(1),
    level: levelIsLanguage ? "" : level,
  }));
}

/** "2020-3" och "2020-03-01" blir "2020-03". */
function normalizeDate(value: string) {
  const [, year, month] =
    /^(\d{4})[-/.](\d{1,2})(?:[-/.]\d{1,2})?$/.exec(value.trim()) ?? [];
  return year ? `${year}-${month.padStart(2, "0")}` : value;
}

/**
 * Gör om AI-svaret till innehållet i formuläret. onLoss anropas när något inte
 * fick plats eller inte gick att tolka, så att användaren kan få veta det.
 */
export function toCvContent(
  cv: CvImport,
  onLoss: () => void = () => {},
): CvContent {
  function short(value: string, max: number) {
    if (value.trim().length > max) onLoss();
    return clean(value, max);
  }
  const long = (value: string) => short(joinWrappedLines(value), CV_TEXT_MAX);

  /** Värdet om det klarar schemat, annars tomt så att användaren fyller i. */
  function valid(schema: z.ZodType<string>, value: string) {
    const parsed = schema.safeParse(value.trim());
    if (!parsed.success) onLoss();
    return parsed.data ?? "";
  }

  function limit<Item>(items: Item[], max: number) {
    if (items.length > max) onLoss();
    return items.slice(0, max);
  }

  const period = (item: { start: string; end: string; current: boolean }) => ({
    start: valid(cvDateSchema, normalizeDate(item.start)),
    end: item.current ? "" : valid(cvDateSchema, normalizeDate(item.end)),
    current: item.current,
  });

  const skills = cv.skills
    .flatMap(splitSkills)
    .map((skill) => short(skill, SKILL_MAX))
    .filter(Boolean);

  return {
    name: short(cv.name, 100),
    headline: short(cv.headline, 120),
    email: valid(cvContentSchema.shape.email, cv.email),
    phone: short(cv.phone, 40),
    location: short(cv.location, 100),
    links: limit(
      cv.links.map((url) => valid(linkSchema, url)).filter(Boolean),
      CV_LIMITS.links,
    ).map((url, index) => ({ id: `link-${index}`, url })),
    summary: long(cv.summary),
    experience: limit(cv.experience, CV_LIMITS.experience).map(
      (item, index) => ({
        id: `experience-${index}`,
        title: short(item.title, 120),
        employer: short(item.employer, 120),
        location: short(item.location, 100),
        ...period(item),
        description: long(item.description),
      }),
    ),
    education: limit(cv.education, CV_LIMITS.education).map((item, index) => ({
      id: `education-${index}`,
      title: short(item.title, 120),
      school: short(item.school, 120),
      ...period(item),
      description: long(item.description),
    })),
    projects: limit(cv.projects, CV_LIMITS.projects).map((item, index) => ({
      id: `project-${index}`,
      title: short(item.title, 120),
      url: valid(linkSchema, item.url),
      description: long(item.description),
    })),
    // Samma kompetens två gånger skulle bli två taggar med samma nyckel.
    skills: limit(
      skills.filter(
        (skill, index) =>
          skills.findIndex(
            (other) => other.toLowerCase() === skill.toLowerCase(),
          ) === index,
      ),
      CV_LIMITS.skills,
    ),
    languages: limit(
      cv.languages
        .flatMap(splitLanguages)
        .map((item) => ({
          name: short(item.name, 60),
          level: short(item.level, 60),
        }))
        .filter(({ name }) => name),
      CV_LIMITS.languages,
    ).map((item, index) => ({ id: `language-${index}`, ...item })),
    other: long(cv.other),
  };
}
