"use client";

import { useEffect, useRef } from "react";
import { cellFromPoint } from "@/lib/strands/grid";
import { COLS, cellCountForLetters, rowCountForLetters, type ThemeWord } from "@/lib/strands/types";

const BLOB_R = 0.24;
const PATH_W = BLOB_R * 2;
const DRAG_PX = 8;

function centers(path: number[]) {
  return path.map((index) => {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    return `${col + 0.5} ${row + 0.5}`;
  });
}

function cellAt(event: React.PointerEvent<HTMLDivElement>, rows: number) {
  const rect = event.currentTarget.getBoundingClientRect();
  return cellFromPoint(event.clientX, event.clientY, rect, rows);
}

type EditorBoardProps = {
  letters: string;
  words: ThemeWord[];
  currentPath: number[];
  selectedIndex: number | null;
  showGaps?: boolean;
  compact?: boolean;
  /** When false (shared / preview), letters cannot be clicked or drawn. Default true. */
  interactive?: boolean;
  onSelectCell: (index: number) => void;
  onCellLetter: (index: number, letter: string) => void;
  onCell: (index: number) => void;
  onRelease: () => void;
};

export function EditorBoard({
  letters,
  words,
  currentPath,
  selectedIndex,
  showGaps = true,
  compact = false,
  interactive = true,
  onSelectCell,
  onCellLetter,
  onCell,
  onRelease,
}: EditorBoardProps) {
  const locked = new Set(words.flatMap((word) => word.path));
  const currentSet = new Set(currentPath);
  const cellCount = cellCountForLetters(letters);
  const rows = rowCountForLetters(letters);
  const padded = letters.padEnd(cellCount, " ");
  const typeRef = useRef<HTMLInputElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    cell: number | null;
    tracing: boolean;
  } | null>(null);

  useEffect(() => {
    if (selectedIndex == null) return;
    typeRef.current?.focus({ preventScroll: true });
  }, [selectedIndex]);

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!interactive) return;
    if (event.button !== 0 && event.pointerType !== "touch") return;
    const index = cellAt(event, rows);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      cell: index,
      tracing: false,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!interactive) return;
    const state = drag.current;
    if (!state) return;
    if (event.buttons !== 1 && event.pointerType !== "touch") return;

    const dist = Math.hypot(event.clientX - state.x, event.clientY - state.y);
    if (!state.tracing && dist < DRAG_PX) return;

    if (!state.tracing) {
      state.tracing = true;
      if (state.cell != null) onCell(state.cell);
    }

    const index = cellAt(event, rows);
    if (index != null) onCell(index);
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    drag.current = null;
    if (!interactive || !state) return;

    if (!state.tracing) {
      const index = cellAt(event, rows) ?? state.cell;
      if (index != null && !locked.has(index)) {
        onSelectCell(index);
        typeRef.current?.focus({ preventScroll: true });
      }
      return;
    }

    onRelease();
  }

  return (
    <div
      data-board
      data-compact={compact ? "true" : undefined}
      data-interactive={interactive ? "true" : "false"}
      className="relative mx-auto w-[58%] max-w-52 touch-none select-none rounded-2xl bg-surface ring-1 ring-inset ring-border data-[compact=true]:max-w-48 data-[interactive=false]:pointer-events-none"
      style={{ aspectRatio: `${COLS} / ${rows}` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <svg
        viewBox={`0 0 ${COLS} ${rows}`}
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
        {showGaps ? (
          <g className="fill-none stroke-faint">
            {Array.from({ length: cellCount }, (_, index) => {
              if (locked.has(index)) return null;
              return (
                <circle
                  key={index}
                  cx={(index % COLS) + 0.5}
                  cy={Math.floor(index / COLS) + 0.5}
                  r={0.28}
                  strokeWidth={0.035}
                  strokeDasharray="0.1 0.08"
                />
              );
            })}
          </g>
        ) : null}
      </svg>

      <div
        className="relative grid h-full grid-cols-6"
        style={{ gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cellCount }, (_, index) => {
          const letter = padded[index] === " " ? "" : padded[index];
          const isLocked = locked.has(index);
          const active = currentSet.has(index);
          const selected = selectedIndex === index;
          const isGap = showGaps && !isLocked && !active;
          return (
            <div
              key={index}
              data-tone={
                isLocked
                  ? "found"
                  : active
                    ? "guess"
                    : selected
                      ? "selected"
                      : isGap
                        ? "gap"
                        : "idle"
              }
              className={`m-0.75 flex size-[calc(100%-6px)] items-center justify-center rounded-md bg-background font-semibold uppercase tracking-wide text-muted ring-1 ring-inset ring-border data-[tone=found]:bg-strand/40 data-[tone=found]:text-faint data-[tone=found]:ring-strand data-[tone=guess]:bg-strand-active/50 data-[tone=guess]:text-foreground data-[tone=guess]:ring-preview data-[tone=gap]:ring-faint/80 data-[tone=selected]:text-foreground data-[tone=selected]:ring-2 data-[tone=selected]:ring-preview ${compact ? "text-base" : "text-[1.35rem]"}`}
              aria-label={`Cell ${index + 1}${letter ? `: ${letter}` : ""}`}
            >
              {letter}
            </div>
          );
        })}
      </div>

      <input
        ref={typeRef}
        aria-label="Selected cell letter"
        value=""
        autoComplete="off"
        spellCheck={false}
        className="pointer-events-none absolute h-px w-px opacity-0"
        onChange={() => {}}
        onKeyDown={(event) => {
          if (selectedIndex == null || locked.has(selectedIndex)) return;
          if (event.key === "Backspace" || event.key === "Delete") {
            event.preventDefault();
            onCellLetter(selectedIndex, "");
            return;
          }
          if (event.key.length === 1 && /[a-zA-Z]/.test(event.key)) {
            event.preventDefault();
            onCellLetter(selectedIndex, event.key);
          }
        }}
      />
    </div>
  );
}
