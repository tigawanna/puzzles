"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { X } from "lucide-react";
import { PuzzleEditorWordInputs } from "@/components/strands/PuzzleEditorWordInputs";

type PuzzleEditorWordListDrawerProps = {
  open: boolean;
  onClose: (open: boolean) => void;
  values: string[];
  rowIds: string[];
  placedWords: { word: string; isSpangram?: boolean }[];
  selectedSpangram: string | null;
  onChange: (index: number, value: string) => void;
  onPlace: (word: string) => void;
  onMakeSpangram: (word: string) => void;
  onRemove: (word: string) => void;
  onAddRow: () => void;
};

export function PuzzleEditorWordListDrawer({
  open,
  onClose,
  values,
  rowIds,
  placedWords,
  selectedSpangram,
  onChange,
  onPlace,
  onMakeSpangram,
  onRemove,
  onAddRow,
}: PuzzleEditorWordListDrawerProps) {
  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-background/70" aria-hidden />
      <div className="fixed inset-y-0 right-0 flex w-full max-w-sm">
        <DialogPanel className="flex h-full w-full flex-col bg-surface shadow-xl ring-1 ring-border">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
            <DialogTitle className="text-base font-semibold text-foreground">Word list</DialogTitle>
            <button
              type="button"
              aria-label="Close word list"
              className="rounded-full p-1.5 text-muted hover:bg-background hover:text-foreground"
              onClick={() => onClose(false)}
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden px-4 py-4">
            <p className="mb-3 text-xs text-muted">
              Edit words, place on the board, or promote one to spangram.
            </p>
            <PuzzleEditorWordInputs
              values={values}
              rowIds={rowIds}
              placedWords={placedWords}
              selectedSpangram={selectedSpangram}
              onChange={onChange}
              onPlace={onPlace}
              onMakeSpangram={onMakeSpangram}
              onRemove={onRemove}
              onAddRow={onAddRow}
            />
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
