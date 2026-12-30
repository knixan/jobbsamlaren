import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";

import { FormCardSkeleton } from "@/components/app/form-card-skeleton";
import { PageHeading } from "@/components/app/page-heading";
import { CvEditor } from "@/components/documents/cv-editor";
import { LettersSection } from "@/components/documents/letters-section";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { getSavedLetters, letterDefaults } from "@/data/cover-letters";
import { getSavedCv } from "@/data/cv";
import { getCvPhotoUrl } from "@/data/cv-photo";
import { aiRequirements } from "@/lib/ai-requirements";
import { DEFAULT_DOCUMENT_DESIGN } from "@/lib/document-design";
import { hasLetterFacts } from "@/lib/letter-facts";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";
import { CONTACT_EMAIL } from "@/lib/site";
import { emptyCvContent } from "@/lib/validation/cv-document";

export const metadata: Metadata = {
  title: "CV och brev",
};

export default function DocumentsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Verktyg"
        title="CV och brev"
        description="Fyll i dina uppgifter en gång eller ladda upp ett gammalt CV, välj mall och färg och spara ditt CV och dina personliga brev som PDF."
        size="compact"
      />
      <Suspense
        fallback={
          <FormCardSkeleton label="Laddar ditt CV och dina brev…" fields={5} />
        }
      >
        <DocumentsLoader />
      </Suspense>
    </div>
  );
}

async function DocumentsLoader() {
  const user = await requireCurrentUser();
  // Sessionen är cachad, så Next vet inte att läsningen nedan sker per request.
  await io();
  const [cv, letters, photoUrl, geminiKey, userProfile] = await Promise.all([
    getSavedCv(user.id),
    getSavedLetters(user.id),
    getCvPhotoUrl(user.id),
    prisma.geminiCredential.findUnique({
      where: { userId: user.id },
      select: { id: true },
    }),
    prisma.userProfile.findUnique({
      where: { userId: user.id },
      select: { experience: true, projects: true, education: true },
    }),
  ]);
  const readiness = {
    hasGeminiKey: geminiKey !== null,
    hasLetterFacts: hasLetterFacts(cv, userProfile),
  };

  return (
    <div className="flex flex-col gap-8">
      <LettersSection
        letters={letters}
        readiness={readiness}
        {...letterDefaults(user, cv)}
      />
      {cv.status === "invalid" ? (
        <Alert variant="destructive">
          <AlertTitle>Ditt sparade CV går inte att visa</AlertTitle>
          <AlertDescription>
            Det finns kvar, men något i det är trasigt. Skriv till{" "}
            {CONTACT_EMAIL} så hjälper vi dig.
          </AlertDescription>
        </Alert>
      ) : (
        <CvEditor
          initialSavedAt={cv.status === "ok" ? cv.savedAt : null}
          initialPhotoUrl={photoUrl}
          importRequirement={aiRequirements(readiness).importCv}
          initial={
            cv.status === "ok"
              ? { content: cv.content, design: cv.design }
              : {
                  content: emptyCvContent(user),
                  design: DEFAULT_DOCUMENT_DESIGN,
                }
          }
        />
      )}
    </div>
  );
}
