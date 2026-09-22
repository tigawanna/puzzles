"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { CircleHelp, Eye, RotateCcw, Settings, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Board } from "@/components/strands/Board";
import { HowToPlayGuide } from "@/components/strands/HowToPlayGuide";
import { SettingsPanel } from "@/components/strands/SettingsPanel";
import { wordFromPath } from "@/lib/strands/grid";
import { hintCharge } from "@/lib/strands/hints";
import { usePlayerStore } from "@/lib/strands/stores/player-store";
import { COLS, rowCountForLetters, type Puzzle } from "@/lib/strands/types";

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
  const [showAllPaths, setShowAllPaths] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmReveal, setConfirmReveal] = useState(false);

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

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex shrink-0 items-center justify-between gap-2 px-4 py-2.5 md:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid grid-cols-2 gap-0.5" aria-hidden>
            <span className="size-1.5 rounded-full bg-foreground" />
            <span className="size-1.5 rounded-full bg-foreground" />
            <span className="size-1.5 rounded-full bg-foreground" />
            <span className="size-1.5 rounded-full bg-foreground" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Strands</span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {process.env.NODE_ENV !== "production" ? (
            <DevShowPathsButton
              active={showAllPaths}
              onHoldStart={() => setShowAllPaths(true)}
              onHoldEnd={() => setShowAllPaths(false)}
            />
          ) : null}
          <Link
            href="/admin"
            className="shrink-0 rounded-full bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent"
          >
            Create Custom
          </Link>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col px-4">
        <div className="shrink-0 pt-1 text-center">
          <p className="text-[0.65rem] tracking-[0.18em] text-muted uppercase">Theme</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
            {puzzle.theme}
          </h1>
        </div>

        <PlayedWord
          word={liveWord || lastWord || (complete ? "NICE" : "")}
          tone={complete && !liveWord ? "found" : bannerWord ? bannerTone : "idle"}
        />

        <div className="relative mx-auto mt-1 flex min-h-0 w-full flex-1 items-center justify-center [container-type:size]">
          <div
            className="relative max-h-full"
            style={{
              width: `min(100cqw, calc(100cqh * ${COLS} / ${rowCountForLetters(puzzle.letters)}))`,
            }}
          >
            <Board
              letters={puzzle.letters}
              found={found}
              hinted={hinted}
              currentPath={currentPath}
              missPath={missPath}
              extraPath={extraPath}
              previewWords={showAllPaths ? puzzle.words : undefined}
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
        </div>
      </main>

      {complete ? null : (
        <footer className="shrink-0 border-t border-border px-4 py-2.5">
          <div className="mx-auto flex w-full max-w-md items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Settings"
              className="rounded-full p-2 text-muted hover:text-foreground"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings className="size-5" />
            </button>

            <div className="flex min-w-0 items-center gap-2">
              <div
                className="flex items-center gap-1.5"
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
                    className="size-2.5 rounded-full bg-faint/55 ring-2 ring-transparent data-[state=found]:bg-strand data-[state=found]:ring-strand data-[state=spangram]:bg-strand-found data-[state=spangram]:ring-strand-found data-[state=hinted]:bg-hint/30 data-[state=hinted]:ring-hint data-[state=hinted]:animate-pulse"
                    title={
                      foundSet.has(word.id) ? word.word : word.id === hintedId ? "Hinted" : "Locked"
                    }
                  />
                ))}
              </div>
              <span className="text-xs tabular-nums text-muted">
                {found.length}/{puzzle.words.length}
              </span>
              <HintButton charge={charge} onClick={() => hint(puzzle)} />
            </div>

            <button
              type="button"
              aria-label="How to play"
              className="rounded-full p-2 text-muted hover:text-foreground"
              onClick={() => setHelpOpen(true)}
            >
              <CircleHelp className="size-5" />
            </button>
          </div>
        </footer>
      )}

      <Dialog
        open={settingsOpen}
        onClose={(open) => {
          setSettingsOpen(open);
          if (!open) setConfirmReveal(false);
        }}
        className="relative z-50"
      >
        <div className="fixed inset-0 bg-background/70" aria-hidden />
        <div className="fixed inset-0 flex items-end justify-center p-4 sm:items-center">
          <DialogPanel className="w-full max-w-md rounded-3xl bg-surface p-6 ring-1 ring-border">
            <div className="flex items-start justify-between gap-3">
              <DialogTitle className="text-xl font-semibold text-foreground">Settings</DialogTitle>
              <button
                type="button"
                aria-label="Close"
                className="shrink-0 rounded-full p-1.5 text-muted hover:bg-background hover:text-foreground"
                onClick={() => {
                  setSettingsOpen(false);
                  setConfirmReveal(false);
                }}
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-5">
              {confirmReveal ? (
                <div>
                  <p className="text-sm text-muted">Reveal every word on the board?</p>
                  <div className="mt-4 flex justify-end gap-2">
                    <ChromeButton onClick={() => setConfirmReveal(false)}>Cancel</ChromeButton>
                    <ChromeButton
                      emphasis
                      onClick={() => {
                        setConfirmReveal(false);
                        setSettingsOpen(false);
                        reveal(puzzle);
                      }}
                    >
                      Reveal
                    </ChromeButton>
                  </div>
                </div>
              ) : (
                <>
                  <SettingsPanel />
                  <div className="mt-4 flex justify-end">
                    <ChromeButton onClick={() => setConfirmReveal(true)}>
                      <Sparkles className="size-3.5" />
                      Reveal
                    </ChromeButton>
                  </div>
                </>
              )}
            </div>
          </DialogPanel>
        </div>
      </Dialog>

      <Dialog open={helpOpen} onClose={setHelpOpen} className="relative z-50">
        <div className="fixed inset-0 bg-background/70" aria-hidden />
        <div className="fixed inset-0 flex items-end justify-center p-4 sm:items-center">
          <DialogPanel className="w-full max-w-md rounded-3xl bg-surface p-6 ring-1 ring-border">
            <div className="flex items-start justify-between gap-3">
              <div>
                <DialogTitle className="text-xl font-semibold text-foreground">
                  How to play
                </DialogTitle>
                <p className="mt-1 text-sm text-muted">
                  Find every theme word, then the spangram that ties them together.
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
            <HowToPlayGuide />
            <div className="mt-6 flex justify-end border-t border-border pt-4">
              <ChromeButton onClick={reset}>
                <RotateCcw className="size-3.5" />
                Restart
              </ChromeButton>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
}

