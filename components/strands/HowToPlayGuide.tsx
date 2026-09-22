"use client";

import { useEffect, useRef, useState } from "react";

const COLS = 4;
// S H O E
// P E A C
// · R T A
const LETTERS = "SHOEPEACXRTA";
const THEME_PATH = [4, 5, 6, 9]; // PEAR — stays off the opposite edge
const EXTRA_PATH = [7, 11, 10]; // CAT
const SPANGRAM_PATH = [0, 1, 2, 3]; // SHOE — left edge to right edge

type Step = {
  title: string;
  caption: string;
  path: number[];
  tone: "guess" | "found" | "extra" | "spangram";
  grow?: boolean;
};

const STEPS: Step[] = [
  {
    title: "Drag neighboring letters",
    caption: "Connect letters in any of 8 directions to spell a word.",
    path: THEME_PATH,
    tone: "guess",
    grow: true,
  },
  {
    title: "Theme words light up",
    caption: "Each theme word stays on the board as a colored strand.",
    path: THEME_PATH,
    tone: "found",
  },
  {
    title: "Extras charge hints",
    caption: "Non-theme words still count — they fill the Hint meter.",
    path: EXTRA_PATH,
    tone: "extra",
  },
  {
    title: "Find the spangram",
    caption: "It touches two opposite sides of the board.",
    path: SPANGRAM_PATH,
    tone: "spangram",
    grow: true,
  },
];

function centers(path: number[]) {
  return path.map((index) => {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    return `${col + 0.5} ${row + 0.5}`;
  });
}

const SWIPE_PX = 40;

export function HowToPlayGuide() {
  const [stepIndex, setStepIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(1);
  const [moves, setMoves] = useState(0);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const swipeAt = useRef(0);
  const step = STEPS[stepIndex] ?? STEPS[0];
  const shownPath = step.grow ? step.path.slice(0, visibleCount) : step.path;

  function goToStep(index: number) {
    const count = STEPS.length;
    setStepIndex(((index % count) + count) % count);
    setVisibleCount(1);
    setMoves((move) => move + 1);
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    pointer.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
    swipeAt.current = performance.now();
    goToStep(stepIndex + (dx < 0 ? 1 : -1));
  }

  useEffect(() => {
    if (!step.grow || step.path.length <= 1) return;
    const id = window.setInterval(() => {
      setVisibleCount((count) => {
        if (count >= step.path.length) {
          window.clearInterval(id);
          return count;
        }
        return count + 1;
      });
    }, 320);
    return () => window.clearInterval(id);
  }, [step]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setStepIndex((index) => (index + 1) % STEPS.length);
      setVisibleCount(1);
    }, 2800);
    return () => window.clearInterval(id);
  }, [moves]);

  const rows = Math.ceil(LETTERS.length / COLS);
  const word = shownPath
    .map((index) => LETTERS[index])
    .filter((letter) => letter && letter !== "X")
    .join("");

  return (
    <div
      className="mt-5 touch-pan-y"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        pointer.current = null;
      }}
    >
      <div className="rounded-2xl bg-background/60 px-4 pt-4 pb-3 ring-1 ring-border">
        <p
          data-tone={step.tone}
          className="min-h-7 text-center text-lg font-semibold tracking-[0.28em] text-preview data-[tone=found]:text-found-ink data-[tone=extra]:text-extra-ink data-[tone=spangram]:text-found-ink"
          aria-live="polite"
        >
          {word || "\u00a0"}
        </p>

        <div className="relative mx-auto mt-3 w-46" style={{ aspectRatio: `${COLS} / ${rows}` }}>
          <svg
            viewBox={`0 0 ${COLS} ${rows}`}
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden
          >
            {shownPath.length > 0 ? (
              <g
                data-tone={step.tone}
                className="fill-strand-path stroke-strand-path data-[tone=found]:fill-strand data-[tone=found]:stroke-strand data-[tone=extra]:fill-extra/70 data-[tone=extra]:stroke-extra/70 data-[tone=spangram]:fill-strand-found data-[tone=spangram]:stroke-strand-found"
              >
                <polyline
                  points={centers(shownPath).join(" ")}
                  className="fill-none"
                  strokeWidth={0.48}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {shownPath.map((index) => (
                  <circle
                    key={index}
                    cx={(index % COLS) + 0.5}
                    cy={Math.floor(index / COLS) + 0.5}
                    r={0.24}
                    className="stroke-none"
                  />
                ))}
              </g>
            ) : null}
          </svg>

          <div
            className="relative grid h-full"
            style={{
              gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: LETTERS.length }, (_, index) => {
              const onPath = shownPath.includes(index);
              return (
                <span
                  key={index}
                  data-on={onPath ? "true" : undefined}
                  data-tone={onPath ? step.tone : "idle"}
                  className="flex items-center justify-center text-base font-semibold tracking-wide text-muted data-[on=true]:text-foreground data-[tone=extra]:text-foreground data-[tone=spangram]:text-foreground"
                >
                  {LETTERS[index] === "X" ? "" : LETTERS[index]}
                </span>
              );
            })}
          </div>
        </div>

        {step.tone === "extra" ? (
          <div className="mx-auto mt-3 flex max-w-46 items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-faint/40">
              <div className="h-full w-[70%] rounded-full bg-hint transition-all duration-500" />
            </div>
            <span className="text-[0.65rem] font-semibold tracking-wide text-hint uppercase">
              Hint
            </span>
          </div>
        ) : (
          <div className="mt-3 h-1.5" aria-hidden />
        )}
      </div>

      <div className="mt-4 text-center">
        <p className="text-sm font-semibold text-foreground">{step.title}</p>
        <p className="mt-1 text-sm leading-5 text-muted">{step.caption}</p>
      </div>

      <div
        className="mt-4 flex items-center justify-center gap-1.5"
        role="tablist"
        aria-label="How to play steps"
      >
        {STEPS.map((item, index) => (
          <button
            key={item.title}
            type="button"
            role="tab"
            aria-selected={index === stepIndex}
            aria-label={`Step ${index + 1}: ${item.title}`}
            className="size-2 rounded-full bg-faint/55 transition-colors data-[active=true]:bg-foreground"
            data-active={index === stepIndex ? "true" : undefined}
            onClick={() => {
              if (performance.now() - swipeAt.current < 400) return;
              goToStep(index);
            }}
          />
        ))}
      </div>
    </div>
  );
}
