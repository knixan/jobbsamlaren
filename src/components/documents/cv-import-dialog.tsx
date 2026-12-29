"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { FileUpIcon, SparklesIcon } from "lucide-react";

import {
  importCvAction,
  type ImportCvResult,
} from "@/app/(app)/documents/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { AiRequirement } from "@/lib/ai-requirements";
import {
  CV_TOO_LARGE_MESSAGE,
  MAX_CV_SIZE_BYTES,
  MAX_CV_SIZE_MB,
} from "@/lib/validation/cv";

type ImportedCv = Extract<ImportCvResult, { status: "success" }>;

export function CvImportDialog({
  requirement,
  replacesContent,
  onImported,
}: {
  /** Det som saknas för att använda AI, eller null. */
  requirement: AiRequirement | null;
  /** Sant när formuläret redan är ifyllt, så att användaren varnas. */
  replacesContent: boolean;
  onImported: (result: ImportedCv) => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startImport] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const file = formData.get("cv");
    // Vercel stoppar stora filer innan servern hinner svara.
    if (file instanceof File && file.size > MAX_CV_SIZE_BYTES) {
      setError(CV_TOO_LARGE_MESSAGE);
      return;
    }
    setError(null);
    startImport(async () => {
      const result = await importCvAction(formData).catch(
        (): ImportCvResult => ({
          status: "error",
          message:
            "Kunde inte nå servern. Kontrollera din internetanslutning och försök igen.",
        }),
      );
      if (result.status === "error") {
        setError(result.message);
        return;
      }
      onImported(result);
      setOpen(false);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Stängs rutan under inläsningen skulle resultatet dyka upp senare.
        if (pending) return;
        setOpen(next);
        setError(null);
      }}
    >
      <DialogTrigger
        render={
          <Button type="button" variant="outline" className="self-start" />
        }
      >
        <FileUpIcon data-icon="inline-start" aria-hidden="true" />
        Ladda upp gammalt CV
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ladda upp gammalt CV</DialogTitle>
          <DialogDescription>
            AI läser ditt CV och fyller i formuläret åt dig. Din text skrivs
            inte om, och du kan ändra allt efteråt.
          </DialogDescription>
        </DialogHeader>
        {requirement ? (
          <>
            <p className="text-sm">
              {requirement.reason}. Du kan också fylla i formuläret själv, det
              behövs ingen nyckel till det.
            </p>
            <DialogFooter>
              <Link href={requirement.href} className={buttonVariants()}>
                {requirement.linkLabel}
              </Link>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <Field>
              <FieldLabel htmlFor="cv-import-file">CV-fil</FieldLabel>
              <Input
                id="cv-import-file"
                type="file"
                name="cv"
                accept=".pdf,.txt,application/pdf,text/plain"
                required
                disabled={pending}
                onChange={() => setError(null)}
              />
              <FieldDescription>
                PDF eller TXT, max {MAX_CV_SIZE_MB} MB. Texten skickas till
                Gemini med din nyckel. Filen sparas inte.
              </FieldDescription>
            </Field>
            {replacesContent ? (
              <p className="rounded-lg bg-muted p-3 text-sm">
                <strong className="font-medium">
                  Det du har fyllt i ersätts.
                </strong>{" "}
                Mall, färg och profilbild ligger kvar, och ditt sparade CV
                ändras först när du trycker Spara.
              </p>
            ) : null}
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
              <Button type="submit" disabled={pending}>
                {pending ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <SparklesIcon data-icon="inline-start" aria-hidden="true" />
                )}
                {pending
                  ? "Läser ditt CV…"
                  : replacesContent
                    ? "Ersätt och fyll i"
                    : "Fyll i formuläret"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
