import "server-only";

import type { SavedCv } from "@/data/cv";
import {
  DEFAULT_DOCUMENT_DESIGN,
  type DocumentDesign,
} from "@/lib/document-design";
import { prisma } from "@/lib/prisma";
import {
  MAX_COVER_LETTERS,
  type SaveCoverLetterData,
} from "@/lib/validation/cover-letter";
import type { CvContent } from "@/lib/validation/cv-document";
import { documentDesignSchema } from "@/lib/validation/document-design";

export type SavedLetter = {
  id: string;
  jobId: string | null;
  title: string;
  body: string;
  design: DocumentDesign;
  savedAt: string;
};

/** Avsändaren överst i brevet. */
export type LetterSender = Pick<
  CvContent,
  "name" | "headline" | "email" | "phone" | "location" | "links"
>;

/** Användarens sparade brev, det senast sparade först. */
export async function getSavedLetters(userId: string): Promise<SavedLetter[]> {
  const letters = await prisma.coverLetter.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      jobId: true,
      title: true,
      body: true,
      template: true,
      accentColor: true,
      updatedAt: true,
    },
  });

  return letters.map(({ template, accentColor, updatedAt, ...letter }) => {
    // Går designen inte att läsa är texten ändå hel, så brevet visas.
    const design = documentDesignSchema.safeParse({ template, accentColor });
    return {
      ...letter,
      design: design.success ? design.data : DEFAULT_DOCUMENT_DESIGN,
      savedAt: updatedAt.toISOString(),
    };
  });
}

/**
 * Avsändare och utseende för brev. Hämtas från det sparade CV:t, så att de
 * hör ihop. Utan CV används namnet och e-posten från kontot.
 */
export function letterDefaults(
  user: { name: string; email: string },
  cv: SavedCv,
): { sender: LetterSender; defaultDesign: DocumentDesign } {
  if (cv.status !== "ok") {
    return {
      sender: {
        name: user.name,
        headline: "",
        email: user.email,
        phone: "",
        location: "",
        links: [],
      },
      defaultDesign: DEFAULT_DOCUMENT_DESIGN,
    };
  }
  const { name, headline, email, phone, location, links } = cv.content;
  return {
    sender: { name, headline, email, phone, location, links },
    defaultDesign: cv.design,
  };
}

export type SavedLetterVersion = { id: string; savedAt: string };

export type SaveLetterOutcome =
  | ({ status: "saved" } & SavedLetterVersion)
  /** Brevet som skulle skrivas över har ändrats eller tagits bort. */
  | { status: "conflict" }
  /** Alla platser är upptagna, så användaren måste välja ett att ersätta. */
  | { status: "full"; letters: SavedLetter[] };

export async function saveCoverLetter(
  userId: string,
  { title, body, design, jobId, target }: SaveCoverLetterData,
): Promise<SaveLetterOutcome> {
  const content = {
    title,
    body,
    template: design.template,
    accentColor: design.accentColor,
    jobId: await ownJobId(userId, jobId),
  };
  const updatedAt = new Date();

  if (target) {
    // Bara den version som användaren såg skrivs över. Annars skulle en gammal
    // flik kunna radera ett brev som sparats i en annan.
    const { count } = await prisma.coverLetter.updateMany({
      where: {
        id: target.id,
        userId,
        updatedAt: new Date(target.savedAt),
      },
      data: { ...content, updatedAt },
    });
    if (count > 0) {
      return {
        status: "saved",
        id: target.id,
        savedAt: updatedAt.toISOString(),
      };
    }
  }

  // Bröts nätet innan svaret kom fram kan samma brev redan vara sparat. Då är
  // det klart, i stället för en krock eller en kopia som tar en plats.
  const same = await prisma.coverLetter.findFirst({
    where: { userId, ...content },
    select: { id: true, updatedAt: true },
  });
  if (same) {
    return {
      status: "saved",
      id: same.id,
      savedAt: same.updatedAt.toISOString(),
    };
  }
  if (target) return { status: "conflict" };

  const taken = await prisma.coverLetter.findMany({
    where: { userId },
    select: { slot: true },
  });
  for (let slot = 1; slot <= MAX_COVER_LETTERS; slot++) {
    if (taken.some((letter) => letter.slot === slot)) continue;
    // Hann en annan flik ta platsen skapas ingen rad, och nästa plats provas.
    const [created] = await prisma.coverLetter.createManyAndReturn({
      data: { userId, slot, ...content, updatedAt },
      skipDuplicates: true,
      select: { id: true },
    });
    if (created) {
      return {
        status: "saved",
        id: created.id,
        savedAt: updatedAt.toISOString(),
      };
    }
  }
  return { status: "full", letters: await getSavedLetters(userId) };
}

/**
 * Annonsens id om den hör till någon av användarens sökprofiler, annars null.
 * Ett sparat brev behåller sin annons även när den inte matchar längre.
 */
async function ownJobId(userId: string, jobId: string | null) {
  if (!jobId) return null;
  const match = await prisma.jobMatch.findFirst({
    where: { jobId, searchProfile: { userId } },
    select: { jobId: true },
  });
  if (match) return match.jobId;
  const letter = await prisma.coverLetter.findFirst({
    where: { userId, jobId },
    select: { jobId: true },
  });
  return letter?.jobId ?? null;
}

/**
 * Tar bort brevet om det är samma version som användaren såg. Annars skulle en
 * gammal flik kunna ta bort ett annat brev, som sparats på samma plats.
 */
export async function deleteCoverLetter(
  userId: string,
  { id, savedAt }: SavedLetterVersion,
): Promise<"deleted" | "conflict"> {
  const { count } = await prisma.coverLetter.deleteMany({
    where: { id, userId, updatedAt: new Date(savedAt) },
  });
  if (count > 0) return "deleted";
  // Redan borttaget, till exempel i en annan flik: då är det klart.
  const changed = await prisma.coverLetter.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  return changed ? "conflict" : "deleted";
}

/** Breven till användarens dataexport, med jobbet i klartext i stället för id. */
export function getLettersForExport(userId: string) {
  return prisma.coverLetter.findMany({
    where: { userId },
    orderBy: { slot: "asc" },
    select: {
      title: true,
      body: true,
      template: true,
      accentColor: true,
      updatedAt: true,
      job: { select: { title: true, company: true, url: true } },
    },
  });
}
