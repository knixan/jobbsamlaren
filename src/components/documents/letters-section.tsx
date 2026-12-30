"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { PenLineIcon, SparklesIcon, Trash2Icon } from "lucide-react";

import { deleteCoverLetterAction } from "@/app/(app)/documents/actions";
import {
  CoverLetterDialog,
  openSavedLetter,
  type OpenedLetter,
} from "@/components/documents/cover-letter-dialog";
import { useSavedLetters } from "@/components/documents/use-saved-letters";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import type { LetterSender, SavedLetter } from "@/data/cover-letters";
import type { AiReadiness } from "@/lib/ai-requirements";
import type { DocumentDesign } from "@/lib/document-design";
import { formatDateTime } from "@/lib/utils";
import { MAX_COVER_LETTERS } from "@/lib/validation/cover-letter";

/** Sparade personliga brev på sidan CV och brev. */
export function LettersSection({
  letters: serverLetters,
  sender,
  defaultDesign,
  readiness,
}: {
  letters: SavedLetter[];
  sender: LetterSender;
  defaultDesign: DocumentDesign;
  readiness: AiReadiness;
}) {
  const { letters, remember } = useSavedLetters(serverLetters);
  const [opened, setOpened] = useState<OpenedLetter | null>(null);
  const [deleting, setDeleting] = useState<SavedLetter | null>(null);

  function writeOwn() {
    setOpened({
      draft: { title: "", body: "", design: defaultDesign },
      jobId: null,
      saved: null,
      generation: null,
      generate: null,
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Personliga brev</h2>
        </CardTitle>
        <CardDescription>
          Skriv ett eget brev här, eller välj Personligt brev i menyn på ett
          jobb så skriver AI ett utkast utifrån annonsen, ditt sparade CV och Om
          mig. Du kan spara högst {MAX_COVER_LETTERS} brev.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <AiHint {...readiness} />
        {letters.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {letters.map((letter) => (
              <li
                key={letter.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium wrap-anywhere">
                    {letter.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Sparat {formatDateTime(new Date(letter.savedAt))}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-label={`Öppna ${letter.title}`}
                    onClick={() => setOpened(openSavedLetter(letter))}
                  >
                    Öppna
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    aria-label={`Ta bort ${letter.title}`}
                    onClick={() => setDeleting(letter)}
                  >
                    <Trash2Icon aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={writeOwn}
        >
          <PenLineIcon data-icon="inline-start" aria-hidden="true" />
          Skriv eget brev
        </Button>
      </CardContent>
      {opened ? (
        <CoverLetterDialog
          letter={opened}
          sender={sender}
          onSaved={remember}
          onClose={() => setOpened(null)}
        />
      ) : null}
      {deleting ? (
        <DeleteLetterDialog
          letter={deleting}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </Card>
  );
}

const hintLinkClassName =
  "font-medium text-primary underline-offset-4 hover:underline";

/** Det som är kvar att göra innan AI kan skriva brev. */
function AiHint({ hasGeminiKey, hasLetterFacts }: AiReadiness) {
  if (hasGeminiKey && hasLetterFacts) return null;
  return (
    <Alert>
      <SparklesIcon aria-hidden="true" />
      <AlertTitle>Vill du att AI skriver brevet?</AlertTitle>
      <AlertDescription>
        <ul className="list-disc pl-4">
          {hasGeminiKey ? null : (
            <li>
              Lägg till din egen Gemini-nyckel, den är gratis hos Google, under{" "}
              <Link href="/settings" className={hintLinkClassName}>
                Inställningar
              </Link>
              .
            </li>
          )}
          {hasLetterFacts ? null : (
            <li>
              Fyll i och spara ditt CV här nedanför, med minst ett jobb, en
              utbildning eller ett projekt. Du kan också skriva om dem under{" "}
              <Link href="/profile" className={hintLinkClassName}>
                Om mig
              </Link>
              .
            </li>
          )}
        </ul>
      </AlertDescription>
    </Alert>
  );
}

function DeleteLetterDialog({
  letter,
  onClose,
}: {
  letter: SavedLetter;
  onClose: () => void;
}) {
  const [pending, startDeleting] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function remove() {
    startDeleting(async () => {
      const { id, savedAt } = letter;
      const result = await deleteCoverLetterAction({ id, savedAt }).catch(
        () => ({
          status: "error" as const,
          message:
            "Kunde inte nå servern. Kontrollera din internetanslutning och försök igen.",
        }),
      );
      if (result.status === "error") setError(result.message);
      else onClose();
    });
  }

  return (
    <Dialog open onOpenChange={(open) => (open || pending ? null : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ta bort brevet?</DialogTitle>
          <DialogDescription>
            ”{letter.title}” tas bort och går inte att få tillbaka.
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose
            render={
              <Button type="button" variant="outline" disabled={pending} />
            }
          >
            Avbryt
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={remove}
          >
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Ta bort
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
