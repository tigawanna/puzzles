"use client";

import { cellFromPoint } from "@/lib/strands/grid";
import { CELL_COUNT, COLS, ROWS, type ThemeWord } from "@/lib/strands/types";

const BLOB_R = 0.24;
const PATH_W = BLOB_R * 2;

function centers(path: number[]) {
  return path.map((index) => {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    return `${col + 0.5} ${row + 0.5}`;
  });
}

type EditorBoardProps = {
  letters: string;
  words: ThemeWord[];
  currentPath: number[];
  mode: "type" | "trace";
  onCellLetter: (index: number, letter: string) => void;
  onCell: (index: number) => void;
  onRelease: () => void;
};

export function EditorBoard({
  letters,
  words,
  currentPath,
  mode,
  onCellLetter,
  onCell,
  onRelease,
}: EditorBoardProps) {
  const locked = new Set(words.flatMap((word) => word.path));
  const currentSet = new Set(currentPath);
  const padded = letters.padEnd(CELL_COUNT, " ");

  function handlePoint(event: React.PointerEvent<HTMLDivElement>) {
    if (mode !== "trace") return;
    if (event.buttons !== 1 && event.pointerType !== "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const index = cellFromPoint(event.clientX, event.clientY, rect);
    if (index == null) return;
    onCell(index);
  }

  return (
    <div
      data-board
      className="relative mx-auto aspect-6/8 w-full max-w-88 touch-none select-none rounded-2xl bg-surface ring-1 ring-inset ring-border"
      onPointerDown={(event) => {
        if (mode !== "trace") return;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* ignore */
        }
        handlePoint(event);
      }}
      onPointerMove={handlePoint}
      onPointerUp={mode === "trace" ? onRelease : undefined}
      onPointerCancel={mode === "trace" ? onRelease : undefined}
    >
      <svg
        viewBox={`0 0 ${COLS} ${ROWS}`}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden
      >
        {words.map((word) => (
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
        {currentPath.length > 0 ? (
          <g>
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
      </svg>

      <div className="relative grid h-full grid-cols-6 grid-rows-8">
        {Array.from({ length: CELL_COUNT }, (_, index) => {
          const letter = padded[index] === " " ? "" : padded[index];
          const isLocked = locked.has(index);
          const active = currentSet.has(index);
          return (
            <label
              key={index}
              data-tone={isLocked ? "found" : active ? "guess" : "idle"}
              className="flex items-center justify-center"
            >
              <span className="sr-only">Cell {index + 1}</span>
              <input
                value={letter}
                maxLength={1}
                disabled={mode === "trace" || isLocked}
                autoComplete="off"
                spellCheck={false}
                className="m-[3px] size-[calc(100%-6px)] appearance-none rounded-md border-0 bg-background text-center text-[1.35rem] font-semibold uppercase tracking-wide text-muted caret-foreground outline-none ring-1 ring-inset ring-border disabled:pointer-events-none data-[tone=found]:bg-strand/40 data-[tone=found]:text-foreground data-[tone=found]:ring-strand data-[tone=guess]:bg-strand-active/50 data-[tone=guess]:text-foreground data-[tone=guess]:ring-preview focus-visible:ring-2 focus-visible:ring-preview"
                data-tone={isLocked ? "found" : active ? "guess" : "idle"}
                onChange={(event) => {
                  const next = event.target.value.replace(/[^a-zA-Z]/g, "").slice(-1);
                  onCellLetter(index, next);
                }}
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}
