"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import {
  BookOpen,
  Grid3x3,
  Layers,
  PaintBucket,
  RotateCcw,
  Shuffle,
  X,
} from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/strands/ThemeToggle";

type PuzzleEditorToolsSheetProps = {
  open: boolean;
  onClose: (open: boolean) => void;
  onArrange: (rearrange: boolean) => void;
  onFillRemaining: () => void;
  onLoadExample: () => void;
  onStartOver: () => void;
};

const toolButtonClass =
  "inline-flex items-center gap-1.5 rounded-full bg-background px-3 py-2 text-sm text-muted ring-1 ring-inset ring-border hover:text-foreground";

export function PuzzleEditorToolsSheet({
  open,
  onClose,
  onArrange,
  onFillRemaining,
  onLoadExample,
  onStartOver,
}: PuzzleEditorToolsSheetProps) {
  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-background/70" aria-hidden />
      <div className="fixed inset-0 flex items-end justify-center p-4 sm:items-center">
        <DialogPanel className="w-full max-w-md rounded-3xl bg-surface p-6 ring-1 ring-border">
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="text-xl font-semibold text-foreground">Board tools</DialogTitle>
              <p className="mt-1 text-sm text-muted">Arrange words on the grid or reset your workspace.</p>
            </div>
            <button
              type="button"
              aria-label="Close"
              className="shrink-0 rounded-full p-1.5 text-muted hover:bg-background hover:text-foreground"
              onClick={() => onClose(false)}
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              className={toolButtonClass}
              onClick={() => {
                onArrange(false);
                onClose(false);
              }}
            >
              <Grid3x3 className="size-4" />
              Arrange all
            </button>
            <button
              type="button"
              className={toolButtonClass}
              onClick={() => {
                onArrange(true);
                onClose(false);
              }}
            >
              <Shuffle className="size-4" />
              Rearrange
            </button>
            <button
              type="button"
              className={toolButtonClass}
              onClick={onFillRemaining}
            >
              <PaintBucket className="size-4" />
              Fill leftovers
            </button>
            <button
              type="button"
              className={toolButtonClass}
              onClick={onLoadExample}
            >
              <BookOpen className="size-4" />
              Example
            </button>
            <button
              type="button"
              className={`${toolButtonClass} text-miss hover:text-miss`}
              onClick={() => {
                onStartOver();
                onClose(false);
              }}
            >
              <RotateCcw className="size-4" />
              Start over
            </button>
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <p className="mb-2 text-sm text-muted">Puzzles</p>
            <Link
              href="/admin/games"
              className={toolButtonClass}
              onClick={() => onClose(false)}
            >
              <Layers className="size-4" />
              All puzzles
            </Link>
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <p className="mb-2 text-sm text-muted">Appearance</p>
            <ThemeToggle />
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
