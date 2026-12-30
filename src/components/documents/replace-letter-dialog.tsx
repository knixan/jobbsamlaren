"use client";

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
import type { SavedLetter, SavedLetterVersion } from "@/data/cover-letters";
import { formatDateTime } from "@/lib/utils";
import { MAX_COVER_LETTERS } from "@/lib/validation/cover-letter";

/** Alla platser är upptagna: användaren väljer vilket brev som skrivs över. */
export function ReplaceLetterDialog({
  letters,
  pending,
  onReplace,
  onClose,
}: {
  letters: SavedLetter[];
  pending: boolean;
  onReplace: (letter: SavedLetterVersion) => void;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => (open || pending ? null : onClose())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Vilket brev ska ersättas?</DialogTitle>
          <DialogDescription>
            Du kan spara högst {MAX_COVER_LETTERS} brev. Det du väljer tas bort
            och det nya sparas i stället.
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-2">
          {letters.map((letter) => (
            <li
              key={letter.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
            >
              <div className="min-w-0">
                <p className="font-medium wrap-anywhere">{letter.title}</p>
                <p className="text-xs text-muted-foreground">
                  Sparat {formatDateTime(new Date(letter.savedAt))}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label={`Ersätt ${letter.title}`}
                disabled={pending}
                onClick={() =>
                  onReplace({ id: letter.id, savedAt: letter.savedAt })
                }
              >
                Ersätt
              </Button>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose
            render={
              <Button type="button" variant="outline" disabled={pending} />
            }
          >
            Avbryt
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
