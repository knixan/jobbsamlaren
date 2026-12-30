"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import {
  CoverLetterDialog,
  openSavedLetter,
  type OpenedLetter,
} from "@/components/documents/cover-letter-dialog";
import { generateLetter } from "@/components/documents/generate-letter";
import { useSavedLetters } from "@/components/documents/use-saved-letters";
import type { LetterSender, SavedLetter } from "@/data/cover-letters";
import type { DocumentDesign } from "@/lib/document-design";
import { LETTER_TITLE_MAX } from "@/lib/validation/cover-letter";

type LetterJob = {
  jobId: string;
  searchProfileId: string;
  title: string;
  company: string;
  /** Sant när användaren har det som AI-brev kräver. */
  canGenerate: boolean;
};

type JobLetters = {
  hasLetter: (jobId: string) => boolean;
  openLetter: (job: LetterJob) => void;
};

const JobLettersContext = createContext<JobLetters | null>(null);

export function useJobLetters() {
  const context = useContext(JobLettersContext);
  if (!context) throw new Error("JobLettersProvider saknas.");
  return context;
}

/**
 * En popup för hela listan i stället för en per jobbkort. Då ligger brevet kvar
 * även om jobbkortet försvinner när listan laddas om.
 */
export function JobLettersProvider({
  letters: serverLetters,
  sender,
  defaultDesign,
  children,
}: {
  letters: SavedLetter[];
  sender: LetterSender;
  defaultDesign: DocumentDesign;
  children: ReactNode;
}) {
  const { letters, remember } = useSavedLetters(serverLetters);
  const [opened, setOpened] = useState<OpenedLetter | null>(null);

  function openLetter(job: LetterJob) {
    const generate = job.canGenerate
      ? () => generateLetter(job.jobId, job.searchProfileId)
      : null;
    // Breven är sorterade med det senast sparade först.
    const saved = letters.find(({ jobId }) => jobId === job.jobId);
    setOpened(
      saved
        ? { ...openSavedLetter(saved), generate }
        : {
            draft: {
              title: `${job.title}, ${job.company}`.slice(0, LETTER_TITLE_MAX),
              body: "",
              design: defaultDesign,
            },
            jobId: job.jobId,
            saved: null,
            generation: generate?.() ?? null,
            generate,
          },
    );
  }

  return (
    <JobLettersContext
      value={{
        hasLetter: (id) => letters.some(({ jobId }) => jobId === id),
        openLetter,
      }}
    >
      {children}
      {opened ? (
        <CoverLetterDialog
          letter={opened}
          sender={sender}
          onSaved={remember}
          onClose={() => setOpened(null)}
        />
      ) : null}
    </JobLettersContext>
  );
}
