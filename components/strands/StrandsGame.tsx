"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { CircleHelp, Eye, RotateCcw, Settings, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { Board } from "@/components/strands/Board";
import { HintFlight } from "@/components/strands/HintFlight";
import { HowToPlayGuide } from "@/components/strands/HowToPlayGuide";
import { SettingsPanel } from "@/components/strands/SettingsPanel";
import { wordFromPath } from "@/lib/strands/grid";
import { hintCharge } from "@/lib/strands/hints";
import { prefersReducedMotion } from "@/lib/strands/motion";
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
    shakePath,
    feedback,
    hintFlight,
    freshIds,
    extras,
    setHelpOpen,
    onCell,
    onRelease,
    reset,
    hint,
    reveal,
    clearFlashPaths,
    clearHintFlight,
    clearFresh,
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
      shakePath: state.shakePath,
      feedback: state.feedback,
      hintFlight: state.hintFlight,
      freshIds: state.freshIds,
      extras: state.extras,
      setHelpOpen: state.setHelpOpen,
      onCell: state.onCell,
      onRelease: state.onRelease,
      reset: state.reset,
      hint: state.hint,
      reveal: state.reveal,
      clearFlashPaths: state.clearFlashPaths,
      clearHintFlight: state.clearHintFlight,
      clearFresh: state.clearFresh,
    })),
  );

  const flashTimer = useRef<number>(0);
  const [hintPulse, setHintPulse] = useState(false);
  const [showAllPaths, setShowAllPaths] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmReveal, setConfirmReveal] = useState(false);
  const [linePhase, setLinePhase] = useState<"letters" | "reason" | "rest">("rest");
  const [seenFeedback, setSeenFeedback] = useState(0);
  const [lifted, setLifted] = useState(0);
  const [seenHint, setSeenHint] = useState(0);

  const foundSet = useMemo(() => new Set(foundIds), [foundIds]);
  const found = useMemo(
    () => puzzle.words.filter((word) => foundSet.has(word.id)),
    [foundSet, puzzle.words],
  );
  const locked = useMemo(() => new Set(found.flatMap((word) => word.path)), [found]);
  const hinted = puzzle.words.find((word) => word.id === hintedId);
  const charge = hintCharge(extras.length, usedHints, puzzle.wordsPerHint);
  const liveWord = currentPath.length > 0 ? wordFromPath(puzzle.letters, currentPath) : "";
  const complete = found.length === puzzle.words.length;
  const feedbackGen = feedback?.generation ?? 0;
  const hintGen = hintFlight?.generation ?? 0;

  if (feedbackGen !== seenFeedback) {
    setSeenFeedback(feedbackGen);
    if (!feedback) setLinePhase("rest");
    else if (!feedback.shake || prefersReducedMotion()) setLinePhase("reason");
    else setLinePhase("letters");
  }

  if (hintGen !== seenHint) {
    setSeenHint(hintGen);
    setLifted(0);
  }

  const shownPhase: typeof linePhase =
    feedbackGen !== seenFeedback
      ? !feedback
        ? "rest"
        : !feedback.shake || prefersReducedMotion()
          ? "reason"
          : "letters"
      : linePhase;

  const flying = Boolean(hintFlight && hinted);
  const hintRings =
    hinted && flying ? { ...hinted, path: hinted.path.slice(0, lifted) } : hinted;
  const hiddenCells = flying && hinted ? hinted.path.slice(0, lifted) : [];

  let lineWord = "";
  let lineTone: PlayedTone = "idle";
  let lineMotion: "shake" | "reason" | "lock" | "charge" | "unlock" | undefined;

  if (liveWord) {
    lineWord = liveWord;
    lineTone = "guess";
  } else if (feedback && shownPhase === "letters") {
    lineWord = feedback.played;
    lineTone = "guess";
    lineMotion = "shake";
  } else if (feedback && shownPhase === "reason") {
    lineWord = feedback.reason;
    lineTone = "miss";
    lineMotion = "reason";
  } else if (banner === "found" && lastWord) {
    lineWord = lastWord;
    lineTone = "found";
    if (freshIds.length > 0) lineMotion = "lock";
  } else if (banner === "extra" && lastWord) {
    const unlocked = extras.length > 0 && extras.length % puzzle.wordsPerHint === 0;
    lineWord = unlocked ? "Hint unlocked" : `Hint ${charge.remainder}/${charge.wordsPerHint}`;
    lineTone = "extra";
    lineMotion = unlocked ? "unlock" : "charge";
  } else if (hinted) {
    lineWord = "Hint unlocked";
    lineTone = "hint";
  } else if (complete) {
    lineWord = "NICE";
    lineTone = "found";
    if (freshIds.length > 0) lineMotion = "lock";
  }

  useEffect(() => {
    return () => window.clearTimeout(flashTimer.current);
  }, []);

  useEffect(() => {
    if (missPath.length === 0 && extraPath.length === 0 && shakePath.length === 0) return;
    window.clearTimeout(flashTimer.current);
    const delay = extraPath.length > 0 ? 700 : 650;
    flashTimer.current = window.setTimeout(() => clearFlashPaths(), delay);
  }, [missPath, extraPath, shakePath, clearFlashPaths]);

  useEffect(() => {
    if (banner !== "extra") return;
    const unlocked = extras.length > 0 && extras.length % puzzle.wordsPerHint === 0;
    if (!unlocked) return;
    setHintPulse(true);
    const timer = window.setTimeout(() => setHintPulse(false), 460);
    return () => window.clearTimeout(timer);
  }, [banner, extras.length, puzzle.wordsPerHint]);

  useEffect(() => {
    if (!feedback) return;
    if (!feedback.shake || prefersReducedMotion()) {
      const timer = window.setTimeout(() => setLinePhase("rest"), 900);
      return () => window.clearTimeout(timer);
    }
    const toReason = window.setTimeout(() => setLinePhase("reason"), 400);
    const toRest = window.setTimeout(() => setLinePhase("rest"), 1300);
    return () => {
      window.clearTimeout(toReason);
      window.clearTimeout(toRest);
    };
  }, [feedback]);

  useEffect(() => {
    if (freshIds.length === 0) return;
    const timer = window.setTimeout(() => clearFresh(), 720);
    return () => window.clearTimeout(timer);
  }, [freshIds, clearFresh]);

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
          word={lineWord}
          tone={lineTone}
          motion={lineMotion}
          slots={null}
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
              hinted={hintRings}
              currentPath={currentPath}
              missPath={missPath}
              extraPath={extraPath}
              shakePath={shakePath}
              shakeGeneration={feedbackGen}
              freshIds={freshIds}
              hiddenCells={hiddenCells}
              previewWords={showAllPaths ? puzzle.words : undefined}
              disabled={complete}
              onCell={(index) => onCell(index, locked)}
              onRelease={() => onRelease(puzzle)}
            />
            <HintFlight
              word={flying && hinted ? hinted : null}
              generation={hintGen}
              onLift={(count) => setLifted((current) => Math.max(current, count))}
              onLand={() => undefined}
              onDone={clearHintFlight}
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
              <HintButton charge={charge} pulse={hintPulse} onClick={() => hint(puzzle)} />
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

