"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { DownloadIcon, SaveIcon } from "lucide-react";

import { ColorPicker } from "@/components/documents/color-picker";
import { CvDocument } from "@/components/documents/cv-document";
import { CvForm, sectionsWithErrors } from "@/components/documents/cv-form";
import { CvImportDialog } from "@/components/documents/cv-import-dialog";
import { DocumentPreview } from "@/components/documents/document-preview";
import { PhotoField } from "@/components/documents/photo-field";
import {
  PrintDocument,
  printDocument,
} from "@/components/documents/print-document";
import { saveCv } from "@/components/documents/save-cv";
import { TemplateCards } from "@/components/documents/template-cards";
import { useUnsavedChanges } from "@/components/documents/use-unsaved-changes";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import type { AiRequirement } from "@/lib/ai-requirements";
import type { DocumentDesign } from "@/lib/document-design";
import { cn } from "@/lib/utils";
import {
  cvContentErrors,
  cvContentSchema,
  type CvContent,
} from "@/lib/validation/cv-document";

type Cv = { content: CvContent; design: DocumentDesign };

type EditorMessage = {
  status: "saved" | "imported" | "error";
  message: string;
};

type CvEditorProps = {
  initial: Cv;
  /** När CV:t sparades senast, eller null när det inte finns något. */
  initialSavedAt: string | null;
  initialPhotoUrl: string | null;
  /** Det som saknas för att läsa in ett gammalt CV med AI, eller null. */
  importRequirement: AiRequirement | null;
};

