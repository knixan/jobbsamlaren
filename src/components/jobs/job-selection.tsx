"use client";

import {
  createContext,
  use,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { ChevronDownIcon, Trash2Icon, Undo2Icon, XIcon } from "lucide-react";

import {
  hideSelectedMatchesAction,
  restoreSelectedMatchesAction,
  setSelectedProgressAction,
  undoClearMatchesAction,
} from "@/app/(app)/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import {
  bulkStatusOptions,
  JOB_STATUS_OPTIONS,
  type StatusTab,
} from "@/lib/job-status";
import { cn } from "@/lib/utils";
import type {
  JobSelection,
  SelectedProgress,
} from "@/lib/validation/job-selection";

const NETWORK_ERROR = {
  status: "error",
  message: "Kunde inte nå servern. Kontrollera din internetanslutning.",
} as const;

type SelectionContextValue = {
  visibleIds: string[];
  isSelected: (jobId: string) => boolean;
  toggle: (jobId: string, selected: boolean) => void;
  selectVisible: () => void;
  selectAllInTab: () => void;
  clear: () => void;
  selectedVisible: string[];
  /** Alla i fliken, även jobb som inte visas. */
  allInTab: boolean;
  pending: boolean;
  startTransition: (action: () => Promise<void>) => void;
};

const SelectionContext = createContext<SelectionContextValue | null>(null);

function useSelection() {
  const value = use(SelectionContext);
  if (!value) throw new Error("JobSelectionProvider saknas.");
  return value;
}

/**
 * Håller reda på vilka jobb som är markerade. Ge den en ny `key` när flik,
 * sökprofil eller filter ändras, så att urvalet börjar om.
 */
export function JobSelectionProvider({
  visibleIds,
  children,
}: {
  visibleIds: string[];
  children: ReactNode;
}) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [allInTab, setAllInTab] = useState(false);
  const [pending, startTransition] = useTransition();

  // Ett jobb som lämnat listan (t.ex. via kortets egen meny) räknas inte med.
  const selectedVisible = allInTab
    ? visibleIds
    : visibleIds.filter((jobId) => selected.has(jobId));

  const value: SelectionContextValue = {
    visibleIds,
    isSelected: (jobId) => allInTab || selected.has(jobId),
    toggle: (jobId, isSelected) => {
      const next = new Set(selectedVisible);
      if (isSelected) next.add(jobId);
      else next.delete(jobId);
      setAllInTab(false);
      setSelected(next);
    },
    selectVisible: () => {
      setAllInTab(false);
      setSelected(new Set(visibleIds));
    },
    selectAllInTab: () => setAllInTab(true),
    clear: () => {
      setAllInTab(false);
      setSelected(new Set());
    },
    selectedVisible,
    allInTab,
    pending,
    startTransition,
  };

  return <SelectionContext value={value}>{children}</SelectionContext>;
}

/** Kryssrutan på jobbkortet. */
export function SelectJobCheckbox({
  jobId,
  jobTitle,
}: {
  jobId: string;
  jobTitle: string;
}) {
  const { isSelected, toggle, pending } = useSelection();
  return (
    <Checkbox
      aria-label={`Markera ${jobTitle}`}
      checked={isSelected(jobId)}
      onCheckedChange={(checked) => toggle(jobId, checked)}
      disabled={pending}
      className="size-5 after:-inset-3"
    />
  );
}

type JobSelectionBarProps = {
  searchProfileId: string;
  tab: StatusTab;
  /** Antal jobb i fliken med filtren, även de som inte visas. */
  total: number;
  /** Dashboardens filter. De avgör vad "alla" betyder. */
  filters: Extract<JobSelection, { mode: "all" }>["filters"];
};

type Message = {
  text: string;
  error?: boolean;
  /** Tidsstämpeln från Ta bort, så att det kan ångras. */
  hiddenAt?: string;
};