type PlayedTone = "found" | "hint" | "miss" | "extra" | "idle" | "guess";

function DevShowPathsButton({
  active,
  onHoldStart,
  onHoldEnd,
}: {
  active: boolean;
  onHoldStart: () => void;
  onHoldEnd: () => void;
}) {
  return (
    <button
      type="button"
      aria-label="Hold to show all word paths"
      data-active={active ? "true" : undefined}
      className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1.5 text-xs font-semibold text-muted ring-1 ring-border select-none touch-none data-[active=true]:bg-hint data-[active=true]:text-background data-[active=true]:ring-hint"
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        event.preventDefault();
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* ignore */
        }
        onHoldStart();
      }}
      onPointerUp={onHoldEnd}
      onPointerCancel={onHoldEnd}
      onLostPointerCapture={onHoldEnd}
    >
      <Eye className="size-3.5" />
      Paths
    </button>
  );
}

function PlayedWord({ word, tone }: { word: string; tone: PlayedTone }) {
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
      className="mt-2 flex min-h-9 shrink-0 items-center justify-center gap-2 text-xl font-semibold tracking-[0.28em] text-muted data-[tone=guess]:text-preview data-[tone=found]:text-found-ink data-[tone=hint]:text-hint data-[tone=miss]:text-miss-ink data-[tone=extra]:text-extra-ink"
    >
      <span>{word || "\u00a0"}</span>
      {word && tone === "extra" ? (
        <span className="text-[0.65rem] font-semibold tracking-[0.16em] uppercase">extra</span>
      ) : null}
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
      className="relative inline-flex overflow-hidden rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-foreground ring-1 ring-border data-[ready=true]:text-background data-[ready=true]:ring-hint"
    >
      <span
        aria-hidden
        className="absolute inset-0 origin-left bg-hint/35 transition-transform duration-200 ease-out data-[ready=true]:bg-hint"
        data-ready={ready ? "true" : undefined}
        style={{ transform: `scaleX(${charge.progress})` }}
      />
      <span className="relative inline-flex items-center gap-1.5">
        <span className="font-semibold tracking-[0.12em] uppercase">Hint</span>
        <span
          data-ready={ready ? "true" : undefined}
          className="tabular-nums text-xs font-medium tracking-normal text-muted data-[ready=true]:text-background/80"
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
