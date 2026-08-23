"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { EditorBoard } from "@/components/strands/EditorBoard";
import {
  draftPuzzle,
  fillEmptyCells,
  puzzleIssues,
  slugify,
  wordId,
} from "@/lib/strands/author";
import { wordFromPath } from "@/lib/strands/grid";
import { shoreThings } from "@/lib/strands/puzzles/shore-things";
import { CELL_COUNT, type Puzzle, type ThemeWord } from "@/lib/strands/types";
import { applyStep, canStep } from "@/lib/strands/validate";

export function PuzzleEditor() {
  const [theme, setTheme] = useState("SHORE THINGS");
  const [date, setDate] = useState("May 17, 2026");
  const [difficulty, setDifficulty] = useState<Puzzle["difficulty"]>("easy");
  const [wordsPerHint, setWordsPerHint] = useState(3);
  const [letters, setLetters] = useState("".padEnd(CELL_COUNT, " "));
  const [words, setWords] = useState<ThemeWord[]>([]);
  const [currentPath, setCurrentPath] = useState<number[]>([]);
  const [mode, setMode] = useState<"type" | "trace">("type");
  const [nextIsSpangram, setNextIsSpangram] = useState(false);
  const [pendingWord, setPendingWord] = useState("");
  const [saving, setSaving] = useState(false);
  const pathRef = useRef<number[]>([]);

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
  const emptyCount = [...letters].filter((ch) => ch === " ").length;
  const liveWord =
    currentPath.length > 0 ? wordFromPath(letters, currentPath).replace(/ /g, "·") : "";

  function onCell(index: number) {
    const path = pathRef.current;
    if (!canStep(path, index, locked)) return;
    const next = applyStep(path, index);
    pathRef.current = next;
    setCurrentPath(next);
  }

  function clearPath() {
    pathRef.current = [];
    setCurrentPath([]);
  }

  function setCellLetter(index: number, letter: string) {
    if (locked.has(index)) return;
    const chars = letters.padEnd(CELL_COUNT, " ").split("");
    chars[index] = letter ? letter.toUpperCase() : " ";
    setLetters(chars.join(""));
  }

  function commitPath(path: number[], wordOverride?: string) {
    if (path.length < 4) {
      toast.error("Words need at least 4 letters");
      return false;
    }
    const fromGrid = wordFromPath(letters, path);
    let word = (wordOverride || fromGrid).toUpperCase().replace(/[^A-Z]/g, "");
    if (wordOverride) {
      if (word.length !== path.length) {
        toast.error(`Path is ${path.length} cells; word is ${word.length} letters`);
        return false;
      }
      const chars = letters.padEnd(CELL_COUNT, " ").split("");
      path.forEach((index, i) => {
        chars[index] = word[i]!;
      });
      setLetters(chars.join(""));
    } else if (/[^A-Z]/.test(fromGrid) || fromGrid.length !== path.length) {
      toast.error("Type letters into the path first, or enter the word below");
      return false;
    } else {
      word = fromGrid;
    }

    const id = wordId(word, words.map((item) => item.id));
    const isSpangram = nextIsSpangram;
    setWords((prev) => [
      ...prev.map((item) =>
        isSpangram ? { ...item, isSpangram: false } : item,
      ),
      { id, word, path, isSpangram },
    ]);
    setNextIsSpangram(false);
    setPendingWord("");
    clearPath();
    toast.success(isSpangram ? `Spangram · ${word}` : word);
    return true;
  }

  function onRelease() {
    const path = pathRef.current;
    if (path.length === 0) return;
    if (pendingWord.trim()) {
      commitPath(path, pendingWord);
      return;
    }
    commitPath(path);
  }

  function loadExample() {
    setTheme(shoreThings.theme);
    setDate(shoreThings.date);
    setDifficulty(shoreThings.difficulty);
    setWordsPerHint(shoreThings.wordsPerHint);
    setLetters(shoreThings.letters);
    setWords(shoreThings.words);
    clearPath();
    toast("Loaded shore-things");
  }

  async function publish() {
    if (issues.length > 0) {
      toast.error(issues[0]!);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/puzzles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ puzzle: draft, setCurrent: true }),
      });
      const data = (await res.json()) as { error?: string; id?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Could not save");
        return;
      }
      toast.success(`Published /puzzles/${data.id}.json`);
    } catch {
      toast.error("Save failed");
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
            id: {slugify(theme)} · {emptyCount} empty cells · {words.length} words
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
          <div className="mb-3 flex rounded-full bg-surface p-1 ring-1 ring-inset ring-border">
            <button
              type="button"
              data-selected={mode === "type" ? "true" : undefined}
              className="flex-1 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wider text-muted uppercase data-[selected=true]:bg-background data-[selected=true]:text-foreground"
              onClick={() => {
                setMode("type");
                clearPath();
              }}
            >
              Type letters
            </button>
            <button
              type="button"
              data-selected={mode === "trace" ? "true" : undefined}
              className="flex-1 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wider text-muted uppercase data-[selected=true]:bg-background data-[selected=true]:text-foreground"
              onClick={() => setMode("trace")}
            >
              Trace word
            </button>
          </div>
          <p className="mb-2 min-h-6 text-center text-sm font-semibold tracking-[0.28em] text-preview">
            {liveWord || (mode === "type" ? "TYPE INTO CELLS" : "DRAG A PATH")}
          </p>
          <EditorBoard
            letters={letters}
            words={words}
            currentPath={currentPath}
            mode={mode}
            onCellLetter={setCellLetter}
            onCell={onCell}
            onRelease={onRelease}
          />
          <div className="mt-4 space-y-3">
            <label className="block text-xs tracking-[0.16em] text-muted uppercase">
              Word for current path
              <input
                value={pendingWord}
                onChange={(event) => setPendingWord(event.target.value.toUpperCase())}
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
                  if (currentPath.length) commitPath(currentPath, pendingWord || undefined);
                  else toast("Trace a path first");
                }}
              >
                Commit word
              </button>
              <button
                type="button"
                className="rounded-full bg-surface px-4 py-2 text-sm ring-1 ring-border"
                onClick={() => {
                  setLetters(fillEmptyCells(letters));
                  toast("Filled empty cells");
                }}
              >
                Fill remaining
              </button>
              <button
                type="button"
                className="rounded-full bg-surface px-4 py-2 text-sm ring-1 ring-border"
                onClick={() => {
                  setLetters("".padEnd(CELL_COUNT, " "));
                  setWords([]);
                  clearPath();
                }}
              >
                Clear board
              </button>
            </div>
            <p className="text-xs leading-5 text-faint">
              Type letters into cells, then switch to Trace and drag each theme word.
              Or drag a path and type the word so those cells fill in. Every cell must
              belong to one word before publish. The player loads{" "}
              <code className="text-muted">/puzzles/&lt;id&gt;.json</code>.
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
                  <span className="block truncate font-semibold tracking-wide">
                    {word.word}
                  </span>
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
                    onClick={() =>
                      setWords((prev) => prev.filter((item) => item.id !== word.id))
                    }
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
