"use client";

import { Ellipsis, List } from "lucide-react";
import Link from "next/link";
import { EditorBoard } from "@/components/strands/EditorBoard";
import { PuzzleEditorPublishSheet } from "@/components/strands/PuzzleEditorPublishSheet";
import { PuzzleEditorToolsSheet } from "@/components/strands/PuzzleEditorToolsSheet";
import { PuzzleEditorWordListDrawer } from "@/components/strands/PuzzleEditorWordListDrawer";
import { WordTagInput } from "@/components/strands/WordTagInput";
import { usePuzzleEditorController } from "@/components/strands/usePuzzleEditorController";
import { slugify } from "@/lib/strands/author";
import { COLS } from "@/lib/strands/types";

export function PuzzleEditor() {
  const editor = usePuzzleEditorController();
  const {
    theme,
    letters,
    words,
    selectedSpangram,
    suggestedWordLength,
    currentPath,
    selectedIndex,
    showGaps,
    saving,
    setTheme,
    setWords,
    setSelectedSpangram,
    setSelectedIndex,
    toggleShowGaps,
    onCell,
    setCellLetter,
    onRelease,
    loadExample,
    arrangeWords,
    placeWordRandomly,
    fillRemaining,
    clearBoard,
    clearPersistedDraft,
    toolsOpen,
    setToolsOpen,
    publishOpen,
    setPublishOpen,
    listDrawerOpen,
    setListDrawerOpen,
    locked,
    issues,
    gapCount,
    rows,
    parsedWords,
    listWords,
    liveWord,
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

  const statusLine =
    parsedWords.length === 0
      ? "Type words above — Enter to add each one"
      : `${parsedWords.length} words · ${letterTotal} letters · 6×${Math.ceil(Math.max(letterTotal, COLS) / COLS)}`;

  const gapHint =
    parsedWords.length > 0 && gapCount > 0
      ? suggestedWordLength
        ? `Add one ${suggestedWordLength}-letter word to fill the grid`
        : `Adjust list by ${gapCount} letters for a clean grid`
      : null;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex shrink-0 items-center gap-2 px-4 py-3">
        <div className="hidden items-center gap-2 text-sm text-muted sm:flex">
          <Link href="/" className="hover:text-foreground">Play</Link>
          <span className="text-faint">·</span>
          <Link href="/admin/games" className="hover:text-foreground">Puzzles</Link>
        </div>
        <input
          value={theme}
          onChange={(event) => setTheme(event.target.value)}
          placeholder="Theme"
          className="min-w-0 flex-1 appearance-none rounded-full border-0 bg-surface px-3 py-1.5 text-sm font-semibold text-foreground outline-none ring-1 ring-inset ring-border focus-visible:ring-2 focus-visible:ring-preview"
        />
        <button
          type="button"
          aria-label="Board tools"
          className="shrink-0 rounded-full bg-surface p-2 text-muted ring-1 ring-border hover:text-foreground"
          onClick={() => setToolsOpen(true)}
        >
          <Ellipsis className="size-4" />
        </button>
        <button
          type="button"
          className="shrink-0 rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-on-accent"
          onClick={() => setPublishOpen(true)}
        >
          Publish
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-col gap-3 px-4 pb-6 content-start lg:max-w-4xl lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,14rem)] lg:items-start lg:gap-6">
        <section className="flex flex-col gap-1.5 lg:col-start-1">
          <div className="flex items-start gap-2">
            <WordTagInput
              words={listWords}
              onAddWord={addWordToList}
              onRemoveWord={removeWordFromList}
            />
            <button
              type="button"
              aria-label="Open word list"
              data-open={listDrawerOpen ? "true" : undefined}
              className="shrink-0 rounded-2xl bg-surface px-3 py-2.5 text-muted ring-1 ring-inset ring-border hover:text-foreground data-[open=true]:bg-background data-[open=true]:text-foreground"
              onClick={() => setListDrawerOpen(true)}
            >
              <List className="mx-auto size-5" />
              <span className="mt-1 block text-[0.6rem] font-semibold tracking-wide uppercase">
                List
              </span>
            </button>
          </div>
          <div className="flex flex-col items-center gap-1 text-center text-xs text-muted">
            <p>{statusLine}</p>
            {issues.length > 0 ? (
              <p className="text-miss">{issues[0]}</p>
            ) : parsedWords.length > 0 ? (
              <p className="text-strand-found">Ready</p>
            ) : null}
          </div>
          {gapHint ? <p className="text-center text-xs text-faint">{gapHint}</p> : null}
        </section>

        <section className="flex flex-col items-center gap-2 lg:col-start-2 lg:sticky lg:top-4">
          <div className="flex w-full items-center justify-center gap-2">
            <p className="min-h-5 text-center text-[0.65rem] font-semibold tracking-[0.2em] text-preview uppercase">
              {liveWord || (selectedIndex != null ? "Type letter" : "Preview")}
            </p>
            {gapCount > 0 ? (
              <button
                type="button"
                data-on={showGaps ? "true" : undefined}
                className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[0.6rem] font-semibold tracking-wider text-muted uppercase ring-1 ring-inset ring-border data-[on=true]:text-faint"
                onClick={toggleShowGaps}
              >
                {showGaps ? `${gapCount} open` : "Gaps"}
              </button>
            ) : null}
          </div>
          <EditorBoard
            letters={letters}
            words={words}
            currentPath={currentPath}
            selectedIndex={selectedIndex}
            showGaps={showGaps}
            compact
            onSelectCell={setSelectedIndex}
            onCellLetter={(index, letter) => setCellLetter(index, letter, locked)}
            onCell={(index) => onCell(index, locked)}
            onRelease={() => onRelease(locked)}
          />
          {parsedWords.length > 0 ? (
            <p className="text-center text-[0.65rem] text-faint">
              {slugify(theme)} · 6×{rows}
              {gapCount > 0 ? ` · ${gapCount} decoy cells` : ""}
            </p>
          ) : null}
        </section>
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
        onRemove={(word) => setWords((prev) => prev.filter((item) => item.word !== word))}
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

      <PuzzleEditorToolsSheet
        open={toolsOpen}
        onClose={setToolsOpen}
        onArrange={arrangeWords}
        onFillRemaining={fillRemaining}
        onLoadExample={loadExample}
        onStartOver={() => {
          clearBoard();
          clearPersistedDraft();
        }}
      />
    </div>
  );
}
