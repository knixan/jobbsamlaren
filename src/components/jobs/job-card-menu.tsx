"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { AiRequirement } from "@/lib/ai-requirements";
import {
  ArrowRightIcon,
  EllipsisIcon,
  PenLineIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react";

import { deleteMatchAction } from "@/app/(app)/dashboard/actions";
import { useJobLetters } from "@/components/jobs/job-letters";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";

type JobCardMenuProps = {
  jobId: string;
  searchProfileId: string;
  jobTitle: string;
};

type AiRequirements = {
  classify: AiRequirement | null;
  coverLetter: AiRequirement | null;
};

const NETWORK_ERROR =
  "Kunde inte nå servern. Kontrollera din internetanslutning.";

/** Jobbkortets mindre vanliga åtgärder: AI-ranka, personligt brev, ta bort. */
export function JobCardMenu({
  jobId,
  searchProfileId,
  jobTitle,
  company,
  requirements,
}: JobCardMenuProps & { company: string; requirements: AiRequirements }) {
  const router = useRouter();
  const [classifying, setClassifying] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [classifyError, setClassifyError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const rankPending = classifying || refreshing;
  const { hasLetter, openLetter } = useJobLetters();
  // Ett sparat brev går att öppna även utan Gemini-nyckel.
  const letterRequirement = hasLetter(jobId) ? null : requirements.coverLetter;
  const missing = requirements.classify ?? requirements.coverLetter;

  async function classify() {
    if (rankPending) return;
    setClassifyError(null);
    setClassifying(true);
    try {
      const response = await fetch("/api/ai/classify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId, searchProfileId }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setClassifyError(body.error ?? "Jobbet kunde inte analyseras.");
        return;
      }
      startRefresh(() => router.refresh());
    } catch {
      setClassifyError(NETWORK_ERROR);
    } finally {
      setClassifying(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {rankPending ? (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Spinner aria-hidden="true" />
          Rankar med AI…
        </p>
      ) : classifyError ? (
        <p role="alert" className="max-w-56 text-xs text-destructive">
          {classifyError}
        </p>
      ) : null}

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              aria-label={`Fler åtgärder för ${jobTitle}`}
            >
              <EllipsisIcon aria-hidden="true" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem
            disabled={rankPending || requirements.classify !== null}
            onClick={classify}
          >
            <SparklesIcon aria-hidden="true" />
            <ItemLabel label="AI-ranka" requirement={requirements.classify} />
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={letterRequirement !== null}
            onClick={() =>
              openLetter({
                jobId,
                searchProfileId,
                title: jobTitle,
                company,
                canGenerate: requirements.coverLetter === null,
              })
            }
          >
            <PenLineIcon aria-hidden="true" />
            <ItemLabel
              label={
                hasLetter(jobId) ? "Öppna personligt brev" : "Personligt brev"
              }
              requirement={letterRequirement}
            />
          </DropdownMenuItem>
          {missing ? (
            <DropdownMenuItem onClick={() => router.push(missing.href)}>
              <ArrowRightIcon aria-hidden="true" />
              {missing.linkLabel}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2Icon aria-hidden="true" />
            Ta bort från listan
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DeleteMatchDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        jobId={jobId}
        searchProfileId={searchProfileId}
        jobTitle={jobTitle}
      />
    </div>
  );
}

/** Menyval med förklaring när något krävs först. */
function ItemLabel({
  label,
  requirement,
}: {
  label: string;
  requirement: AiRequirement | null;
}) {
  return (
    <span className="flex flex-col">
      {label}
      {requirement ? (
        <span className="text-xs text-muted-foreground">
          {requirement.reason}
        </span>
      ) : null}
    </span>
  );
}

function DeleteMatchDialog({
  open,
  onOpenChange,
  jobId,
  searchProfileId,
  jobTitle,
}: JobCardMenuProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ta bort jobbet från listan?</DialogTitle>
          <DialogDescription>
            ”{jobTitle}” visas inte i listan, inte ens när nya jobb hämtas. Du
            kan ta tillbaka det under Borttagna. Vill du bara lägga undan det
            kan du sätta statusen Inte aktuellt i stället.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>
            Avbryt
          </DialogClose>
          <form ref={formRef} action={deleteMatchAction}>
            <input type="hidden" name="jobId" value={jobId} />
            <input
              type="hidden"
              name="searchProfileId"
              value={searchProfileId}
            />
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  formRef.current?.requestSubmit();
                  onOpenChange(false);
                })
              }
            >
              {pending ? <Spinner data-icon="inline-start" /> : null}
              Ta bort
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
