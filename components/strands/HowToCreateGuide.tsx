"use client";

import { BookOpen, PaintBucket, RotateCcw, Shuffle, X } from "lucide-react";
import { useEffect, useState } from "react";

const COLS = 4;
const toolButtonClass =
  "inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-2 text-sm text-muted ring-1 ring-inset ring-border";

type StepMeta = {
  title: string;
  caption: string;
};

const STEPS: StepMeta[] = [
  {
    title: "Theme and words",
    caption: "Type a theme, then add words. Short words warn you; special characters are ignored.",
  },
  {
    title: "Fitting the grid",
    caption: "Each new word reshuffles up to three times. If it still won’t fit, you’ll get an error.",
  },
  {
    title: "Finish and publish",
    caption: "Fill leftovers, pick a spangram, then publish when the puzzle is ready.",
  },
];

type TypingBeat = {
  theme: string;
  words: string[];
  input: string;
  error: string | null;
  focused?: "theme" | "word";
  hint?: string;
};

/** Scripted typing: theme → valid word → short warning → junk chars stripped → valid word */
const TYPING_BEATS: TypingBeat[] = [
  { theme: "", words: [], input: "", error: null, focused: "theme" },
  { theme: "P", words: [], input: "", error: null, focused: "theme" },
  { theme: "PE", words: [], input: "", error: null, focused: "theme" },
  { theme: "PET", words: [], input: "", error: null, focused: "theme" },
  { theme: "PETS", words: [], input: "", error: null, focused: "theme" },
  { theme: "PETS", words: [], input: "", error: null, focused: "word" },
  { theme: "PETS", words: [], input: "P", error: null, focused: "word" },
  { theme: "PETS", words: [], input: "PE", error: null, focused: "word" },
  { theme: "PETS", words: [], input: "PEA", error: null, focused: "word" },
  { theme: "PETS", words: [], input: "PEAR", error: null, focused: "word" },
  { theme: "PETS", words: ["PEAR"], input: "", error: null, focused: "word" },
  { theme: "PETS", words: ["PEAR"], input: "H", error: null, focused: "word" },
  { theme: "PETS", words: ["PEAR"], input: "HI", error: null, focused: "word" },
  {
    theme: "PETS",
    words: ["PEAR"],
    input: "HI",
    error: "Words need at least 4 letters",
    focused: "word",
  },
  { theme: "PETS", words: ["PEAR"], input: "", error: null, focused: "word" },
  { theme: "PETS", words: ["PEAR"], input: "C", error: null, focused: "word" },
  { theme: "PETS", words: ["PEAR"], input: "CA", error: null, focused: "word" },
  { theme: "PETS", words: ["PEAR"], input: "CA@", error: null, focused: "word" },
  {
    theme: "PETS",
    words: ["PEAR"],
    input: "CA",
    error: null,
    focused: "word",
    hint: "Special characters are ignored",
  },
  { theme: "PETS", words: ["PEAR"], input: "CAT", error: null, focused: "word", hint: "Special characters are ignored" },
  { theme: "PETS", words: ["PEAR"], input: "CAT!", error: null, focused: "word" },
  {
    theme: "PETS",
    words: ["PEAR"],
    input: "CAT",
    error: null,
    focused: "word",
    hint: "Special characters are ignored",
  },
  {
    theme: "PETS",
    words: ["PEAR"],
    input: "CAT",
    error: "Words need at least 4 letters",
    focused: "word",
  },
  { theme: "PETS", words: ["PEAR"], input: "", error: null, focused: "word" },
  { theme: "PETS", words: ["PEAR"], input: "F", error: null, focused: "word" },
  { theme: "PETS", words: ["PEAR"], input: "FR", error: null, focused: "word" },
  { theme: "PETS", words: ["PEAR"], input: "FRO", error: null, focused: "word" },
  { theme: "PETS", words: ["PEAR"], input: "FROG", error: null, focused: "word" },
  { theme: "PETS", words: ["PEAR", "FROG"], input: "", error: null, focused: "word" },
];

type FitBeat = {
  letters: string;
  paths: number[][];
  attempt: number | null;
  status: "idle" | "trying" | "ok" | "fail";
  message: string | null;
  adding: string;
};

const FIT_LAYOUTS: { letters: string; paths: number[][] }[] = [
  {
    letters: "PEARFROG    ",
    paths: [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
    ],
  },
  {
    letters: "FROGPEAR    ",
    paths: [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
    ],
  },
  {
    letters: "PFEAROGR    ",
    paths: [
      [0, 4, 5, 6],
      [1, 2, 3, 7],
    ],
  },
];

const FIT_OK: FitBeat = {
  letters: "PEARFROGCAT ",
  paths: [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [8, 9, 10],
  ],
  attempt: null,
  status: "ok",
  message: "Fits — word placed",
  adding: "CAT",
};

