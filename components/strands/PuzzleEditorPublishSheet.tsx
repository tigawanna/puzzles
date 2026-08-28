"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { X } from "lucide-react";

type PuzzleEditorPublishSheetProps = {
  open: boolean;
  onClose: (open: boolean) => void;
  saving: boolean;
  parsedWords: string[];
  selectedSpangram: string | null;
  currentSpangram: string | undefined;
  issues: string[];
  onSaveDraft: () => void;
  onPublish: () => void;
  onSelectSpangram: (word: string) => void;
};

export function PuzzleEditorPublishSheet({
  open,
  onClose,
  saving,
  parsedWords,
  selectedSpangram,
  currentSpangram,
  issues,
  onSaveDraft,
  onPublish,
  onSelectSpangram,
}: PuzzleEditorPublishSheetProps) {
  const ready = parsedWords.length > 0 && issues.length === 0;

  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-background/70" aria-hidden />
      <div className="fixed inset-0 flex items-end justify-center p-4 sm:items-center">
        <DialogPanel className="w-full max-w-md rounded-3xl bg-surface p-6 ring-1 ring-border">
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="text-xl font-semibold text-foreground">Publish</DialogTitle>
              <p className="mt-1 text-sm text-muted">Pick the spangram, then save or publish.</p>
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

          {issues.length > 0 ? (
            <ul className="mt-4 space-y-1 text-xs text-miss">
              {issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          ) : parsedWords.length > 0 ? (
            <p className="mt-4 text-xs text-strand-found">Ready to publish</p>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-full bg-background px-4 py-2 text-sm ring-1 ring-border disabled:opacity-50"
              disabled={saving}
              onClick={onSaveDraft}
            >
              Save draft
            </button>
            <button
              type="button"
              className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent disabled:opacity-50"
              disabled={saving || !ready}
              onClick={() => {
                onPublish();
                onClose(false);
              }}
            >
              {saving ? "Saving…" : "Publish"}
            </button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
