"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import {
  Check,
  HelpCircle,
  Lightbulb,
  MessageCircle,
  Plus,
  RotateCcw,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { Board } from "@/components/strands/Board";
import { wordFromPath } from "@/lib/strands/grid";
import { hintCharge } from "@/lib/strands/hints";
import { notify } from "@/lib/strands/notify";
import { usePlayerStore } from "@/lib/strands/stores/player-store";
import type { Puzzle } from "@/lib/strands/types";

export function StrandsGame({ puzzle }: { puzzle: Puzzle }) {
  const {
    foundIds,
    currentPath,
    hintedId,
    usedHints,
    helpOpen,
    difficulty,
    lastWord,
    banner,
    missPath,
    extraPath,
    extras,
    setHelpOpen,
    setDifficulty,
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
      difficulty: state.difficulty,
      lastWord: state.lastWord,
      banner: state.banner,
      missPath: state.missPath,
      extraPath: state.extraPath,
      extras: state.extras,
      setHelpOpen: state.setHelpOpen,
      setDifficulty: state.setDifficulty,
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
          <Link href="/archive" className="hover:text-foreground">
            Archive
          </Link>
          <button type="button" aria-label="Help" onClick={() => setHelpOpen(true)}>
            <HelpCircle className="size-5" />
          </button>
          <Link href="/settings" aria-label="Settings" className="hover:text-foreground">
            <Settings className="size-5" />
          </Link>
          <button
            type="button"
            aria-label="Feedback"
            onClick={() => notify("info", "Feedback is not in this POC")}
          >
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

        <PlayedWord
          word={liveWord || lastWord || (complete ? "NICE" : "")}
          tone={complete && !liveWord ? "found" : bannerWord ? bannerTone : "idle"}
        />

        <Board
          letters={puzzle.letters}
          found={found}
          hinted={hinted}
          currentPath={currentPath}
          missPath={missPath}
          extraPath={extraPath}
          onCell={(index) => onCell(index, locked)}
          onRelease={() => onRelease(puzzle)}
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
                  foundSet.has(word.id) ? word.word : word.id === hintedId ? "Hinted" : "Locked"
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
          <HintButton charge={charge} onClick={() => hint(puzzle)} />
          <ChromeButton onClick={reset}>
            <RotateCcw className="size-3.5" />
            Reset
          </ChromeButton>
          <ChromeButton onClick={reset} emphasis>
            Play Another
          </ChromeButton>
          <ChromeButton onClick={() => reveal(puzzle)}>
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
                if (level !== "easy") notify("info", "Only the easy board is in this POC");
              }}
            >
              {level}
            </button>
          ))}
        </div>

        <section className="mt-10 text-muted">
          <h2 className="font-serif text-xl text-foreground">Strands: uncover the theme</h2>
          <p className="mt-2 max-w-prose text-sm leading-6">
            Drag through adjacent letters — including diagonals — to find every theme word. Real
            words that are not on the theme list are extras: they fill the Hint meter.{" "}
            {puzzle.wordsPerHint} extras unlock one hint.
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
                Find {puzzle.wordsPerHint} extra words (valid, but not theme words) to fill the Hint
                button and unlock a circled path.
              </li>
            </ul>
            <p className="mt-4 text-sm text-faint">
              Theme words: {themeWordList}, and the spangram {spangramWord}.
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

type PlayedTone = "found" | "hint" | "miss" | "extra" | "idle" | "guess";

function PlayedWord({ word, tone }: { word: string; tone: PlayedTone }) {
  const Icon =
    tone === "found"
      ? Check
      : tone === "miss"
        ? X
        : tone === "extra"
          ? Plus
          : tone === "hint"
            ? Lightbulb
            : null;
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
      {word && Icon ? <Icon className="size-4 shrink-0 stroke-[2.5]" aria-hidden /> : null}
    </p>
  );
}

const COLOR_KEY_ITEMS = [
  { tone: "found", label: "Theme" },
  { tone: "spangram", label: "Spangram" },
  { tone: "extra", label: "Extra" },
  { tone: "hint", label: "Hint" },
  { tone: "miss", label: "Not a word" },
] as const;

function ColorKey({ extras, wordsPerHint }: { extras: number; wordsPerHint: number }) {
  return (
    <div className="mx-auto mt-4 flex max-w-sm flex-col items-center gap-2">
      <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-[0.7rem] text-muted">
        {COLOR_KEY_ITEMS.map((item) => (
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
        {extras === 1 ? "1 extra" : `${extras} extras`} · {wordsPerHint} unlock a hint
      </p>
    </div>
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