export function CvEditor({
  initial,
  initialSavedAt,
  initialPhotoUrl,
  importRequirement,
}: CvEditorProps) {
  const [cv, setCv] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [savedAt, setSavedAt] = useState(initialSavedAt);
  const exists = savedAt !== null;
  const [photoUrl, setPhotoUrl] = useState(initialPhotoUrl);
  // Ny nyckel per inläsning, så att formuläret börjar om med det nya innehållet.
  const [importCount, setImportCount] = useState(0);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [openSections, setOpenSections] = useState(["contact"]);
  // Felen visas först när användaren försökt spara, och sedan medan hen rättar.
  const [showErrors, setShowErrors] = useState(false);
  const [result, setResult] = useState<EditorMessage | null>(null);
  const [pending, startSaving] = useTransition();
  const formRef = useRef<HTMLDivElement>(null);
  // Sparningar som servern aldrig svarade på, se saveCv.
  const unanswered = useRef<string[]>([]);

  const errors = useMemo(
    () => (showErrors ? cvContentErrors(cv.content) : {}),
    [cv.content, showErrors],
  );
  const unsaved = useMemo(
    () => JSON.stringify(cv) !== JSON.stringify(saved),
    [cv, saved],
  );
  useUnsavedChanges(unsaved);
  // Namn och e-post är ifyllda från början, så jämför med det sidan öppnade med.
  const contentChanged = useMemo(
    () => JSON.stringify(cv.content) !== JSON.stringify(initial.content),
    [cv.content, initial.content],
  );

  function change(next: Cv) {
    setCv(next);
    setResult(null);
  }

  function save() {
    const found = cvContentErrors(cv.content);
    if (Object.keys(found).length > 0) {
      setShowErrors(true);
      setView("edit");
      setOpenSections((open) => [
        ...new Set([...open, ...sectionsWithErrors(found)]),
      ]);
      setResult({
        status: "error",
        message: "Rätta de markerade fälten och spara igen.",
      });
      // Avsnittet måste hinna öppnas innan fältet kan få fokus.
      setTimeout(() => {
        formRef.current
          ?.querySelector<HTMLElement>("[aria-invalid=true]")
          ?.focus();
      }, 50);
      return;
    }

    const sent = cv;
    // Samma omvandling som servern gör, till exempel https:// före länkar.
    const normalized = { ...cv, content: cvContentSchema.parse(cv.content) };
    startSaving(async () => {
      const response = await saveCv(
        { ...normalized, savedAt },
        unanswered.current,
      );
      if (response.status !== "success") {
        setResult({ status: "error", message: response.message });
        return;
      }
      setResult({ status: "saved", message: response.message });
      setShowErrors(false);
      setSaved(normalized);
      setSavedAt(response.savedAt);
      // Skrev användaren något medan det sparades ligger det kvar som osparat.
      setCv((current) => (current === sent ? normalized : current));
    });
  }

  // Skrev användaren något medan det sparades stämmer inte "sparat" längre.
  const message = result?.status === "saved" && unsaved ? null : result;

  const paper = (
    <CvDocument content={cv.content} design={cv.design} photoUrl={photoUrl} />
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-2.5 shadow-sm">
        <div
          role="group"
          aria-label="Visa"
          className="flex gap-1 rounded-full bg-muted p-1 lg:hidden"
        >
          <ViewButton active={view === "edit"} onClick={() => setView("edit")}>
            Redigera
          </ViewButton>
          <ViewButton
            active={view === "preview"}
            onClick={() => setView("preview")}
          >
            Förhandsvisa
          </ViewButton>
        </div>
        <p
          role="status"
          className={cn(
            "order-last w-full px-1.5 text-sm text-muted-foreground sm:order-none sm:w-auto sm:flex-1",
            message?.status === "error" && "text-destructive",
            // På mobil tar raden plats, så den visas bara när den behövs.
            !message && !unsaved && "max-sm:sr-only",
          )}
        >
          {message?.message ??
            (unsaved
              ? "Ändringarna är inte sparade."
              : exists
                ? "Allt är sparat."
                : "CV:t är inte sparat än.")}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => printDocument(`CV ${cv.content.name}`.trim())}
        >
          <DownloadIcon data-icon="inline-start" aria-hidden="true" />
          Spara som PDF
        </Button>
        {/* Alltid aktiv: en halvskriven kompetens räknas in först när klicket
            tar fokus från fältet, och då hade en avstängd knapp inte reagerat. */}
        <Button type="button" disabled={pending} onClick={save}>
          {pending ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <SaveIcon data-icon="inline-start" aria-hidden="true" />
          )}
          Spara
        </Button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div
          ref={formRef}
          className={cn(
            "flex min-w-0 flex-col gap-6",
            view === "preview" && "hidden lg:flex",
          )}
        >
          <Card>
            <CardHeader>
              <CardTitle>Utseende</CardTitle>
              <CardDescription>
                Byt mall och färg när du vill. Texten ligger kvar.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <TemplateCards
                name="cv-template"
                value={cv.design.template}
                accentColor={cv.design.accentColor}
                onChange={(template) =>
                  change({ ...cv, design: { ...cv.design, template } })
                }
              />
              <ColorPicker
                value={cv.design.accentColor}
                onChange={(accentColor) =>
                  change({ ...cv, design: { ...cv.design, accentColor } })
                }
              />
              <PhotoField photoUrl={photoUrl} onChange={setPhotoUrl} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Innehåll</CardTitle>
              <CardDescription>
                Fyll i det som passar. Tomma avsnitt syns inte i CV:t.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <CvImportDialog
                requirement={importRequirement}
                replacesContent={exists || contentChanged}
                onImported={({ content, message }) => {
                  setCv((current) => ({ ...current, content }));
                  setImportCount((count) => count + 1);
                  setShowErrors(false);
                  setResult({ status: "imported", message });
                }}
              />
              <CvForm
                key={importCount}
                content={cv.content}
                onChange={(changes) =>
                  change({ ...cv, content: { ...cv.content, ...changes } })
                }
                errors={errors}
                openSections={openSections}
                onOpenSectionsChange={setOpenSections}
              />
            </CardContent>
          </Card>
        </div>

        <section
          aria-label="Förhandsvisning"
          className={cn(
            "min-w-0 lg:sticky lg:top-20",
            view === "edit" && "hidden lg:block",
          )}
        >
          <DocumentPreview className="max-h-[calc(100vh-8rem)] overflow-y-auto rounded-lg shadow-md ring-1 ring-border">
            {paper}
          </DocumentPreview>
          <p className="mt-2 text-xs text-muted-foreground">
            Ett långt CV delas upp på flera A4-sidor i PDF:en. Välj ”Spara som
            PDF” som skrivare i rutan som öppnas.
          </p>
        </section>
      </div>

      <PrintDocument>{paper}</PrintDocument>
    </div>
  );
}

function ViewButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-9 rounded-full px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active && "bg-card shadow-sm",
      )}
    >
      {children}
    </button>
  );
}
