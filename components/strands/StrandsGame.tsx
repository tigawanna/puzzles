"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import {
  HelpCircle,
  MessageCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Board } from "@/components/strands/Board";
import { wordFromPath } from "@/lib/strands/grid";
import { shoreThings } from "@/lib/strands/puzzles/shore-things";
import { applyStep, canStep, resolvePath } from "@/lib/strands/validate";

const puzzle = shoreThings;

export function StrandsGame() {
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState<number[]>([]);
  const [hintedId, setHintedId] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [difficulty, setDifficulty] = useState<"easy" | "daily" | "hard">("easy");
  const [lastWord, setLastWord] = useState("");
  const pathRef = useRef<number[]>([]);

  const found = useMemo(
    () => puzzle.words.filter((word) => foundIds.includes(word.id)),
    [foundIds],
  );
  const foundSet = useMemo(() => new Set(foundIds), [foundIds]);
  const locked = useMemo(() => new Set(found.flatMap((word) => word.path)), [found]);
  const hinted = puzzle.words.find((word) => word.id === hintedId);
  const remaining = puzzle.words.filter((word) => !foundSet.has(word.id));
  const preview =
    currentPath.length > 0 ? wordFromPath(puzzle.letters, currentPath) : lastWord;

  function onCell(index: number) {
    const path = pathRef.current;
    if (!canStep(path, index, locked)) return;
    const next = applyStep(path, index);
    pathRef.current = next;
    setCurrentPath(next);
  }

  function onRelease() {
    const path = pathRef.current;
    if (path.length === 0) return;
    pathRef.current = [];
    setCurrentPath([]);

    const result = resolvePath(puzzle, path, foundSet);
    if (result.kind === "theme") {
      setFoundIds((ids) =>
        ids.includes(result.word.id) ? ids : [...ids, result.word.id],
      );
      setHintedId((id) => (id === result.word.id ? null : id));
      setLastWord(result.word.word);
      toast.success(
        result.word.isSpangram ? `Spangram · ${result.word.word}` : result.word.word,
      );
      return;
    }
    if (result.kind === "already-found") {
      toast("Already found");
    } else if (result.kind === "miss") {
      toast(result.played);
    }
    setLastWord("");
  }

  function reset() {
    pathRef.current = [];
    setFoundIds([]);
    setCurrentPath([]);
    setHintedId(null);
    setLastWord("");
  }

  function hint() {
    const next = remaining[0];
    if (!next) {
      toast.success("Board complete");
      return;
    }
    setHintedId(next.id);
    toast("Hinted letters circled");
  }

  function reveal() {
    pathRef.current = [];
    setFoundIds(puzzle.words.map((word) => word.id));
    setCurrentPath([]);
    setHintedId(null);
    setLastWord("REVEALED");
  }

  const complete = found.length === puzzle.words.length;

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between px-4 py-3 md:px-8">
        <div className="flex items-center gap-2">
          <span className="grid grid-cols-2 gap-0.5" aria-hidden>
            <span className="size-1.5 rounded-full bg-foreground" />
            <span className="size-1.5 rounded-full bg-foreground" />
            <span className="size-1.5 rounded-full bg-foreground" />
            <span className="size-1.5 rounded-full bg-foreground" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Strands</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted">
          <button type="button" className="hidden hover:text-foreground sm:inline" onClick={() => toast("Community is not in this POC")}>
            Community
          </button>
          <button type="button" className="hidden hover:text-foreground sm:inline" onClick={() => toast("Archive is not in this POC")}>
            Archive
          </button>
          <button type="button" aria-label="Help" onClick={() => setHelpOpen(true)}>
            <HelpCircle className="size-5" />
          </button>
          <button type="button" aria-label="Feedback" onClick={() => toast("Feedback is not in this POC")}>
            <MessageCircle className="size-5" />
          </button>
          <button
            type="button"
            className="rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-on-accent"
            onClick={() => toast("Create is not in this POC")}
          >
            Create
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-10">
        <div className="rounded-xl bg-surface/80 px-4 py-5 text-center ring-1 ring-border">
          <div className="flex items-center justify-between text-[0.65rem] tracking-[0.18em] text-muted uppercase">
            <span>Board theme</span>
            <span>{puzzle.date}</span>
          </div>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-foreground">
            {puzzle.theme}
          </h1>
        </div>

        <p className="mt-4 min-h-7 text-center text-sm font-semibold tracking-[0.28em] text-preview">
          {preview || (complete ? "NICE" : "\u00a0")}
        </p>

        <Board
          letters={puzzle.letters}
          found={found}
          hinted={hinted}
          currentPath={currentPath}
          onCell={onCell}
          onRelease={onRelease}
        />

        <div className="mt-5 flex items-center justify-center gap-3">
          <div className="flex gap-2">
            {puzzle.words.map((word) => (
              <span
                key={word.id}
                data-state={
                  foundSet.has(word.id)
                    ? word.isSpangram
                      ? "spangram"
                      : "found"
                    : "locked"
                }
                className="size-2.5 rounded-full bg-border data-[state=found]:bg-strand data-[state=spangram]:bg-strand-found"
                title={foundSet.has(word.id) ? word.word : "Locked"}
              />
            ))}
          </div>
          <span className="text-sm text-muted">
            {found.length}/{puzzle.words.length}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <ChromeButton onClick={hint}>Hint</ChromeButton>
          <ChromeButton onClick={reset}>
            <RotateCcw className="size-3.5" />
            Reset
          </ChromeButton>
          <ChromeButton onClick={reset} emphasis>
            Play Another
          </ChromeButton>
          <ChromeButton onClick={reveal}>
            <Sparkles className="size-3.5" />
            Reveal
          </ChromeButton>
        </div>

        <div className="mx-auto mt-6 flex rounded-full bg-surface p-1 ring-1 ring-border">
          {(["easy", "daily", "hard"] as const).map((level) => (
            <button
              key={level}
              type="button"
              data-selected={difficulty === level ? "true" : undefined}
              className="rounded-full px-4 py-1.5 text-xs font-semibold tracking-wider text-muted uppercase data-[selected=true]:bg-background data-[selected=true]:text-foreground"
              onClick={() => {
                setDifficulty(level);
                if (level !== "easy") toast("Only the easy board is in this POC");
              }}
            >
              {level}
            </button>
          ))}
        </div>

        <section className="mt-10 text-muted">
          <h2 className="font-serif text-xl text-foreground">Strands: uncover the theme</h2>
          <p className="mt-2 max-w-prose text-sm leading-6">
            Drag through adjacent letters — including diagonals — to find every theme
            word. The spangram stretches across the board and names the theme. This
            POC has one packed 6×8 puzzle; extra-word hints and persistence come next.
          </p>
        </section>
      </main>

      <Dialog open={helpOpen} onClose={setHelpOpen} className="relative z-50">
        <div className="fixed inset-0 bg-background/70" aria-hidden />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="max-w-md rounded-2xl bg-surface p-6 ring-1 ring-border">
            <DialogTitle className="font-serif text-2xl text-foreground">How to play</DialogTitle>
            <ul className="mt-4 space-y-2 text-sm leading-6 text-muted">
              <li>Drag a path of neighboring letters (8 directions).</li>
              <li>Theme words use every letter on the board exactly once.</li>
              <li>The spangram is the long word that captures the theme.</li>
              <li>Backtrack by returning to the previous letter.</li>
            </ul>
            <p className="mt-4 text-sm text-faint">
              Theme words: TOWEL, WAVE, SURFING, SHELL, CASTLE, SUNGLASSES, and the
              spangram SHORETHINGS.
            </p>
            <button
              type="button"
              className="mt-6 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent"
              onClick={() => setHelpOpen(false)}
            >
              Got it
            </button>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
}

function ChromeButton({
  children,
  onClick,
  emphasis,
}: {
  children: React.ReactNode;
  onClick: () => void;
  emphasis?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-emphasis={emphasis ? "true" : undefined}
      className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-sm font-medium text-foreground ring-1 ring-border data-[emphasis=true]:bg-foreground data-[emphasis=true]:text-background data-[emphasis=true]:ring-0"
    >
      {children}
    </button>
  );
}
