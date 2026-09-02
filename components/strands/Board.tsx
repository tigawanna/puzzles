"use client";

import { cellFromPoint } from "@/lib/strands/grid";
import { COLS, rowCountForLetters, type ThemeWord } from "@/lib/strands/types";

type BoardProps = {
  letters: string;
  found: ThemeWord[];
  hinted?: ThemeWord;
  currentPath: number[];
  missPath?: number[];
  extraPath?: number[];
  disabled?: boolean;
  /** When false (shared / preview), letters cannot be clicked or drawn. Default true. */
  interactive?: boolean;
  /** Extra word paths to draw without locking/hiding letters (dev overlay). */
  previewWords?: ThemeWord[];
  onCell: (index: number) => void;
  onRelease: () => void;
};

const BLOB_R = 0.24;
const PATH_W = BLOB_R * 2;
const HINT_R = 0.27;
const HINT_W = 0.032;

function centers(path: number[]) {
  return path.map((index) => {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    return `${col + 0.5} ${row + 0.5}`;
  });
}

export function Board({
  letters,
  found,
  hinted,
  currentPath,
  missPath = [],
  extraPath = [],
  disabled = false,
  interactive = true,
  previewWords = [],
  onCell,
  onRelease,
}: BoardProps) {
  const inert = disabled || !interactive;
  const rows = rowCountForLetters(letters);
  const foundSet = new Set(found.flatMap((word) => word.path));
  const currentSet = new Set(currentPath);
  const missSet = new Set(missPath);
  const extraSet = new Set(extraPath);
  const hintSet = new Set(hinted?.path ?? []);

  function handlePoint(event: React.PointerEvent<HTMLDivElement>) {
    if (inert) return;
    if (event.buttons !== 1 && event.pointerType !== "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const index = cellFromPoint(event.clientX, event.clientY, rect, rows);
    if (index == null) return;
    onCell(index);
  }

  return (
    <div
      data-board
      data-disabled={inert ? "true" : undefined}
      className="relative mx-auto w-full max-w-[17rem] touch-none select-none sm:max-w-88 data-[disabled=true]:pointer-events-none"
      style={{ aspectRatio: `${COLS} / ${rows}` }}
      onPointerDown={(event) => {
        if (inert) return;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* synthetic events (tests / automation) have no active pointer */
        }
        handlePoint(event);
      }}
      onPointerMove={handlePoint}
      onPointerUp={inert ? undefined : onRelease}
      onPointerCancel={inert ? undefined : onRelease}
    >
      <svg
        viewBox={`0 0 ${COLS} ${rows}`}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden
      >
        {previewWords.map((word) => (
          <g
            key={`preview-${word.id}`}
            data-kind={word.isSpangram ? "spangram" : "theme"}
            className="fill-strand/70 stroke-strand/70 data-[kind=spangram]:fill-strand-found/70 data-[kind=spangram]:stroke-strand-found/70"
          >
            <polyline
              points={centers(word.path).join(" ")}
              className="fill-none"
              strokeWidth={PATH_W}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {word.path.map((index) => (
              <circle
                key={index}
                cx={(index % COLS) + 0.5}
                cy={Math.floor(index / COLS) + 0.5}
                r={BLOB_R}
                className="stroke-none"
              />
            ))}
          </g>
        ))}
        {found.map((word) => (
          <g
            key={word.id}
            data-kind={word.isSpangram ? "spangram" : "theme"}
            className="fill-strand stroke-strand data-[kind=spangram]:fill-strand-found data-[kind=spangram]:stroke-strand-found"
          >
            <polyline
              points={centers(word.path).join(" ")}
              className="fill-none"
              strokeWidth={PATH_W}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {word.path.map((index) => (
              <circle
                key={index}
                cx={(index % COLS) + 0.5}
                cy={Math.floor(index / COLS) + 0.5}
                r={BLOB_R}
                className="stroke-none"
              />
            ))}
          </g>
        ))}
        {hinted ? (
          <g className="fill-none stroke-hint">
            {hinted.path.map((index) => (
              <circle
                key={index}
                cx={(index % COLS) + 0.5}
                cy={Math.floor(index / COLS) + 0.5}
                r={HINT_R}
                strokeWidth={HINT_W}
              />
            ))}
          </g>
        ) : null}
        {currentPath.length > 0 ? (
          <g data-kind="guess">
            <polyline
              points={centers(currentPath).join(" ")}
              className="fill-none stroke-strand-path"
              strokeWidth={PATH_W}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {currentPath.map((index) => (
              <circle
                key={index}
                cx={(index % COLS) + 0.5}
                cy={Math.floor(index / COLS) + 0.5}
                r={BLOB_R}
                className="fill-strand-active stroke-none"
              />
            ))}
          </g>
        ) : null}
        {extraPath.length > 0 ? (
          <g data-kind="extra" className="fill-extra stroke-extra">
            <polyline
              points={centers(extraPath).join(" ")}
              className="fill-none"
              strokeWidth={PATH_W}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {extraPath.map((index) => (
              <circle
                key={index}
                cx={(index % COLS) + 0.5}
                cy={Math.floor(index / COLS) + 0.5}
                r={BLOB_R}
                className="stroke-none"
              />
            ))}
          </g>
        ) : null}
        {missPath.length > 0 ? (
          <g data-kind="miss" className="fill-miss stroke-miss">
            <polyline
              points={centers(missPath).join(" ")}
              className="fill-none"
              strokeWidth={PATH_W}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {missPath.map((index) => (
              <circle
                key={index}
                cx={(index % COLS) + 0.5}
                cy={Math.floor(index / COLS) + 0.5}
                r={BLOB_R}
                className="stroke-none"
              />
            ))}
          </g>
        ) : null}
      </svg>

      <div
        className="relative grid h-full grid-cols-6"
        style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: letters.length }, (_, index) => {
          const locked = foundSet.has(index);
          const active = currentSet.has(index);
          const missed = missSet.has(index) && !locked;
          const extra = extraSet.has(index) && !locked && !missed;
          const hintedCell = hintSet.has(index) && !locked && !missed && !extra;
          const tone = locked
            ? "found"
            : missed
              ? "miss"
              : extra
                ? "extra"
                : active
                  ? "guess"
                  : hintedCell
                    ? "hint"
                    : "idle";
          return (
            <span
              key={index}
              data-tone={tone}
              className="flex items-center justify-center text-[1.35rem] font-semibold tracking-wide text-muted data-[tone=found]:text-transparent data-[tone=guess]:text-foreground data-[tone=hint]:text-hint data-[tone=miss]:text-background data-[tone=extra]:text-foreground"
            >
              {locked ? "" : letters[index]}
            </span>
          );
        })}
      </div>
    </div>
  );
}
