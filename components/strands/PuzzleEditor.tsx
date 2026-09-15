"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import {
  BookOpen,
  ChevronLeft,
  CircleHelp,
  PaintBucket,
  RotateCcw,
  Shuffle,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EditorBoard } from "@/components/strands/EditorBoard";
import { PuzzleEditorPublishSheet } from "@/components/strands/PuzzleEditorPublishSheet";
import { PuzzleEditorWordListDrawer } from "@/components/strands/PuzzleEditorWordListDrawer";
import { ThemeToggle } from "@/components/strands/ThemeToggle";
import { WordTagInput } from "@/components/strands/WordTagInput";
import { usePuzzleEditorController } from "@/components/strands/usePuzzleEditorController";
import { COLS } from "@/lib/strands/types";

const toolButtonClass =
  "inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-2 text-sm text-muted ring-1 ring-inset ring-border hover:text-foreground";

export function PuzzleEditor() {
  const editor = usePuzzleEditorController();
  const [helpOpen, setHelpOpen] = useState(false);
  const {
    theme,
    letters,
    words,
    selectedSpangram,
    currentPath,
    selectedIndex,
    showGaps,
    saving,
    setTheme,
    setSelectedSpangram,
    setSelectedIndex,
    onCell,
    setCellLetter,
    onRelease,
    loadExample,
    arrangeWords,
    placeWordRandomly,
    fillRemaining,
    clearBoard,
    clearPersistedDraft,
    publishOpen,
    setPublishOpen,
    listDrawerOpen,
    setListDrawerOpen,
    locked,
    issues,
    parsedWords,
    listWords,
    wordInputs,
    wordRowIds,
    letterTotal,
    saveDraftRemote,
    publish,
    addWordToList,
    removeWordFromList,
    updateWordInput,
    addWordInput,
  } = editor;

  const remainder = letterTotal % COLS;
  const more = remainder === 0 ? 0 : COLS - remainder;
  const gapHint =
    parsedWords.length > 0 && more > 0
      ? `${more} more character${more === 1 ? "" : "s"} allowed`
      : null;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="relative flex shrink-0 items-center px-4 py-3">
        <Link
          href="/"
          aria-label="Back to Game"
          className="rounded-full p-1.5 text-muted hover:bg-surface hover:text-foreground sm:rounded-none sm:p-0 sm:hover:bg-transparent"
        >
          <ChevronLeft className="size-5 sm:hidden" />
          <span className="hidden text-sm font-medium sm:inline">Back to Game</span>
        </Link>
        <span className="pointer-events-none absolute inset-x-0 text-center text-sm font-semibold text-foreground">
          Custom Creator
        </span>
        <button
          type="button"
          className="ml-auto shrink-0 rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-on-accent"
          onClick={() => setPublishOpen(true)}
        >
          Publish
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-3 px-4 pb-8">
        <input
          value={theme}
          onChange={(event) => setTheme(event.target.value)}
          placeholder="Theme"
          aria-label="Theme"
          className="w-full appearance-none rounded-2xl border-0 bg-surface px-4 py-3 text-base font-semibold text-foreground outline-none ring-1 ring-inset ring-border focus-visible:ring-2 focus-visible:ring-preview"
        />

        <WordTagInput
          words={listWords}
          hint={gapHint}
          onAddWord={addWordToList}
          onRemoveWord={removeWordFromList}
        />

        <EditorBoard
          letters={letters}
          words={words}
          currentPath={currentPath}
          selectedIndex={selectedIndex}
          showGaps={showGaps}
          compact
          interactive={false}
          onSelectCell={setSelectedIndex}
          onCellLetter={(index, letter) => setCellLetter(index, letter, locked)}
          onCell={(index) => onCell(index, locked)}
          onRelease={() => onRelease(locked)}
        />

        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className={toolButtonClass} onClick={() => arrangeWords(true)}>
            <Shuffle className="size-4" />
            Rearrange
          </button>
          <button type="button" className={toolButtonClass} onClick={fillRemaining}>
            <PaintBucket className="size-4" />
            Fill leftovers
          </button>
          <button type="button" className={toolButtonClass} onClick={loadExample}>
            <BookOpen className="size-4" />
            Example
          </button>
          <button
            type="button"
            className={`${toolButtonClass} text-miss hover:text-miss`}
            onClick={() => {
              clearBoard();
              clearPersistedDraft();
            }}
          >
            <RotateCcw className="size-4" />
            Start over
          </button>
        </div>
      </main>

      <footer className="shrink-0 border-t border-border px-4 py-2.5">
        <div className="mx-auto flex w-full max-w-lg items-center justify-end">
          <button
            type="button"
            aria-label="Help and appearance"
            className="rounded-full p-2 text-muted hover:text-foreground"
            onClick={() => setHelpOpen(true)}
          >
            <CircleHelp className="size-5" />
          </button>
        </div>
      </footer>

      <PuzzleEditorWordListDrawer
        open={listDrawerOpen}
        onClose={setListDrawerOpen}
        values={wordInputs}
        rowIds={wordRowIds}
        placedWords={words}
        selectedSpangram={selectedSpangram}
        onChange={updateWordInput}
        onPlace={placeWordRandomly}
        onMakeSpangram={setSelectedSpangram}
        onRemove={removeWordFromList}
        onAddRow={addWordInput}
      />

      <PuzzleEditorPublishSheet
        open={publishOpen}
        onClose={setPublishOpen}
        saving={saving}
        parsedWords={parsedWords}
        selectedSpangram={selectedSpangram}
        currentSpangram={words.find((item) => item.isSpangram)?.word}
        issues={issues}
        onSaveDraft={() => {
          void saveDraftRemote();
        }}
        onPublish={() => {
          void publish();
        }}
        onSelectSpangram={setSelectedSpangram}
      />

      <Dialog open={helpOpen} onClose={setHelpOpen} className="relative z-50">
        <div className="fixed inset-0 bg-background/70" aria-hidden />
        <div className="fixed inset-0 flex items-end justify-center p-4 sm:items-center">
          <DialogPanel className="w-full max-w-md rounded-3xl bg-surface p-6 ring-1 ring-border">
            <div className="flex items-start justify-between gap-3">
              <div>
                <DialogTitle className="text-xl font-semibold text-foreground">Creator help</DialogTitle>
                <p className="mt-1 text-sm text-muted">
                  Add theme words, rearrange the grid, then publish.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                className="shrink-0 rounded-full p-1.5 text-muted hover:bg-background hover:text-foreground"
                onClick={() => setHelpOpen(false)}
              >
                <X className="size-4" />
              </button>
            </div>
            <ul className="mt-5 space-y-2 text-sm leading-6 text-muted">
              <li>Type words (4+ letters) and press Enter to place them on the grid.</li>
              <li>Words rearrange automatically after each submission.</li>
              <li>Use Fill leftovers to complete empty cells before publishing.</li>
              <li>Pick a spangram when you publish.</li>
            </ul>
            <div className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-4">
              <div>
                <p className="text-sm font-semibold text-foreground">Appearance</p>
                <p className="text-xs text-muted">Light or dark mode</p>
              </div>
              <ThemeToggle iconOnly />
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
}
