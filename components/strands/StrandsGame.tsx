"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { Check, CircleHelp, Layers, Lightbulb, RotateCcw, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { Board } from "@/components/strands/Board";
import { ThemeToggle } from "@/components/strands/ThemeToggle";
import { wordFromPath } from "@/lib/strands/grid";
import { hintCharge } from "@/lib/strands/hints";
import { usePlayerStore } from "@/lib/strands/stores/player-store";
import type { Puzzle } from "@/lib/strands/types";

export function StrandsGame({ puzzle }: { puzzle: Puzzle }) {
  const {
    foundIds,
    currentPath,
    hintedId,
    usedHints,
    helpOpen,
    lastWord,
    banner,
    missPath,
    extraPath,
    extras,
    setHelpOpen,
    onCell,
    onRelease,
    reset,
    hint,
    reveal,
    clearFlashPaths,
  } = usePlayerStore(
    useShallow((state) => ({
      foundIds: state.foundIds,
      currentPath: state.currentPath,
      hintedId: state.hintedId,
      usedHints: state.usedHints,
      helpOpen: state.helpOpen,
      lastWord: state.lastWord,
      banner: state.banner,
      missPath: state.missPath,
      extraPath: state.extraPath,
      extras: state.extras,
      setHelpOpen: state.setHelpOpen,
      onCell: state.onCell,
      onRelease: state.onRelease,
      reset: state.reset,
      hint: state.hint,
      reveal: state.reveal,
      clearFlashPaths: state.clearFlashPaths,
    })),
  );

  const flashTimer = useRef<number>(0);

  const foundSet = useMemo(() => new Set(foundIds), [foundIds]);
  const found = useMemo(
    () => puzzle.words.filter((word) => foundSet.has(word.id)),
    [foundSet, puzzle.words],
  );
  const locked = useMemo(() => new Set(found.flatMap((word) => word.path)), [found]);
  const hinted = puzzle.words.find((word) => word.id === hintedId);
  const charge = hintCharge(extras.length, usedHints, puzzle.wordsPerHint);
  const liveWord = currentPath.length > 0 ? wordFromPath(puzzle.letters, currentPath) : "";
  const bannerWord = liveWord || lastWord;
  const bannerTone = liveWord ? "guess" : banner;
  const complete = found.length === puzzle.words.length;

  useEffect(() => {
    return () => window.clearTimeout(flashTimer.current);
  }, []);

  useEffect(() => {
    if (missPath.length === 0 && extraPath.length === 0) return;
    window.clearTimeout(flashTimer.current);
    const delay = extraPath.length > 0 ? 700 : 650;
    flashTimer.current = window.setTimeout(() => clearFlashPaths(), delay);
  }, [missPath, extraPath, clearFlashPaths]);

  const themeWordList = useMemo(() => {
    const words: string[] = [];
    for (const word of puzzle.words) {
      if (!word.isSpangram) words.push(word.word);
    }
    return words.join(", ");
  }, [puzzle.words]);
  const spangramWord = useMemo(
    () => puzzle.words.find((word) => word.isSpangram)?.word ?? "—",
    [puzzle.words],
  );

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between gap-2 px-4 py-3 md:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid grid-cols-2 gap-0.5" aria-hidden>
            <span className="size-1.5 rounded-full bg-foreground" />
            <span className="size-1.5 rounded-full bg-foreground" />
            <span className="size-1.5 rounded-full bg-foreground" />
            <span className="size-1.5 rounded-full bg-foreground" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Strands</span>
        </div>
        <div className="flex shrink-0 items-center gap-1 overflow-x-auto">
          <Link
            href="/admin"
            className="rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent"
          >
            Create
          </Link>
          <Link
            href="/archive"
            aria-label="All puzzles"
            className="hidden rounded-full bg-surface p-2 text-muted ring-1 ring-border hover:text-foreground"
          >
            <Layers className="size-4" />
          </Link>
          <ThemeToggle iconOnly />
          <button
            type="button"
            aria-label="How to play"
            className="rounded-full bg-surface p-2 text-muted ring-1 ring-border hover:text-foreground"
            onClick={() => setHelpOpen(true)}
          >
            <CircleHelp className="size-4" />
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pb-8">
        <div className="pt-2 text-center">
          <p className="text-xs tracking-[0.18em] text-muted uppercase">Theme</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
            {puzzle.theme}
          </h1>
        </div>

        <PlayedWord
          word={liveWord || lastWord || (complete ? "NICE" : "")}
          tone={complete && !liveWord ? "found" : bannerWord ? bannerTone : "idle"}
        />

        <div className="relative mx-auto w-full max-w-88">
          <Board
            letters={puzzle.letters}
            found={found}
            hinted={hinted}
            currentPath={currentPath}
            missPath={missPath}
            extraPath={extraPath}
            disabled={complete}
            onCell={(index) => onCell(index, locked)}
            onRelease={() => onRelease(puzzle)}
          />
          {complete ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <button
                type="button"
                className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent shadow-lg ring-1 ring-accent"
                onClick={reset}
              >
                <RotateCcw className="size-4" />
                Play again
              </button>
            </div>
          ) : null}
        </div>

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
                  foundSet.has(word.id) ? word.word : word.id === hintedId ? "Hinted" : "Locked"
                }
              />
            ))}
          </div>
          <span className="text-sm tabular-nums text-muted">
            {found.length}/{puzzle.words.length}
          </span>
        </div>

        {complete ? null : (
          <>
            <div className="mt-5 flex justify-center">
              <HintButton charge={charge} onClick={() => hint(puzzle)} />
            </div>
            <p className="mt-3 text-center text-xs text-faint">
              {extras.length === 1 ? "1 extra word found" : `${extras.length} extra words found`} ·{" "}
              {puzzle.wordsPerHint} extras unlock a hint
            </p>
          </>
        )}
      </main>

      <Dialog open={helpOpen} onClose={setHelpOpen} className="relative z-50">
        <div className="fixed inset-0 bg-background/70" aria-hidden />
        <div className="fixed inset-0 flex items-end justify-center p-4 sm:items-center">
          <DialogPanel className="w-full max-w-md rounded-3xl bg-surface p-6 ring-1 ring-border">
            <div>
              <DialogTitle className="text-xl font-semibold text-foreground">
                How to play
              </DialogTitle>
              <p className="mt-1 text-sm text-muted">
                Find every theme word, then the spangram that ties them together.
              </p>
            </div>
            <ul className="mt-5 space-y-2 text-sm leading-6 text-muted">
              <li>Drag a path of neighboring letters (8 directions).</li>
              <li>Find every theme word on the board.</li>
              <li>Extra words charge the hint button.</li>
              <li>The spangram is the long word that captures the theme.</li>
              <li>Backtrack by returning to the previous letter.</li>
            </ul>
            <p className="mt-4 text-sm text-faint">
              Theme words: {themeWordList}, and the spangram {spangramWord}.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <ChromeButton onClick={reset}>
                <RotateCcw className="size-3.5" />
                Restart
              </ChromeButton>
              <ChromeButton onClick={() => reveal(puzzle)}>
                <Sparkles className="size-3.5" />
                Reveal
              </ChromeButton>
              <ChromeButton onClick={() => setHelpOpen(false)} emphasis>
                Close
              </ChromeButton>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
}