/** Raden ovanför listan: markera alla och gör något med de markerade jobben. */
export function JobSelectionBar({
  searchProfileId,
  tab,
  total,
  filters,
}: JobSelectionBarProps) {
  const {
    visibleIds,
    selectedVisible,
    allInTab,
    selectVisible,
    selectAllInTab,
    clear,
    pending,
    startTransition,
  } = useSelection();
  const [message, setMessage] = useState<Message | null>(null);
  const [confirmProgress, setConfirmProgress] =
    useState<SelectedProgress | null>(null);

  const count = allInTab ? total : selectedVisible.length;
  const allVisibleSelected =
    visibleIds.length > 0 && selectedVisible.length === visibleIds.length;

  if (visibleIds.length === 0 && !message) return null;

  const selection: JobSelection = allInTab
    ? { mode: "all", searchProfileId, tab, filters }
    : { mode: "ids", searchProfileId, tab, jobIds: selectedVisible };

  function setProgress(progress: SelectedProgress) {
    startTransition(async () => {
      const result = await setSelectedProgressAction(selection, progress).catch(
        () => NETWORK_ERROR,
      );
      setConfirmProgress(null);
      if (result.status === "error") {
        setMessage({ text: result.message, error: true });
        return;
      }
      const label = JOB_STATUS_OPTIONS.find(
        (option) => option.value === progress,
      )?.label;
      setMessage({ text: `${result.count} jobb fick statusen ${label}.` });
      clear();
    });
  }

  function hide() {
    startTransition(async () => {
      const result = await hideSelectedMatchesAction(selection).catch(
        () => NETWORK_ERROR,
      );
      if (result.status === "error") {
        setMessage({ text: result.message, error: true });
        return;
      }
      setMessage({
        text: `${result.count} jobb togs bort från listan.`,
        hiddenAt: result.count > 0 ? result.hiddenAt : undefined,
      });
      clear();
    });
  }

  function restore() {
    startTransition(async () => {
      const result = await restoreSelectedMatchesAction(selection).catch(
        () => NETWORK_ERROR,
      );
      if (result.status === "error") {
        setMessage({ text: result.message, error: true });
        return;
      }
      setMessage({ text: `${result.count} jobb togs tillbaka.` });
      clear();
    });
  }

  function undoHide(hiddenAt: string) {
    const formData = new FormData();
    formData.set("searchProfileId", searchProfileId);
    formData.set("hiddenAt", hiddenAt);
    startTransition(async () => {
      const result = await undoClearMatchesAction(formData).catch(
        () => NETWORK_ERROR,
      );
      setMessage(
        result.status === "error"
          ? { text: result.message, error: true, hiddenAt }
          : { text: "Jobben är tillbaka i listan." },
      );
    });
  }

  return (
    <div
      className={cn(
        "flex min-h-12 flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-card px-5 py-2 text-sm",
        // Följer med när man rullar, så länge det finns något att göra.
        (count > 0 || message) && "sticky top-2 z-20 shadow-lg",
      )}
    >
      {visibleIds.length > 0 ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium sm:min-h-0">
          <Checkbox
            checked={allVisibleSelected}
            indeterminate={selectedVisible.length > 0 && !allVisibleSelected}
            onCheckedChange={() =>
              allVisibleSelected ? clear() : selectVisible()
            }
            disabled={pending}
            className="size-5"
          />
          {count > 0 ? "Markera alla som visas" : "Markera alla"}
        </label>
      ) : null}

      {count > 0 ? (
        <>
          <p role="status" className="text-muted-foreground tabular-nums">
            {allInTab
              ? `Alla ${count} markerade`
              : `${count} ${count === 1 ? "markerat" : "markerade"}`}
          </p>
          {allVisibleSelected && !allInTab && total > visibleIds.length ? (
            <Button
              type="button"
              size="sm"
              variant="link"
              className="px-0 sm:px-0"
              disabled={pending}
              onClick={selectAllInTab}
            >
              Markera alla {total} i fliken
            </Button>
          ) : null}
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            {pending ? <Spinner aria-label="Sparar" /> : null}
            {tab === "removed" ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={restore}
              >
                <Undo2Icon data-icon="inline-start" aria-hidden="true" />
                Ta tillbaka
              </Button>
            ) : (
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={pending}
                      >
                        Sätt status
                        <ChevronDownIcon
                          data-icon="inline-end"
                          aria-hidden="true"
                        />
                      </Button>
                    }
                  />
                  <DropdownMenuContent align="end" className="w-44">
                    {bulkStatusOptions(tab).map((option) => (
                      <DropdownMenuItem
                        key={option.value}
                        className="min-h-11 sm:min-h-0"
                        onClick={() =>
                          // Ansökningarna raderas när jobben lämnar Sökta.
                          tab === "applied"
                            ? setConfirmProgress(option.value)
                            : setProgress(option.value)
                        }
                      >
                        {option.label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={pending}
                  onClick={hide}
                >
                  <Trash2Icon data-icon="inline-start" aria-hidden="true" />
                  Ta bort
                </Button>
              </>
            )}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={clear}
            >
              <XIcon data-icon="inline-start" aria-hidden="true" />
              Avmarkera
            </Button>
          </div>
        </>
      ) : null}

      {message && (count === 0 || message.error) ? (
        <p
          role={message.error ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2",
            message.error && "text-destructive",
          )}
        >
          {message.text}
          {message.hiddenAt ? (
            <Button
              type="button"
              size="sm"
              variant="link"
              className="px-0 sm:px-0"
              disabled={pending}
              onClick={() => undoHide(message.hiddenAt!)}
            >
              {pending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <Undo2Icon data-icon="inline-start" aria-hidden="true" />
              )}
              Ångra
            </Button>
          ) : null}
        </p>
      ) : null}

      <Dialog
        open={confirmProgress !== null}
        onOpenChange={(open) => (open ? null : setConfirmProgress(null))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Flytta {count} jobb från Sökta?</DialogTitle>
            <DialogDescription>
              Ansökningarna försvinner från sidan Sökta jobb, med datum, status
              och anteckningar. Det går inte att ångra.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Avbryt
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={() =>
                confirmProgress ? setProgress(confirmProgress) : null
              }
            >
              {pending ? <Spinner data-icon="inline-start" /> : null}
              Flytta jobben
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