const FIT_BEATS: FitBeat[] = [
  {
    ...FIT_LAYOUTS[0],
    attempt: 1,
    status: "trying",
    message: "Trying layout 1 of 3…",
    adding: "CAT",
  },
  {
    ...FIT_LAYOUTS[1],
    attempt: 2,
    status: "trying",
    message: "Trying layout 2 of 3…",
    adding: "CAT",
  },
  {
    ...FIT_LAYOUTS[2],
    attempt: 3,
    status: "trying",
    message: "Trying layout 3 of 3…",
    adding: "CAT",
  },
  FIT_OK,
  {
    letters: "PEARFROGCATX",
    paths: [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10],
    ],
    attempt: 1,
    status: "trying",
    message: "Trying layout 1 of 3…",
    adding: "ZEBRA",
  },
  {
    letters: "FROGPEARCATX",
    paths: [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10],
    ],
    attempt: 2,
    status: "trying",
    message: "Trying layout 2 of 3…",
    adding: "ZEBRA",
  },
  {
    letters: "PFEAROGCRATX",
    paths: [
      [0, 4, 5, 6],
      [1, 2, 3, 7],
      [8, 9, 10],
    ],
    attempt: 3,
    status: "trying",
    message: "Trying layout 3 of 3…",
    adding: "ZEBRA",
  },
  {
    letters: "PEARFROGCATX",
    paths: [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10],
    ],
    attempt: null,
    status: "fail",
    message: "Couldn't fit that word on the grid",
    adding: "ZEBRA",
  },
];

function centers(path: number[]) {
  return path.map((index) => {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    return `${col + 0.5} ${row + 0.5}`;
  });
}

