import {
  FileTextIcon,
  PaletteIcon,
  PenLineIcon,
  type LucideIcon,
} from "lucide-react";

import { CoverLetterDocument } from "@/components/documents/cover-letter-document";
import { CvDocument } from "@/components/documents/cv-document";
import { DocumentPreview } from "@/components/documents/document-preview";
import {
  EXAMPLE_CV,
  EXAMPLE_LETTER,
} from "@/components/documents/example-documents";
import {
  DEFAULT_DOCUMENT_DESIGN,
  DOCUMENT_TEMPLATES,
} from "@/lib/document-design";
import { cn } from "@/lib/utils";
import { MAX_COVER_LETTERS } from "@/lib/validation/cover-letter";

const features: { title: string; description: string; icon: LucideIcon }[] = [
  {
    title: "Ditt CV",
    description:
      "Fyll i dina uppgifter en gång, eller ladda upp ett gammalt CV så fyller AI i dem åt dig. Vill du ha en profilbild lägger du till den.",
    icon: FileTextIcon,
  },
  {
    title: "Personliga brev",
    description: `Låt AI skriva ett utkast utifrån ditt CV och annonsen, eller skriv helt själv. Du ändrar texten som du vill och kan spara upp till ${MAX_COVER_LETTERS} brev.`,
    icon: PenLineIcon,
  },
  {
    title: "Mallar och färger",
    description: `Välj bland ${DOCUMENT_TEMPLATES.length} mallar och vilken färg du vill. Du ser direkt hur det blir och sparar som PDF.`,
    icon: PaletteIcon,
  },
];

/** Startsidans sektion om CV och personligt brev, med exempel i en riktig mall. */
export function DocumentsShowcase() {
  return (
    <section
      id="cv-och-brev"
      data-thread="documents"
      aria-labelledby="documents-title"
      className="grid min-w-0 scroll-mt-6 grid-cols-[minmax(0,1fr)] items-center gap-10 md:grid-cols-2 lg:gap-16"
    >
      <div
        data-thread="documents-art"
        role="img"
        aria-label="Exempel på ett personligt brev och ett CV i samma mall och färg."
        className="relative mx-auto aspect-[10/11] w-full max-w-[34rem]"
      >
        <Paper className="top-[2%] left-[3%] -rotate-6">
          <CoverLetterDocument
            sender={EXAMPLE_CV}
            body={EXAMPLE_LETTER}
            design={DEFAULT_DOCUMENT_DESIGN}
          />
        </Paper>
        <Paper className="right-[3%] bottom-[2%] rotate-3">
          <CvDocument content={EXAMPLE_CV} design={DEFAULT_DOCUMENT_DESIGN} />
        </Paper>
      </div>

      <div data-thread="documents-text" className="flex min-w-0 flex-col gap-5">
        <h2 id="documents-title" className="landing-heading">
          <span className="landing-title-line">CV och brev</span>{" "}
          <span className="landing-title-line landing-title-accent">
            i samma stil
          </span>
        </h2>
        <p className="max-w-[42rem] leading-[1.65] text-foreground/85">
          När du har hittat rätt jobb ska det vara lätt att söka det. Skapa ditt
          CV och dina personliga brev direkt i Jobbsamlaren.
        </p>
        <ul role="list" className="flex flex-col gap-5">
          {features.map(({ title, description, icon: Icon }) => (
            <li key={title} className="flex items-start gap-4">
              <span className="landing-feature-icon grid size-11 shrink-0 place-items-center">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <h3 className="text-lg leading-snug font-semibold">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-sm leading-6 text-muted-foreground">
          AI-hjälpen kräver en egen Gemini-nyckel. Allt annat fungerar utan.
        </p>
      </div>
    </section>
  );
}

/** Ett A4-papper som bara är till för att titta på. */
function Paper({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      inert
      className={cn(
        "absolute aspect-[210/297] w-[64%] overflow-hidden rounded-md bg-white shadow-[0_24px_40px_-12px_rgb(0_14_38/70%)]",
        className,
      )}
    >
      <DocumentPreview>{children}</DocumentPreview>
    </div>
  );
}
