"use client";

import { useEffect, useId, useState } from "react";
import { CopyIcon, DownloadIcon, SaveIcon, SparklesIcon } from "lucide-react";

import {
  saveCoverLetterAction,
  type SaveCoverLetterResult,
} from "@/app/(app)/documents/actions";
import { ColorPicker } from "@/components/documents/color-picker";
import { CoverLetterDocument } from "@/components/documents/cover-letter-document";
import { DocumentPreview } from "@/components/documents/document-preview";
import type { GeneratedLetter } from "@/components/documents/generate-letter";
import {
  PrintDocument,
  printDocument,
} from "@/components/documents/print-document";
import { ReplaceLetterDialog } from "@/components/documents/replace-letter-dialog";
import { TemplateCards } from "@/components/documents/template-cards";
import { useUnsavedChanges } from "@/components/documents/use-unsaved-changes";
import {
  ViewToggle,
  type EditorView,
} from "@/components/documents/view-toggle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type {
  LetterSender,
  SavedLetter,
  SavedLetterVersion,
} from "@/data/cover-letters";
import type { DocumentDesign } from "@/lib/document-design";
import { cn } from "@/lib/utils";
import {
  LETTER_BODY_MAX,
  LETTER_TITLE_MAX,
  saveCoverLetterSchema,
} from "@/lib/validation/cover-letter";

type LetterDraft = { title: string; body: string; design: DocumentDesign };

/** Det som popupen öppnas med. */
export type OpenedLetter = {
  draft: LetterDraft;
  jobId: string | null;
  /** Det sparade brevet, eller null när brevet är nytt. */
  saved: SavedLetterVersion | null;
  /** Brevet som AI håller på att skriva, eller null. */
  generation: Promise<GeneratedLetter> | null;
  /** Skriver ett nytt brev med AI, eller null när det inte går. */
  generate: (() => Promise<GeneratedLetter>) | null;
};

type LetterMessage = { status: "info" | "saved" | "error"; text: string };

const NO_ANSWER: SaveCoverLetterResult = {
  status: "error",
  message:
    "Brevet kunde inte sparas. Kontrollera att du har internet och är inloggad (logga in i en ny flik) och försök igen.",
};

export function openSavedLetter(letter: SavedLetter): OpenedLetter {
  const { id, savedAt, jobId, title, body, design } = letter;
  return {
    draft: { title, body, design },
    jobId,
    saved: { id, savedAt },
    generation: null,
    generate: null,
  };
}

