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
  shakePath?: number[];
  shakeGeneration?: number;
  freshIds?: string[];
  /** Cells whose letters are in flight toward the word line. */
  hiddenCells?: number[];
  disabled?: boolean;
  /** When false (shared / preview), letters cannot be clicked or drawn. Default true. */
  interactive?: boolean;
  /** Extra word paths to draw without locking letters (dev overlay). */
  previewWords?: ThemeWord[];
  onCell: (index: number) => void;
  onRelease: () => void;
};

const BLOB_R = 0.24;
const PATH_W = BLOB_R * 2;
const HINT_R = 0.27;
const HINT_DOT = 0.034;
const HINT_DOTS = 14;
const HINT_GAP = (2 * Math.PI * HINT_R) / HINT_DOTS;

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
  shakePath = [],
  shakeGeneration = 0,
  freshIds = [],
  hiddenCells = [],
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
  const shakeSet = new Set(shakePath);
  const freshSet = new Set(freshIds);
  const hiddenSet = new Set(hiddenCells);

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
      className="@container relative mx-auto w-full touch-none select-none data-[disabled=true]:pointer-events-none"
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
        {found.map((word) => {
          const fresh = freshSet.has(word.id);
          return (
            <g
              key={word.id}
              data-kind={word.isSpangram ? "spangram" : "theme"}
              data-fresh={fresh ? "true" : undefined}
              className="fill-strand stroke-strand data-[kind=spangram]:fill-strand-found data-[kind=spangram]:stroke-strand-found"
            >
              <polyline
                points={centers(word.path).join(" ")}
                pathLength={fresh ? 1 : undefined}
                strokeDasharray={fresh ? 1 : undefined}
                className={fresh ? "strand-draw fill-none" : "fill-none"}
                strokeWidth={PATH_W}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {word.path.map((index, joint) => (
                <circle
                  key={index}
                  cx={(index % COLS) + 0.5}
                  cy={Math.floor(index / COLS) + 0.5}
                  r={BLOB_R}
                  className={fresh ? "strand-joint stroke-none" : "stroke-none"}
                  style={fresh ? { animationDelay: `${joint * 40}ms` } : undefined}
                />
              ))}
            </g>
          );
        })}
        {hinted ? (
          <g className="fill-none stroke-hint">
            {hinted.path.map((index) => (
              <circle
                key={index}
                cx={(index % COLS) + 0.5}
                cy={Math.floor(index / COLS) + 0.5}
                r={HINT_R}
                strokeWidth={HINT_DOT}
                strokeDasharray={`0.01 ${HINT_GAP.toFixed(3)}`}
                strokeLinecap="round"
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
              pathLength={1}
              strokeDasharray={1}
              className="strand-draw fill-none"
              strokeWidth={PATH_W}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {extraPath.map((index, joint) => (
              <circle
                key={index}
                cx={(index % COLS) + 0.5}
                cy={Math.floor(index / COLS) + 0.5}
                r={BLOB_R}
                className="strand-joint stroke-none"
                style={{ animationDelay: `${joint * 42}ms` }}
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
          const shaking = shakeSet.has(index);
          const pip = extra ? extraPath.indexOf(index) : -1;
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
              key={shaking ? `${index}:${shakeGeneration}` : index}
              data-cell={index}
              data-tone={tone}
              data-motion={shaking ? "shake" : pip >= 0 ? "pip" : undefined}
              style={pip >= 0 ? { animationDelay: `${pip * 42}ms` } : undefined}
              data-hidden={hiddenSet.has(index) ? "true" : undefined}
              className="flex items-center justify-center text-[clamp(1.35rem,8cqw,2.15rem)] font-semibold tracking-wide text-muted data-[hidden=true]:opacity-0 data-[tone=found]:text-foreground data-[tone=guess]:text-foreground data-[tone=hint]:text-hint data-[tone=miss]:text-background data-[tone=extra]:text-foreground"
            >
              {letters[index]}
            </span>
          );
        })}
      </div>
    </div>
  );
}