function DemoBoard({
  letters,
  paths,
  dimmed,
}: {
  letters: string;
  paths: number[][];
  dimmed?: boolean;
}) {
  const padded = letters.padEnd(12, " ");
  const rows = 3;
  return (
    <div
      data-dimmed={dimmed ? "true" : undefined}
      className="relative mx-auto w-40 transition-opacity data-[dimmed=true]:opacity-50"
      style={{ aspectRatio: `${COLS} / ${rows}` }}
    >
      <svg
        viewBox={`0 0 ${COLS} ${rows}`}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden
      >
        {paths.map((path, pathIndex) => (
          <g key={pathIndex} className="fill-strand stroke-strand">
            <polyline
              points={centers(path).join(" ")}
              className="fill-none"
              strokeWidth={0.48}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {path.map((index) => (
              <circle
                key={index}
                cx={(index % COLS) + 0.5}
                cy={Math.floor(index / COLS) + 0.5}
                r={0.24}
                className="stroke-none"
              />
            ))}
          </g>
        ))}
      </svg>
      <div
        className="relative grid h-full"
        style={{
          gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: 12 }, (_, index) => {
          const letter = padded[index]?.trim() ?? "";
          const onPath = paths.some((path) => path.includes(index));
          return (
            <span
              key={index}
              data-on={onPath ? "true" : undefined}
              className="flex items-center justify-center text-sm font-semibold tracking-wide text-muted data-[on=true]:text-foreground"
            >
              {letter}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function TypingDemo({ beat }: { beat: number }) {
  const state = TYPING_BEATS[Math.min(beat, TYPING_BEATS.length - 1)] ?? TYPING_BEATS[0];
  return (
    <div className="pointer-events-none space-y-3" aria-hidden>
      <div
        data-focused={state.focused === "theme" ? "true" : undefined}
        className="rounded-2xl bg-surface px-4 py-3 ring-1 ring-inset ring-border data-[focused=true]:ring-2 data-[focused=true]:ring-preview"
      >
        <p className="min-h-6 text-base font-semibold text-foreground">
          {state.theme || <span className="font-semibold text-faint">Theme</span>}
          {state.focused === "theme" ? (
            <span className="ml-0.5 inline-block h-4 w-px animate-pulse bg-preview align-middle" />
          ) : null}
        </p>
      </div>

      {state.words.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {state.words.map((word) => (
            <span
              key={word}
              className="inline-flex items-center gap-1 rounded-lg bg-surface py-1 pl-3 pr-1.5 text-sm font-semibold tracking-wide text-foreground ring-1 ring-inset ring-border"
            >
              <span className="uppercase">{word}</span>
              <span className="rounded-sm p-1 text-faint">
                <X className="size-3.5" />
              </span>
            </span>
          ))}
        </div>
      ) : null}

      <div
        data-focused={state.focused === "word" ? "true" : undefined}
        data-error={state.error ? "true" : undefined}
        className="rounded-2xl bg-surface px-3 py-1.5 ring-1 ring-inset ring-border data-[error=true]:ring-miss data-[focused=true]:ring-2 data-[focused=true]:ring-preview data-[error=true]:data-[focused=true]:ring-miss"
      >
        <p className="min-h-6 py-2 text-base uppercase text-foreground">
          {state.input || (
            <span className="normal-case text-faint">Type a word, press Enter</span>
          )}
          {state.focused === "word" ? (
            <span className="ml-0.5 inline-block h-4 w-px animate-pulse bg-preview align-middle" />
          ) : null}
        </p>
      </div>
      {state.error ? <p className="text-xs text-miss">{state.error}</p> : null}
      {state.hint && !state.error ? <p className="text-xs text-faint">{state.hint}</p> : null}
    </div>
  );
}

function FitDemo({ beat }: { beat: number }) {
  const state = FIT_BEATS[Math.min(beat, FIT_BEATS.length - 1)] ?? FIT_BEATS[0];
  return (
    <div className="pointer-events-none space-y-3" aria-hidden>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold tracking-wide text-muted uppercase">Adding {state.adding}</span>
        {state.attempt != null ? (
          <span className="text-faint">Attempt {state.attempt}/3</span>
        ) : null}
      </div>
      <div className="rounded-2xl bg-background/60 px-3 py-4 ring-1 ring-border">
        <DemoBoard letters={state.letters} paths={state.paths} dimmed={state.status === "fail"} />
      </div>
      {state.message ? (
        <p
          data-status={state.status}
          className="rounded-xl px-3 py-2 text-center text-xs font-semibold data-[status=trying]:bg-background data-[status=trying]:text-muted data-[status=ok]:bg-found-5 data-[status=ok]:text-found-95 data-[status=fail]:bg-miss-5 data-[status=fail]:text-miss-95"
        >
          {state.message}
        </p>
      ) : null}
    </div>
  );
}

function PublishDemo() {
  return (
    <div className="pointer-events-none space-y-4" aria-hidden>
      <div className="flex flex-wrap justify-center gap-2">
        <span className={toolButtonClass}>
          <Shuffle className="size-4" />
          Rearrange
        </span>
        <span className={toolButtonClass}>
          <PaintBucket className="size-4" />
          Fill leftovers
        </span>
        <span className={toolButtonClass}>
          <BookOpen className="size-4" />
          Example
        </span>
        <span className={`${toolButtonClass} text-miss`}>
          <RotateCcw className="size-4" />
          Start over
        </span>
      </div>

      <div className="rounded-2xl bg-background/60 p-4 ring-1 ring-border">
        <p className="text-sm text-muted">Spangram</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {["PEAR", "FROG", "CATNIP"].map((word) => (
            <span
              key={word}
              data-active={word === "CATNIP" ? "true" : undefined}
              className="rounded-full bg-background px-3 py-1.5 text-xs font-semibold tracking-wide text-muted ring-1 ring-border data-[active=true]:bg-strand-found/20 data-[active=true]:text-foreground data-[active=true]:ring-strand-found"
            >
              {word}
            </span>
          ))}
        </div>
        <p className="mt-3 text-xs text-strand-found">Ready to publish</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-background px-4 py-2 text-sm ring-1 ring-border">
            Save draft
          </span>
          <span className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent">
            Publish
          </span>
        </div>
      </div>
    </div>
  );
}

export function HowToCreateGuide() {
  const [stepIndex, setStepIndex] = useState(0);
  const [beat, setBeat] = useState(0);
  const step = STEPS[stepIndex] ?? STEPS[0];

  useEffect(() => {
    setBeat(0);
  }, [stepIndex]);

  useEffect(() => {
    if (stepIndex === 2) return;
    const max = stepIndex === 0 ? TYPING_BEATS.length - 1 : FIT_BEATS.length - 1;
    if (beat >= max) return;
    const delay = stepIndex === 0 ? 480 : 1100;
    const id = window.setTimeout(() => setBeat((value) => value + 1), delay);
    return () => window.clearTimeout(id);
  }, [stepIndex, beat]);

  useEffect(() => {
    const durations = [TYPING_BEATS.length * 480 + 2200, FIT_BEATS.length * 1100 + 2200, 6500];
    const id = window.setTimeout(() => {
      setStepIndex((index) => (index + 1) % STEPS.length);
    }, durations[stepIndex] ?? 6000);
    return () => window.clearTimeout(id);
  }, [stepIndex]);

  return (
    <div className="mt-5">
      <div className="rounded-2xl bg-background/60 px-4 py-4 ring-1 ring-border">
        {stepIndex === 0 ? <TypingDemo beat={beat} /> : null}
        {stepIndex === 1 ? <FitDemo beat={beat} /> : null}
        {stepIndex === 2 ? <PublishDemo /> : null}
      </div>

      <div className="mt-4 text-center">
        <p className="text-sm font-semibold text-foreground">{step.title}</p>
        <p className="mt-1 text-sm leading-5 text-muted">{step.caption}</p>
      </div>

      <div className="mt-4 flex items-center justify-center gap-1.5" role="tablist" aria-label="Creator help steps">
        {STEPS.map((item, index) => (
          <button
            key={item.title}
            type="button"
            role="tab"
            aria-selected={index === stepIndex}
            aria-label={`Step ${index + 1}: ${item.title}`}
            className="size-2 rounded-full bg-faint/55 transition-colors data-[active=true]:bg-foreground"
            data-active={index === stepIndex ? "true" : undefined}
            onClick={() => setStepIndex(index)}
          />
        ))}
      </div>
    </div>
  );
}
