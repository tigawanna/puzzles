"use client";

import { Ellipsis } from "lucide-react";
import Link from "next/link";
import { EditorBoard } from "@/components/strands/EditorBoard";
import { PuzzleEditorCreateMenu } from "@/components/strands/PuzzleEditorCreateMenu";
import { PuzzleEditorWordInputs } from "@/components/strands/PuzzleEditorWordInputs";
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
    menuOpen,
    setMenuOpen,
    locked,
    issues,
    gapCount,
    rows,
    parsedWords,
    liveWord,
    wordInputs,
    wordRowIds,
    letterTotal,
    saveDraftRemote,
    publish,
    updateWordInput,
    addWordInput,
  } = editor;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex shrink-0 items-center justify-between px-4 py-3 md:px-6">
        <div className="flex items-center gap-3 text-sm">
          <Link href="/" className="text-muted hover:text-foreground">
            Play
          </Link>
          <Link href="/admin/games" className="text-muted hover:text-foreground">
            Puzzles
          </Link>
          <span className="text-lg font-semibold tracking-tight">Create</span>
        </div>
        <button
          type="button"
          aria-label="Open create menu"
          className="rounded-full bg-surface p-2 text-muted ring-1 ring-border"
          onClick={() => setMenuOpen(true)}
        >
          <Ellipsis className="size-4" />
        </button>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 content-start gap-6 px-4 pb-16 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)_minmax(0,18rem)] lg:items-start">
        <section className="space-y-4">
          <label className="block text-sm text-muted">
            Theme
            <input
              value={theme}
              onChange={(event) => setTheme(event.target.value.toUpperCase())}
              className="mt-2 w-full appearance-none rounded-2xl border-0 bg-surface px-4 py-3 text-xl font-semibold text-foreground outline-none ring-1 ring-inset ring-border focus-visible:ring-2 focus-visible:ring-preview"
            />
          </label>
          <div className="space-y-2 text-sm text-muted">
            <p>
              {parsedWords.length === 0
                ? "Type words on the right or enter them directly on the board."
                : `${parsedWords.length} answers · ${letterTotal} letters · 6 x ${Math.ceil(
                    Math.max(letterTotal, COLS) / COLS,
                  )} grid`}
            </p>
            {parsedWords.length > 0 && gapCount > 0 ? (
              <p className="text-faint">
                {suggestedWordLength
                  ? `Clean finish: add one ${suggestedWordLength}-letter answer to use every cell.`
                  : `Clean finish: adjust the list by ${gapCount} letters so the grid fills evenly.`}
              </p>
            ) : null}
          </div>
          {parsedWords.length > 0 && issues.length > 0 ? (
            <ul className="space-y-1 text-xs text-miss">
              {issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          ) : parsedWords.length > 0 ? (
            <p className="text-xs text-strand-found">Ready to publish</p>
          ) : null}
        </section>

        <section className="space-y-4 lg:col-start-2">
          <div className="flex items-center justify-between gap-2">
            <p className="min-h-6 flex-1 text-center text-sm font-semibold tracking-[0.28em] text-preview">
              {liveWord ||
                (selectedIndex != null ? "TYPE A LETTER" : "TAP TO TYPE OR DRAG TO TRACE")}
            </p>
            {gapCount > 0 ? (
              <button
                type="button"
                data-on={showGaps ? "true" : undefined}
                className="shrink-0 rounded-full bg-surface px-3 py-1 text-[0.65rem] font-semibold tracking-wider text-muted uppercase ring-1 ring-inset ring-border data-[on=true]:text-faint"
                onClick={toggleShowGaps}
              >
                {showGaps ? `${gapCount} open` : "Show gaps"}
              </button>
            ) : null}
          </div>
          {parsedWords.length > 0 ? (
            <div className="rounded-2xl bg-surface/80 px-4 py-4 ring-1 ring-border">
              <p className="text-sm text-muted">
                id: {slugify(theme)} · 6 x {rows} · {words.length} arranged words
              </p>
              <p className="mt-1 text-sm text-faint">
                {gapCount > 0
                  ? `${gapCount} cells will be filled with decoy letters if you publish now.`
                  : "Every cell is assigned to a theme word."}
              </p>
            </div>
          ) : null}
          <EditorBoard
            letters={letters}
            words={words}
            currentPath={currentPath}
            selectedIndex={selectedIndex}
            showGaps={showGaps}
            onSelectCell={setSelectedIndex}
            onCellLetter={(index, letter) => setCellLetter(index, letter, locked)}
            onCell={(index) => onCell(index, locked)}
            onRelease={() => onRelease(locked)}
          />
        </section>

        <PuzzleEditorWordInputs
          values={wordInputs}
          rowIds={wordRowIds}
          placedWords={words}
          selectedSpangram={selectedSpangram}
          onChange={updateWordInput}
          onPlace={placeWordRandomly}
          onMakeSpangram={setSelectedSpangram}
          onRemove={(word) => setWords((prev) => prev.filter((item) => item.word !== word))}
        />
      </main>

      <PuzzleEditorCreateMenu
        open={menuOpen}
        onClose={setMenuOpen}
        saving={saving}
        parsedWords={parsedWords}
        selectedSpangram={selectedSpangram}
        currentSpangram={words.find((item) => item.isSpangram)?.word}
        onSaveDraft={() => {
          void saveDraftRemote();
        }}
        onPublish={() => {
          void publish();
        }}
        onSelectSpangram={setSelectedSpangram}
        onArrange={arrangeWords}
        onAddWord={addWordInput}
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
