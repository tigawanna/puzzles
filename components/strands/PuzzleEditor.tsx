"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { EditorBoard } from "@/components/strands/EditorBoard";
import { draftPuzzle, fillEmptyCells, puzzleIssues, slugify } from "@/lib/strands/author";
import { wordFromPath } from "@/lib/strands/grid";
import { publishPuzzleAction, saveDraftAction } from "@/lib/strands/actions/games";
import { notify } from "@/lib/strands/notify";
import { useEditorStore } from "@/lib/strands/stores/editor-store";
import { CELL_COUNT } from "@/lib/strands/types";

export function PuzzleEditor() {
  const {
    theme,
    date,
    difficulty,
    wordsPerHint,
    letters,
    words,
    currentPath,
    selectedIndex,
    showGaps,
    nextIsSpangram,
    pendingWord,
    saving,
    setTheme,
    setDate,
    setDifficulty,
    setWordsPerHint,
    setLetters,
    setWords,
    setSelectedIndex,
    toggleShowGaps,
    setPendingWord,
    setNextIsSpangram,
    setSaving,
    onCell,
    clearPath,
    setCellLetter,
    commitPath,
    onRelease,
    loadExample,
    fillRemaining,
    clearBoard,
    clearPersistedDraft,
  } = useEditorStore(
    useShallow((state) => ({
      theme: state.theme,
      date: state.date,
      difficulty: state.difficulty,
      wordsPerHint: state.wordsPerHint,
      letters: state.letters,
      words: state.words,
      currentPath: state.currentPath,
      selectedIndex: state.selectedIndex,
      showGaps: state.showGaps,
      nextIsSpangram: state.nextIsSpangram,
      pendingWord: state.pendingWord,
      saving: state.saving,
      setTheme: state.setTheme,
      setDate: state.setDate,
      setDifficulty: state.setDifficulty,
      setWordsPerHint: state.setWordsPerHint,
      setLetters: state.setLetters,
      setWords: state.setWords,
      setSelectedIndex: state.setSelectedIndex,
      toggleShowGaps: state.toggleShowGaps,
      setPendingWord: state.setPendingWord,
      setNextIsSpangram: state.setNextIsSpangram,
      setSaving: state.setSaving,
      onCell: state.onCell,
      clearPath: state.clearPath,
      setCellLetter: state.setCellLetter,
      commitPath: state.commitPath,
      onRelease: state.onRelease,
      loadExample: state.loadExample,
      fillRemaining: state.fillRemaining,
      clearBoard: state.clearBoard,
      clearPersistedDraft: state.clearPersistedDraft,
    })),
  );

  const locked = useMemo(() => new Set(words.flatMap((word) => word.path)), [words]);
  const draft = useMemo(
    () =>
      draftPuzzle({
        theme,
        date,
        difficulty,
        wordsPerHint,
        letters,
        words,
      }),
    [theme, date, difficulty, wordsPerHint, letters, words],
  );
  const issues = puzzleIssues(draft);
  const emptyCount = letters.length - letters.replaceAll(" ", "").length;
  const gapCount = CELL_COUNT - locked.size;
  const themeCellCount = locked.size;
  const liveWord =
    currentPath.length > 0 ? wordFromPath(letters, currentPath).replace(/ /g, "·") : "";

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (words.length === 0 && letters.trim() === "") return;
      event.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [letters, words.length]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (currentPath.length === 0 && selectedIndex == null) return;
      event.preventDefault();
      clearPath();
      setPendingWord("");
      setSelectedIndex(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clearPath, currentPath.length, selectedIndex, setPendingWord, setSelectedIndex]);

  async function saveDraftRemote() {
    const filledLetters = fillEmptyCells(letters);
    if (filledLetters !== letters) setLetters(filledLetters);
    const puzzle = draftPuzzle({
      theme,
      date,
      difficulty,
      wordsPerHint,
      letters: filledLetters,
      words,
    });
    setSaving(true);
    try {
      const result = await saveDraftAction(puzzle);
      if (!result.ok) {
        notify("miss", result.error);
        return;
      }
      notify("found", "Draft saved on server");
    } catch {
      notify("miss", "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    const filledLetters = fillEmptyCells(letters);
    if (filledLetters !== letters) setLetters(filledLetters);
    const toPublish = draftPuzzle({
      theme,
      date,
      difficulty,
      wordsPerHint,
      letters: filledLetters,
      words,
    });
    const publishIssues = puzzleIssues(toPublish);
    if (publishIssues.length > 0) {
      notify("miss", publishIssues[0]!);
      return;
    }
    setSaving(true);
    try {
      const result = await publishPuzzleAction(toPublish);
      if (!result.ok) {
        notify("miss", result.error);
        return;
      }
      clearPersistedDraft();
      notify("found", `Published · ${result.id}`);
    } catch {
      notify("miss", "Save failed");
    } finally {
      setSaving(false);
    }
  }

  function download() {
    const blob = new Blob([`${JSON.stringify(draft, null, 2)}\n`], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${draft.id || "puzzle"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between px-4 py-3 md:px-8">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm text-muted hover:text-foreground">
            Play
          </Link>
          <Link href="/admin/games" className="text-sm text-muted hover:text-foreground">
            Games
          </Link>
          <span className="text-lg font-semibold tracking-tight">Create</span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-full bg-surface px-3.5 py-1.5 text-sm ring-1 ring-border"
            onClick={loadExample}
          >
            Load example
          </button>
          <button
            type="button"
            className="rounded-full bg-surface px-3.5 py-1.5 text-sm ring-1 ring-border disabled:opacity-50"
            disabled={saving}
            onClick={saveDraftRemote}
          >
            Save draft
          </button>
          <button
            type="button"
            className="rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-on-accent disabled:opacity-50"
            disabled={saving}
            onClick={publish}
          >
            {saving ? "Saving…" : "Publish"}
          </button>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 pb-12 lg:grid-cols-[minmax(0,18rem)_minmax(0,24rem)_minmax(0,16rem)] lg:justify-center">
        <section className="space-y-4">
          <label className="block text-xs tracking-[0.16em] text-muted uppercase">
            Theme
            <input
              value={theme}
              onChange={(event) => setTheme(event.target.value.toUpperCase())}
              className="mt-1 w-full appearance-none rounded-xl border-0 bg-surface px-3 py-2 font-serif text-2xl text-foreground outline-none ring-1 ring-inset ring-border focus-visible:ring-2 focus-visible:ring-preview"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs tracking-[0.16em] text-muted uppercase">
              Date
              <input
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="mt-1 w-full appearance-none rounded-xl border-0 bg-surface px-3 py-2 text-sm text-foreground outline-none ring-1 ring-inset ring-border focus-visible:ring-2 focus-visible:ring-preview"
              />
            </label>
            <label className="block text-xs tracking-[0.16em] text-muted uppercase">
              Extras / hint
              <input
                type="number"
                min={1}
                value={wordsPerHint}
                onChange={(event) => setWordsPerHint(Number(event.target.value) || 1)}
                className="mt-1 w-full appearance-none rounded-xl border-0 bg-surface px-3 py-2 text-sm text-foreground outline-none ring-1 ring-inset ring-border focus-visible:ring-2 focus-visible:ring-preview"
              />
            </label>
          </div>
          <div className="flex rounded-full bg-surface p-1 ring-1 ring-inset ring-border">
            {(["easy", "daily", "hard"] as const).map((level) => (
              <button
                key={level}
                type="button"
                data-selected={difficulty === level ? "true" : undefined}
                className="flex-1 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wider text-muted uppercase data-[selected=true]:bg-background data-[selected=true]:text-foreground"
                onClick={() => setDifficulty(level)}
              >
                {level}
              </button>
            ))}
          </div>
          <p className="text-xs text-faint">
            id: {slugify(theme)} · {emptyCount} empty · {themeCellCount} theme · {gapCount} noise ·{" "}
            {words.length} words
          </p>
          {issues.length > 0 ? (
            <ul className="space-y-1 text-xs text-miss">
              {issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-strand-found">Ready to publish</p>
          )}
          <button
            type="button"
            className="text-sm text-muted underline hover:text-foreground"
            onClick={download}
          >
            Download JSON
          </button>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="min-h-6 flex-1 text-center text-sm font-semibold tracking-[0.28em] text-preview">
              {liveWord ||
                (selectedIndex != null ? "TYPE A LETTER" : "TAP TO TYPE · DRAG TO TRACE")}
            </p>
            {gapCount > 0 ? (
              <button
                type="button"
                data-on={showGaps ? "true" : undefined}
                className="shrink-0 rounded-full bg-surface px-3 py-1 text-[0.65rem] font-semibold tracking-wider text-muted uppercase ring-1 ring-inset ring-border data-[on=true]:text-faint"
                onClick={toggleShowGaps}
              >
                {showGaps ? `${gapCount} noise` : "Show noise"}
              </button>
            ) : null}
          </div>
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
          <div className="mt-4 space-y-3">
            <label className="block text-xs tracking-[0.16em] text-muted uppercase">
              Word for current path
              <input
                value={pendingWord}
                onChange={(event) => setPendingWord(event.target.value)}
                placeholder={currentPath.length ? `${currentPath.length} letters` : "Trace first"}
                className="mt-1 w-full appearance-none rounded-xl border-0 bg-surface px-3 py-2 text-sm tracking-[0.2em] text-foreground outline-none ring-1 ring-inset ring-border focus-visible:ring-2 focus-visible:ring-preview"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-muted">
              <input
                type="checkbox"
                checked={nextIsSpangram}
                onChange={(event) => setNextIsSpangram(event.target.checked)}
              />
              Next word is the spangram
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-full bg-surface px-4 py-2 text-sm ring-1 ring-border"
                onClick={() => {
                  if (currentPath.length) commitPath(currentPath, locked, pendingWord || undefined);
                  else notify("info", "Trace a path first");
                }}
              >
                Commit word
              </button>
              <button
                type="button"
                disabled={currentPath.length === 0}
                className="rounded-full bg-surface px-4 py-2 text-sm ring-1 ring-border disabled:opacity-40"
                onClick={() => {
                  clearPath();
                  setPendingWord("");
                }}
              >
                Clear path
              </button>
              <button
                type="button"
                className="rounded-full bg-surface px-4 py-2 text-sm ring-1 ring-border"
                onClick={fillRemaining}
              >
                Fill remaining
              </button>
              <button
                type="button"
                className="rounded-full bg-surface px-4 py-2 text-sm ring-1 ring-border"
                onClick={clearBoard}
              >
                Clear board
              </button>
            </div>
            <p className="text-xs leading-5 text-faint">
              Tap a cell and type to set or overwrite a letter. Drag across cells to trace a theme
              word, then commit. Use Fill remaining for random letters in unused cells. Progress
              auto-saves locally; use Save draft for the server or Publish when ready. Players load
              the current published puzzle.
            </p>
          </div>
        </section>

        <aside className="min-w-0">
          <h2 className="text-xs tracking-[0.16em] text-muted uppercase">Words</h2>
          <p className="mt-1 text-xs text-faint">
            {words.length === 0
              ? "Committed theme words show up here."
              : `${words.length} committed`}
          </p>
          <ol className="mt-3 space-y-2">
            {words.map((word) => (
              <li
                key={word.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2 text-sm ring-1 ring-inset ring-border"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold tracking-wide">{word.word}</span>
                  {word.isSpangram ? (
                    <span className="text-[0.65rem] tracking-widest text-strand-found uppercase">
                      Spangram
                    </span>
                  ) : null}
                </span>
                <span className="flex shrink-0 gap-2 text-xs">
                  <button
                    type="button"
                    className="text-muted hover:text-foreground"
                    onClick={() =>
                      setWords((prev) =>
                        prev.map((item) => ({
                          ...item,
                          isSpangram: item.id === word.id,
                        })),
                      )
                    }
                  >
                    Span
                  </button>
                  <button
                    type="button"
                    className="text-miss hover:text-foreground"
                    onClick={() => setWords((prev) => prev.filter((item) => item.id !== word.id))}
                  >
                    Remove
                  </button>
                </span>
              </li>
            ))}
          </ol>
        </aside>
      </main>
    </div>
  );
}
