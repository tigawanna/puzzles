"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { ThemeToggle } from "@/components/strands/ThemeToggle";

type PuzzleEditorCreateMenuProps = {
  open: boolean;
  onClose: (open: boolean) => void;
  saving: boolean;
  parsedWords: string[];
  selectedSpangram: string | null;
  currentSpangram: string | undefined;
  onSaveDraft: () => void;
  onPublish: () => void;
  onSelectSpangram: (word: string) => void;
  onArrange: (rearrange: boolean) => void;
  onAddWord: () => void;
  onFillRemaining: () => void;
  onLoadExample: () => void;
  onStartOver: () => void;
};

export function PuzzleEditorCreateMenu({
  open,
  onClose,
  saving,
  parsedWords,
  selectedSpangram,
  currentSpangram,
  onSaveDraft,
  onPublish,
  onSelectSpangram,
  onArrange,
  onAddWord,
  onFillRemaining,
  onLoadExample,
  onStartOver,
}: PuzzleEditorCreateMenuProps) {
  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-background/70" aria-hidden />
      <div className="fixed inset-0 flex items-end justify-center p-4 sm:items-center">
        <DialogPanel className="w-full max-w-md rounded-3xl bg-surface p-6 ring-1 ring-border">
          <DialogTitle className="text-xl font-semibold text-foreground">Create options</DialogTitle>
          <p className="mt-1 text-sm text-muted">
            Arrange, save, publish, theme, and spangram live here.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <ThemeToggle />
            <button
              type="button"
              className="rounded-full bg-background px-3.5 py-1.5 text-sm ring-1 ring-border disabled:opacity-50"
              disabled={saving}
              onClick={onSaveDraft}
            >
              Save draft
            </button>
            <button
              type="button"
              className="rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-on-accent disabled:opacity-50"
              disabled={saving}
              onClick={() => {
                onPublish();
                onClose(false);
              }}
            >
              {saving ? "Saving…" : "Publish"}
            </button>
          </div>

          <div className="mt-5 space-y-2">
            <p className="text-sm text-muted">Spangram</p>
            {parsedWords.length === 0 ? (
              <p className="text-xs text-faint">Add words first, then pick the spangram.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {parsedWords.map((word) => {
                  const active =
                    (selectedSpangram ?? "") === word ||
                    (!selectedSpangram && currentSpangram === word);
                  return (
                    <button
                      key={word}
                      type="button"
                      data-active={active ? "true" : undefined}
                      className="rounded-full bg-background px-3 py-1.5 text-xs font-semibold tracking-wide text-muted ring-1 ring-border data-[active=true]:bg-strand-found/20 data-[active=true]:text-foreground data-[active=true]:ring-strand-found"
                      onClick={() => onSelectSpangram(word)}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent"
              onClick={() => {
                onArrange(false);
                onClose(false);
              }}
            >
              Arrange all
            </button>
            <button
              type="button"
              className="rounded-full bg-background px-4 py-2 text-sm ring-1 ring-border"
              onClick={() => {
                onArrange(true);
                onClose(false);
              }}
            >
              Rearrange
            </button>
            <button
              type="button"
              className="rounded-full bg-background px-4 py-2 text-sm ring-1 ring-border"
              onClick={() => {
                onAddWord();
                onClose(false);
              }}
            >
              Add new
            </button>
            <button
              type="button"
              className="rounded-full bg-background px-4 py-2 text-sm ring-1 ring-border"
              onClick={onFillRemaining}
            >
              Fill leftovers
            </button>
            <button
              type="button"
              className="rounded-full bg-background px-4 py-2 text-sm ring-1 ring-border"
              onClick={onLoadExample}
            >
              Example
            </button>
            <button
              type="button"
              className="rounded-full bg-background px-4 py-2 text-sm ring-1 ring-border"
              onClick={() => {
                onStartOver();
                onClose(false);
              }}
            >
              Start over
            </button>
            <button
              type="button"
              className="rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background"
              onClick={() => onClose(false)}
            >
              Close
            </button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
