"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import {
  HelpCircle,
  MessageCircle,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Board } from "@/components/strands/Board";
import { useDebouncedPlayerPersist, usePersistedPlayerProgress } from "@/lib/strands/db/hooks";
import { wordFromPath } from "@/lib/strands/grid";
import { hintCharge } from "@/lib/strands/hints";
import { loadPublishedPuzzle } from "@/lib/strands/load";
import { shoreThings } from "@/lib/strands/puzzles/shore-things";
import type { Puzzle } from "@/lib/strands/types";
import { applyStep, canStep, resolvePath } from "@/lib/strands/validate";

export function StrandsGame() {
  const [puzzle, setPuzzle] = useState<Puzzle>(shoreThings);
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState<number[]>([]);
  const [hintedId, setHintedId] = useState<string | null>(null);
  const [usedHints, setUsedHints] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [difficulty, setDifficulty] = useState<"easy" | "daily" | "hard">("easy");
  const [lastWord, setLastWord] = useState("");
  const [banner, setBanner] = useState<"found" | "hint" | "miss" | "extra" | "idle">(
    "idle",
  );
  const [missPath, setMissPath] = useState<number[]>([]);
  const [extraPath, setExtraPath] = useState<number[]>([]);
  const [extras, setExtras] = useState<string[]>([]);
  const pathRef = useRef<number[]>([]);
  const flashTimer = useRef<number>(0);
  const restoredProgress = useRef(false);
  const { progress: savedProgress, clear: clearProgress } =
    usePersistedPlayerProgress(puzzle.id);

  useDebouncedPlayerPersist(
    puzzle.id,
    {
      foundIds,
      extras,
      usedHints,
      hintedId,
    },
    Boolean(puzzle.id),
  );

  const found = useMemo(
    () => puzzle.words.filter((word) => foundIds.includes(word.id)),
    [foundIds],
  );
  const foundSet = useMemo(() => new Set(foundIds), [foundIds]);
  const locked = useMemo(() => new Set(found.flatMap((word) => word.path)), [found]);
  const hinted = puzzle.words.find((word) => word.id === hintedId);
  const remaining = puzzle.words.filter((word) => !foundSet.has(word.id));
  const extraSet = useMemo(() => new Set(extras), [extras]);
  const charge = hintCharge(extras.length, usedHints, puzzle.wordsPerHint);
  const liveWord =
    currentPath.length > 0 ? wordFromPath(puzzle.letters, currentPath) : "";
  const bannerWord = liveWord || lastWord;
  const bannerTone = liveWord ? "guess" : banner;

  useEffect(() => {
    let cancelled = false;
    loadPublishedPuzzle().then((next) => {
      if (cancelled) return;
      setPuzzle(next);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(flashTimer.current);
    };
  }, []);

  useEffect(() => {
    restoredProgress.current = false;
  }, [puzzle.id]);

  useEffect(() => {
    if (restoredProgress.current || !savedProgress) return;
    if (savedProgress.puzzleId !== puzzle.id) return;
    restoredProgress.current = true;
    setFoundIds(savedProgress.foundIds);
    setExtras(savedProgress.extras);
    setUsedHints(savedProgress.usedHints);
    setHintedId(savedProgress.hintedId);
  }, [savedProgress, puzzle.id]);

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

    const result = resolvePath(puzzle, path, foundSet, extraSet);
    window.clearTimeout(flashTimer.current);
    setMissPath([]);
    setExtraPath([]);

    if (result.kind === "theme") {
      setFoundIds((ids) =>
        ids.includes(result.word.id) ? ids : [...ids, result.word.id],
      );
      setHintedId((id) => (id === result.word.id ? null : id));
      setLastWord(result.word.word);
      setBanner("found");
      notice(
        "found",
        result.word.isSpangram ? `Spangram · ${result.word.word}` : result.word.word,
      );
      return;
    }
    if (result.kind === "already-found") {
      setLastWord(result.word.word);
      setBanner("found");
      notice("found", "Already found");
      return;
    }
    if (result.kind === "extra") {
      setExtras((words) => (words.includes(result.played) ? words : [...words, result.played]));
      setLastWord(result.played);
      setBanner("extra");
      setExtraPath(path);
      notice("extra", `Extra · ${result.played}`);
      flashTimer.current = window.setTimeout(() => setExtraPath([]), 700);
      return;
    }
    if (result.kind === "already-extra") {
      setLastWord(result.played);
      setBanner("extra");
      setExtraPath(path);
      notice("extra", "Already counted");
      flashTimer.current = window.setTimeout(() => setExtraPath([]), 500);
      return;
    }
    if (result.kind === "miss") {
      setLastWord(result.played);
      setBanner("miss");
      setMissPath(path);
      notice("miss", result.played);
      flashTimer.current = window.setTimeout(() => setMissPath([]), 650);
      return;
    }
    setLastWord("");
    setBanner(hintedId ? "hint" : "idle");
  }

  function reset() {
    pathRef.current = [];
    setFoundIds([]);
    setCurrentPath([]);
    setHintedId(null);
    setUsedHints(0);
    setLastWord("");
    setBanner("idle");
    setMissPath([]);
    setExtraPath([]);
    setExtras([]);
    clearProgress();
    window.clearTimeout(flashTimer.current);
  }

  function hint() {
    const next = remaining[0];
    if (!next) {
      toast.success("Board complete");
      return;
    }
    if (hintedId) {
      toast("Hint already showing");
      return;
    }
    if (charge.available <= 0) {
      const need = charge.wordsPerHint - charge.remainder;
      toast(
        `${charge.remainder}/${charge.wordsPerHint} extras · find ${need} more to unlock a hint`,
      );
      return;
    }
    setUsedHints((n) => n + 1);
    setHintedId(next.id);
    setLastWord("HINT");
    setBanner("hint");
    notice("hint", "Hinted letters circled");
  }

  function reveal() {
    pathRef.current = [];
    setFoundIds(puzzle.words.map((word) => word.id));
    setCurrentPath([]);
    setHintedId(null);
    setLastWord("REVEALED");
    setBanner("found");
    setMissPath([]);
    setExtraPath([]);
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
          <Link
            href="/admin"
            className="rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-on-accent"
          >
            Create
          </Link>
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

        <p
          data-tone={
            complete && !liveWord ? "found" : bannerWord ? bannerTone : "idle"
          }
          className="mt-4 min-h-7 text-center text-sm font-semibold tracking-[0.28em] text-muted data-[tone=guess]:text-preview data-[tone=found]:text-strand-found data-[tone=hint]:text-hint data-[tone=miss]:text-miss data-[tone=extra]:text-extra"
        >
          {liveWord || lastWord || (complete ? "NICE" : "\u00a0")}
        </p>

        <Board
          letters={puzzle.letters}
          found={found}
          hinted={hinted}
          currentPath={currentPath}
          missPath={missPath}
          extraPath={extraPath}
          onCell={onCell}
          onRelease={onRelease}
        />

        <div className="mt-5 flex items-center justify-center gap-3">
          <div
            className="flex items-center gap-2"
            role="img"
            aria-label={`${found.length} of ${puzzle.words.length} words found${hinted ? ", one hinted" : ""}`}
          >
            {puzzle.words.map((word) => (
              <span
                key={word.id}
                data-state={
                  foundSet.has(word.id)
                    ? word.isSpangram
                      ? "spangram"
                      : "found"
                    : word.id === hintedId
                      ? "hinted"
                      : "locked"
                }
                className="size-3 rounded-full bg-faint/55 ring-2 ring-transparent data-[state=found]:bg-strand data-[state=found]:ring-strand data-[state=spangram]:bg-strand-found data-[state=spangram]:ring-strand-found data-[state=hinted]:bg-hint/30 data-[state=hinted]:ring-hint data-[state=hinted]:animate-pulse"
                title={
                  foundSet.has(word.id)
                    ? word.word
                    : word.id === hintedId
                      ? "Hinted"
                      : "Locked"
                }
              />
            ))}
          </div>
          <span className="text-sm tabular-nums text-muted">
            {found.length}/{puzzle.words.length}
          </span>
        </div>

        <ColorKey extras={extras.length} wordsPerHint={puzzle.wordsPerHint} />

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <HintButton charge={charge} onClick={hint} />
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
            word. Real words that are not on the theme list are extras: they fill the
            Hint meter. {puzzle.wordsPerHint} extras unlock one hint.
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
              <li>Find every theme word on the board.</li>
              <li>Other letters are decoys — only theme words count.</li>
              <li>The spangram is the long word that captures the theme.</li>
              <li>Backtrack by returning to the previous letter.</li>
              <li>
                Find {puzzle.wordsPerHint} extra words (valid, but not theme words)
                to fill the Hint button and unlock a circled path.
              </li>
            </ul>
            <p className="mt-4 text-sm text-faint">
              Theme words:{" "}
              {puzzle.words
                .filter((word) => !word.isSpangram)
                .map((word) => word.word)
                .join(", ")}
              , and the spangram{" "}
              {puzzle.words.find((word) => word.isSpangram)?.word ?? "—"}.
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

function ColorKey({
  extras,
  wordsPerHint,
}: {
  extras: number;
  wordsPerHint: number;
}) {
  const items = [
    { tone: "found", label: "Theme" },
    { tone: "spangram", label: "Spangram" },
    { tone: "extra", label: "Extra" },
    { tone: "hint", label: "Hint" },
    { tone: "miss", label: "Not a word" },
  ] as const;

  return (
    <div className="mx-auto mt-4 flex max-w-sm flex-col items-center gap-2">
      <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-[0.7rem] text-muted">
        {items.map((item) => (
          <li key={item.tone} className="inline-flex items-center gap-1.5">
            <span
              data-tone={item.tone}
              className="size-2.5 rounded-full bg-faint data-[tone=found]:bg-strand data-[tone=spangram]:bg-strand-found data-[tone=extra]:bg-extra data-[tone=hint]:bg-hint data-[tone=miss]:bg-miss"
            />
            {item.label}
          </li>
        ))}
      </ul>
      <p className="text-[0.7rem] text-faint">
        {extras === 1 ? "1 extra" : `${extras} extras`} · {wordsPerHint} unlock a
        hint
      </p>
    </div>
  );
}

function notice(kind: "found" | "hint" | "miss" | "extra" | "info", message: string) {
  const color =
    kind === "found"
      ? "var(--strand-found)"
      : kind === "hint"
        ? "var(--hint)"
        : kind === "miss"
          ? "var(--miss)"
          : kind === "extra"
            ? "var(--extra)"
            : "var(--foreground)";
  toast(message, {
    style: {
      background: "var(--surface-raised)",
      color,
      border: `1px solid ${color}`,
      fontFamily: "var(--font-sans)",
    },
  });
}

function HintButton({
  charge,
  onClick,
}: {
  charge: ReturnType<typeof hintCharge>;
  onClick: () => void;
}) {
  const ready = charge.available > 0;
  const percent = Math.round(charge.progress * 100);
  const label = ready
    ? `Hint ready, ${charge.available} available`
    : `Hint ${percent}% · ${charge.remainder} of ${charge.wordsPerHint} extras`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      data-ready={ready ? "true" : undefined}
      className="relative inline-flex overflow-hidden rounded-full bg-surface px-4 py-2 text-sm font-medium text-foreground ring-1 ring-border data-[ready=true]:text-background data-[ready=true]:ring-hint"
    >
      <span
        aria-hidden
        className="absolute inset-0 origin-left bg-hint/35 transition-transform duration-200 ease-out data-[ready=true]:bg-hint"
        data-ready={ready ? "true" : undefined}
        style={{ transform: `scaleX(${charge.progress})` }}
      />
      <span className="relative inline-flex items-center gap-1.5">
        Hint
        <span
          data-ready={ready ? "true" : undefined}
          className="tabular-nums text-xs text-muted data-[ready=true]:text-background/80"
        >
          {ready ? charge.available : `${percent}%`}
        </span>
      </span>
    </button>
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
