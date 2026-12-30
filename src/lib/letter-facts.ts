import type { SavedCv } from "@/data/cv";
import { formatCvPeriod } from "@/lib/cv-format";
import type { CvContent } from "@/lib/validation/cv-document";
import type { UserProfileInput } from "@/lib/validation/user-profile";

type ProfileFacts = Pick<
  UserProfileInput,
  "experience" | "projects" | "education"
>;

/** Om CV:t har minst ett jobb, en utbildning eller ett projekt. */
export function hasCvFacts(cv: SavedCv) {
  if (cv.status !== "ok") return false;
  const { experience, education, projects } = cv.content;
  return experience.length + education.length + projects.length > 0;
}

/**
 * Om AI har något att skriva ett personligt brev utifrån. Att CV:t eller Om mig
 * är sparat räcker inte: de kan vara sparade med bara ett namn eller ett tonläge,
 * och då skulle AI hitta på resten.
 */
export function hasLetterFacts(cv: SavedCv, profile: ProfileFacts | null) {
  return (
    hasCvFacts(cv) ||
    Boolean(
      profile &&
      (profile.experience.trim() ||
        profile.projects.trim() ||
        profile.education.trim()),
    )
  );
}

/**
 * CV:t som text till AI:s brev. Kontaktuppgifter, länkar, orter och Övrigt (där
 * referenser kan stå) skickas aldrig. Varje avsnitt kapas för sig, så att ett
 * långt avsnitt inte tränger ut resten.
 */
export function cvToLetterText(content: CvContent) {
  const sections: [title: string, text: string, max: number][] = [
    ["Yrkestitel", content.headline, 200],
    ["Presentation", content.summary, 3_000],
    [
      "Erfarenhet",
      items(content.experience, (item) => [
        item.title,
        item.employer,
        formatCvPeriod(item),
      ]),
      10_000,
    ],
    [
      "Utbildning",
      items(content.education, (item) => [
        item.title,
        item.school,
        formatCvPeriod(item),
      ]),
      3_000,
    ],
    ["Projekt", items(content.projects, (item) => [item.title]), 5_000],
    ["Kompetenser", content.skills.join(", "), 3_000],
    [
      "Språk",
      content.languages
        .map(({ name, level }) => (level ? `${name} (${level})` : name))
        .join(", "),
      3_000,
    ],
  ];

  return sections
    .filter(([, text]) => text)
    .map(([title, text, max]) => `${title}:\n${text.slice(0, max)}`)
    .join("\n\n");
}

/** En rad per post, med beskrivningen under. */
function items<Item extends { description: string }>(
  list: Item[],
  heading: (item: Item) => string[],
) {
  return list
    .map((item) => {
      const title = `- ${heading(item).filter(Boolean).join(", ")}`;
      return item.description ? `${title}\n${item.description}` : title;
    })
    .join("\n");
}