type PlayedTone = "found" | "hint" | "miss" | "extra" | "idle" | "guess";

function PlayedWord({ word, tone }: { word: string; tone: PlayedTone }) {
  const Icon = tone === "found" ? Check : tone === "miss" ? X : tone === "hint" ? Lightbulb : null;
  const status =
    tone === "found"
      ? "theme word"
      : tone === "miss"
        ? "not a word"
        : tone === "extra"
          ? "extra word"
          : tone === "hint"
            ? "hint"
            : undefined;

  return (
    <p
      data-tone={tone}
      aria-live="polite"
      aria-label={word && status ? `${word}, ${status}` : undefined}
      className="mt-4 flex min-h-7 items-center justify-center gap-2 text-sm font-semibold tracking-[0.28em] text-muted data-[tone=guess]:text-preview data-[tone=found]:text-found-ink data-[tone=hint]:text-hint data-[tone=miss]:text-miss-ink data-[tone=extra]:text-extra-ink"
    >
      <span>{word || "\u00a0"}</span>
      {word && tone === "extra" ? (
        <span className="text-[0.65rem] font-semibold tracking-[0.16em] uppercase">extra</span>
      ) : null}
      {word && Icon ? <Icon className="size-4 shrink-0 stroke-[2.5]" aria-hidden /> : null}
    </p>
  );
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