/** Popupen där brevet redigeras, får sitt utseende och sparas. */
export function CoverLetterDialog({
  letter,
  sender,
  onSaved,
  onClose,
}: {
  letter: OpenedLetter;
  sender: LetterSender;
  onSaved: (letter: SavedLetter) => void;
  onClose: () => void;
}) {
  // Next behåller sidan man backar från, med sin popup. Fasta id:n skulle då
  // finnas dubbelt.
  const id = useId();
  const [draft, setDraft] = useState(letter.draft);
  const [savedDraft, setSavedDraft] = useState(letter.draft);
  const [saved, setSaved] = useState(letter.saved);
  const [generation, setGeneration] = useState(letter.generation);
  const [message, setMessage] = useState<LetterMessage | null>(null);
  const [invalidField, setInvalidField] = useState<PropertyKey | null>(null);
  // Breven att välja bland när alla platser är upptagna.
  const [replaceable, setReplaceable] = useState<SavedLetter[] | null>(null);
  const [view, setView] = useState<EditorView>("edit");
  // Inte useTransition: den väntar även på att sidan bakom laddas om, och då
  // går popupen inte att stänga fast brevet är sparat.
  const [pending, setPending] = useState(false);

  const generating = generation !== null;
  const hasBody = draft.body.trim() !== "";
  const unsaved = JSON.stringify(draft) !== JSON.stringify(savedDraft);
  useUnsavedChanges(unsaved);

  useEffect(() => {
    if (!generation) return;
    let ignore = false;
    void generation.then((result) => {
      // Stängd popup: kasta svaret.
      if (ignore) return;
      setGeneration(null);
      if (result.ok) {
        setDraft((current) => ({ ...current, body: result.body }));
        setMessage({
          status: "info",
          text: "Läs igenom brevet innan du sparar. AI kan ha fel.",
        });
      } else {
        setMessage({ status: "error", text: result.message });
      }
    });
    return () => {
      ignore = true;
    };
  }, [generation]);

  function change(changes: Partial<LetterDraft>) {
    setDraft((current) => ({ ...current, ...changes }));
    setMessage(null);
    setInvalidField(null);
  }

  function close() {
    // Stängs rutan medan det sparas vet användaren inte hur det gick.
    if (pending) return;
    if (
      unsaved &&
      !window.confirm(
        "Brevet har ändringar som inte är sparade. Vill du stänga det ändå?",
      )
    ) {
      return;
    }
    onClose();
  }

  function regenerate() {
    if (!letter.generate) return;
    if (
      hasBody &&
      !window.confirm("Texten ersätts av ett nytt brev. Vill du fortsätta?")
    ) {
      return;
    }
    setMessage(null);
    setInvalidField(null);
    setGeneration(letter.generate());
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft.body);
      setMessage({ status: "info", text: "Texten är kopierad." });
    } catch {
      setMessage({
        status: "error",
        text: "Texten kunde inte kopieras. Markera den och kopiera själv.",
      });
    }
  }

  /** target är det sparade brevet som skrivs över, eller null för ett nytt. */
  async function save(target: SavedLetterVersion | null) {
    const input = { ...draft, jobId: letter.jobId, target };
    const parsed = saveCoverLetterSchema.safeParse(input);
    if (!parsed.success) {
      const [issue] = parsed.error.issues;
      setView("edit");
      setInvalidField(issue.path[0] ?? null);
      setMessage({ status: "error", text: issue.message });
      return;
    }

    const sent = draft;
    const { title, body, design } = parsed.data;
    setPending(true);
    const result = await saveCoverLetterAction(input).catch(() => NO_ANSWER);
    setPending(false);
    if (result.status === "full") {
      setReplaceable(result.letters);
      return;
    }
    setReplaceable(null);
    if (result.status !== "success") {
      // Efter en krock sparas brevet som ett nytt, så att inget går förlorat.
      if (result.status === "conflict") setSaved(null);
      setMessage({ status: "error", text: result.message });
      return;
    }
    const normalized = { title, body, design };
    const version = { id: result.id, savedAt: result.savedAt };
    setSaved(version);
    onSaved({ ...normalized, ...version, jobId: letter.jobId });
    setSavedDraft(normalized);
    // Skrev användaren något medan det sparades ligger det kvar som osparat.
    setDraft((current) => (current === sent ? normalized : current));
    setMessage({ status: "saved", text: result.message });
  }

  // Skrev användaren något medan det sparades stämmer inte "sparat" längre.
  const shownMessage = message?.status === "saved" && unsaved ? null : message;

  const paper = (
    <CoverLetterDocument
      sender={sender}
      body={draft.body}
      design={draft.design}
    />
  );

  return (
    <Dialog open onOpenChange={(open) => (open ? null : close())}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-[min(64rem,calc(100%-2rem))]">
        <DialogHeader className="pr-8">
          <DialogTitle>Personligt brev</DialogTitle>
          <DialogDescription>
            Ändra texten, välj mall och färg och spara som PDF.
          </DialogDescription>
        </DialogHeader>

        <ViewToggle view={view} onChange={setView} />

        <div className="-mx-4 grid min-h-0 flex-1 gap-6 overflow-y-auto px-4 py-1 lg:grid-cols-2">
          <div
            className={cn(
              "flex min-w-0 flex-col gap-5",
              view === "preview" && "hidden lg:flex",
            )}
          >
            <Field>
              <FieldLabel htmlFor={`${id}-title`}>Namn på brevet</FieldLabel>
              <Input
                id={`${id}-title`}
                value={draft.title}
                maxLength={LETTER_TITLE_MAX}
                placeholder="Till exempel Projektledare, Exempelbolaget"
                aria-invalid={invalidField === "title" || undefined}
                onChange={(event) => change({ title: event.target.value })}
              />
              <FieldDescription>
                Syns i listan över dina brev och i PDF:ens filnamn, inte i
                själva brevet.
              </FieldDescription>
            </Field>
            <Field>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FieldLabel htmlFor={`${id}-body`}>Text</FieldLabel>
                {letter.generate ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-auto"
                    disabled={generating || pending}
                    onClick={regenerate}
                  >
                    {generating ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <SparklesIcon
                        data-icon="inline-start"
                        aria-hidden="true"
                      />
                    )}
                    {hasBody ? "Skapa nytt med AI" : "Skapa med AI"}
                  </Button>
                ) : null}
              </div>
              <Textarea
                id={`${id}-body`}
                value={draft.body}
                maxLength={LETTER_BODY_MAX}
                disabled={generating}
                placeholder={
                  generating ? "AI skriver brevet…" : "Skriv ditt brev här."
                }
                aria-invalid={invalidField === "body" || undefined}
                className="min-h-72 leading-6"
                onChange={(event) => change({ body: event.target.value })}
              />
              <FieldDescription>
                Namn och kontaktuppgifter kommer från ditt sparade CV. Har du
                inget CV används namn och e-post från kontot.
              </FieldDescription>
            </Field>
            <TemplateCards
              name={`${id}-template`}
              example="letter"
              value={draft.design.template}
              accentColor={draft.design.accentColor}
              onChange={(template) =>
                change({ design: { ...draft.design, template } })
              }
            />
            <ColorPicker
              value={draft.design.accentColor}
              onChange={(accentColor) =>
                change({ design: { ...draft.design, accentColor } })
              }
            />
          </div>
          <section
            aria-label="Förhandsvisning"
            className={cn(
              "min-w-0 lg:sticky lg:top-0 lg:self-start",
              view === "edit" && "hidden lg:block",
            )}
          >
            <DocumentPreview className="rounded-lg shadow-md ring-1 ring-border lg:max-h-[calc(100dvh-15rem)] lg:overflow-y-auto">
              {paper}
            </DocumentPreview>
          </section>
        </div>

        <DialogFooter className="flex-row flex-wrap items-center">
          <p
            role="status"
            className={cn(
              "w-full text-sm text-muted-foreground lg:w-auto lg:flex-1",
              shownMessage?.status === "error" && "text-destructive",
            )}
          >
            {generating
              ? "AI skriver brevet. Det tar oftast några sekunder."
              : (shownMessage?.text ??
                (unsaved
                  ? "Ändringarna är inte sparade."
                  : saved
                    ? "Allt är sparat."
                    : "Brevet är inte sparat än."))}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={generating || !hasBody}
            onClick={copy}
          >
            <CopyIcon data-icon="inline-start" aria-hidden="true" />
            Kopiera
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={generating || !hasBody}
            onClick={() =>
              printDocument(`Personligt brev ${draft.title}`.trim())
            }
          >
            <DownloadIcon data-icon="inline-start" aria-hidden="true" />
            Spara som PDF
          </Button>
          <Button
            type="button"
            className="max-sm:w-full"
            disabled={generating || pending}
            onClick={() => save(saved)}
          >
            {pending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <SaveIcon data-icon="inline-start" aria-hidden="true" />
            )}
            Spara
          </Button>
        </DialogFooter>

        {replaceable ? (
          <ReplaceLetterDialog
            letters={replaceable}
            pending={pending}
            onReplace={save}
            onClose={() => setReplaceable(null)}
          />
        ) : null}
        <PrintDocument onTop>{paper}</PrintDocument>
      </DialogContent>
    </Dialog>
  );
}