function PlayedWord({
  word,
  tone,
  motion,
  slots,
}: {
  word: string;
  tone: PlayedTone;
  motion?: "shake" | "reason" | "lock" | "charge" | "unlock";
  slots: { chars: string; revealed: number } | null;
}) {
  const scored = motion === "charge" || motion === "unlock";

  const announcement =
    motion === "reason"
      ? word
      : tone === "found" && word
        ? `${word}, theme word`
        : tone === "extra" && word
          ? word.replace("/", " of ")
          : tone === "hint" && word && !slots
            ? word
            : "";

  return (
    <>
      <p
        data-played-word
        data-tone={tone}
        data-motion={scored ? undefined : motion}
        aria-hidden={motion === "shake" ? true : undefined}
        className={`mt-2 flex min-h-9 shrink-0 items-center justify-center gap-2 font-semibold text-muted data-[tone=guess]:text-preview data-[tone=found]:text-found-ink data-[tone=hint]:text-hint data-[tone=miss]:text-miss-ink data-[tone=extra]:text-extra-ink ${word.startsWith("Hint ") ? "text-[1.05rem] tracking-[0.04em]" : "text-xl tracking-[0.28em]"}`}
      >
        {slots ? (
          <span className="inline-flex">
            {slots.chars.split("").map((char, index) => (
              <span
                key={`${slots.chars}-${index}`}
                data-slot={index}
                className="inline-block min-w-[1ch] text-center"
                style={{ opacity: index < slots.revealed ? 1 : 0 }}
              >
                {char}
              </span>
            ))}
          </span>
        ) : (
          <span key={scored ? word : "line"} data-motion={scored ? motion : undefined}>
            {word || "\u00a0"}
          </span>
        )}
      </p>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </>
  );
}

function HintButton({
  charge,
  pulse,
  onClick,
}: {
  charge: ReturnType<typeof hintCharge>;
  pulse: boolean;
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
      data-motion={pulse ? "ready" : undefined}
      className="relative inline-flex overflow-hidden rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-foreground ring-1 ring-border data-[ready=true]:text-background data-[ready=true]:ring-hint"
    >
      <span
        aria-hidden
        className="hint-fill absolute inset-0 origin-left bg-hint/35 data-[ready=true]:bg-hint"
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
