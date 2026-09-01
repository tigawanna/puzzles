"use client";

import { BookOpen, PaintBucket, RotateCcw, Shuffle } from "lucide-react";
import Link from "next/link";
import { EditorBoard } from "@/components/strands/EditorBoard";
import { PuzzleEditorPublishSheet } from "@/components/strands/PuzzleEditorPublishSheet";
import { PuzzleEditorWordListDrawer } from "@/components/strands/PuzzleEditorWordListDrawer";
import { WordTagInput } from "@/components/strands/WordTagInput";
import { usePuzzleEditorController } from "@/components/strands/usePuzzleEditorController";
import { COLS } from "@/lib/strands/types";

const toolButtonClass =
  "inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-2 text-sm text-muted ring-1 ring-inset ring-border hover:text-foreground";

export function PuzzleEditor() {
  const editor = usePuzzleEditorController();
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
      <header className="flex shrink-0 items-center gap-2 px-4 py-3">
        <Link href="/" className="text-sm font-medium text-muted hover:text-foreground">
          Play
        </Link>
        <span className="flex-1 text-center text-sm font-semibold text-foreground">Create</span>
        <button
          type="button"
          className="shrink-0 rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-on-accent"
          onClick={() => setPublishOpen(true)}
        >
          Publish
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pb-10">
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
    </div>
  );
}
