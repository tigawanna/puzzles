import {
  cellIndex,
  colOf,
  coverageIssues,
  inBounds,
  neighborIndexes,
  pathSpansOppositeEdges,
  rowOf,
  spanReach,
  wordFromPath,
} from "./grid";
import {
  CELL_COUNT,
  COLS,
  cellCountForLetters,
  rowCountForCellCount,
  type Puzzle,
  type ThemeWord,
} from "./types";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "puzzle";
}

export function lettersFromCells(cells: string[], cellCount = CELL_COUNT) {
  return cells
    .map((cell) => (cell[0] ?? " ").toUpperCase())
    .join("")
    .padEnd(cellCount, " ")
    .slice(0, cellCount);
}

export function cellsFromLetters(letters: string) {
  const cellCount = cellCountForLetters(letters);
  return Array.from({ length: cellCount }, (_, index) => {
    const ch = letters[index] ?? " ";
    return ch === " " ? "" : ch.toUpperCase();
  });
}

export function fillEmptyCells(letters: string) {
  const chars = lettersFromCells(cellsFromLetters(letters), cellCountForLetters(letters)).split("");
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] === " ") {
      chars[i] = LETTERS[Math.floor(Math.random() * LETTERS.length)]!;
    }
  }
  return chars.join("");
}

export function parseWordList(value: string) {
  const seen = new Set<string>();
  return value
    .split(/\n|,/)
    .map((word) => word.toUpperCase().replace(/[^A-Z]/g, ""))
    .filter((word) => word.length >= 4)
    .filter((word) => {
      if (seen.has(word)) return false;
      seen.add(word);
      return true;
    });
}

function seeded(seed: number) {
  let state = seed || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function orderForPlacement(
  words: string[],
  options: { preserveOrder?: boolean } | undefined,
  seed: number,
) {
  if (words.length <= 1 || options?.preserveOrder) return [...words];
  const byLength = new Map<number, string[]>();
  for (const word of words) {
    const group = byLength.get(word.length) ?? [];
    group.push(word);
    byLength.set(word.length, group);
  }
  const ordered: string[] = [];
  for (const length of [...byLength.keys()].sort((a, b) => b - a)) {
    ordered.push(...shuffleWords(byLength.get(length)!, seed + length));
  }
  return ordered;
}
function shuffleWords(words: string[], seed: number) {
  const next = [...words];
  const random = seeded(seed);
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j]!, next[i]!];
  }
  return next;
}

/** Fewest letters that can touch the left and right edges of the board. */
export const MIN_SPANGRAM_LENGTH = COLS;

/**
 * Keep an explicit choice. Otherwise the longest word that can span the board.
 * Shorter words stay unselected until someone taps one.
 */
export function defaultSpangramWord(words: string[], current: string | null) {
  const cleaned = words
    .map((word) => word.toUpperCase().replace(/[^A-Z]/g, ""))
    .filter((word) => word.length > 0);
  if (current) {
    const selected = current.toUpperCase().replace(/[^A-Z]/g, "");
    if (cleaned.includes(selected)) return selected;
  }
  let best: string | null = null;
  for (const word of cleaned) {
    if (word.length < MIN_SPANGRAM_LENGTH) continue;
    if (!best || word.length > best.length) best = word;
  }
  return best;
}

export function autoArrangeWords(
  inputWords: string[],
  options?: {
    seed?: number;
    spangram?: string | null;
    preserveOrder?: boolean;
    minCellCount?: number;
    preferTop?: boolean;
  },
) {
  const words: string[] = [];
  for (const word of inputWords) {
    const cleaned = word.toUpperCase().replace(/[^A-Z]/g, "");
    if (cleaned) words.push(cleaned);
  }
  const totalLetters = words.reduce((sum, word) => sum + word.length, 0);
  const cellCount = Math.max(
    COLS,
    options?.minCellCount ?? COLS,
    Math.ceil(totalLetters / COLS) * COLS,
  );
  const remainingCells = cellCount - totalLetters;
  const seed = options?.seed ?? Date.now();
  const spangram = options?.spangram && words.includes(options.spangram) ? options.spangram : null;
  const chosenSpangram =
    spangram ??
    words.reduce((longest, word) => (word.length > longest.length ? word : longest), "");
  const ordered = orderForPlacement(words, options, seed);
  const placementOrder = chosenSpangram
    ? [chosenSpangram, ...ordered.filter((word) => word !== chosenSpangram)]
    : ordered;

  let letters = "".padEnd(cellCount, " ");
  let arrangedWords: ThemeWord[] = [];
  const failed: string[] = [];

  placementOrder.forEach((word, index) => {
    const placed = placeWordOnOpenCells(letters, arrangedWords, word, {
      seed: seed + index * 97 + word.length,
      isSpangram: word === chosenSpangram,
      preferTop: options?.preferTop,
    });
    if (!placed) {
      failed.push(word);
      return;
    }
    letters = placed.letters;
    arrangedWords = placed.word.isSpangram
      ? arrangedWords.map((item) => ({ ...item, isSpangram: false })).concat(placed.word)
      : [...arrangedWords, placed.word];
  });

  return {
    letters,
    words: arrangedWords,
    cellCount,
    rows: Math.ceil(cellCount / COLS),
    remainingCells,
    suggestedWordLength: remainingCells >= 4 ? remainingCells : null,
    failed,
  };
}

type SpanAxis = "horizontal" | "vertical";

/**
 * Axis that can run from one edge farthest toward the opposite edge.
 * A full opposite-edge span beats a longer partial. When both axes can
 * touch both sides, the longer side of the board wins.
 */
function bestSpanAxis(length: number, rows: number): SpanAxis {
  const horizontalFull = length >= COLS;
  const verticalFull = rows > 1 && length >= rows;
  if (horizontalFull && verticalFull) {
    return rows - 1 >= COLS - 1 ? "vertical" : "horizontal";
  }
  if (verticalFull) return "vertical";
  if (horizontalFull) return "horizontal";
  const horizontalReach = COLS <= 1 ? 1 : (Math.min(length, COLS) - 1) / (COLS - 1);
  const verticalReach = rows <= 1 ? 0 : (Math.min(length, rows) - 1) / (rows - 1);
  return verticalReach > horizontalReach ? "vertical" : "horizontal";
}

function shuffleInPlace<T>(items: T[], random: () => number) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
}

/** Fewest steps from `last` to cover both target edges, counting edges already visited. */
function stepsToCoverEdges(
  last: number,
  min: number,
  max: number,
  targetMin: number,
  targetMax: number,
) {
  const needMin = min > targetMin;
  const needMax = max < targetMax;
  if (!needMin && !needMax) return 0;
  if (needMin && !needMax) return last - targetMin;
  if (!needMin && needMax) return targetMax - last;
  const span = targetMax - targetMin;
  return Math.min(last - targetMin, targetMax - last) + span;
}

/**
 * Straight run from one edge, turning onto the next line only after that line is full.
 * On an open board this touches both opposite sides whenever the word is long enough.
 */
function buildEdgeSpan(
  length: number,
  cellCount: number,
  blocked: Set<number>,
  axis: SpanAxis,
  origin: number,
  forward: boolean,
  turn: 1 | -1,
) {
  const rows = rowCountForCellCount(cellCount);
  const path: number[] = [];
  const horizontal = axis === "horizontal";
  let row = horizontal ? origin : forward ? 0 : rows - 1;
  let col = horizontal ? (forward ? 0 : COLS - 1) : origin;
  let step = forward ? 1 : -1;

  function take(nextRow: number, nextCol: number) {
    if (!inBounds(nextRow, nextCol, rows)) return false;
    const index = cellIndex(nextRow, nextCol);
    if (blocked.has(index) || path.includes(index)) return false;
    path.push(index);
    row = nextRow;
    col = nextCol;
    return true;
  }

  if (!take(row, col)) return null;

  while (path.length < length) {
    const aheadRow = horizontal ? row : row + step;
    const aheadCol = horizontal ? col + step : col;
    if (take(aheadRow, aheadCol)) continue;

    let turned = false;
    for (const delta of [turn, -turn] as const) {
      const turnRow = horizontal ? row + delta : row;
      const turnCol = horizontal ? col : col + delta;
      if (!take(turnRow, turnCol)) continue;
      step = -step;
      turned = true;
      break;
    }
    if (!turned) return null;
  }

  return path;
}

function spanCandidates(axis: SpanAxis, rows: number, random: () => number, preferTop: boolean) {
  const origins = axis === "horizontal" ? rows : COLS;
  const candidates: { origin: number; forward: boolean; turn: 1 | -1 }[] = [];
  for (let origin = 0; origin < origins; origin += 1) {
    for (const forward of [true, false]) {
      for (const turn of [1, -1] as const) {
        candidates.push({ origin, forward, turn });
      }
    }
  }
  if (!preferTop) shuffleInPlace(candidates, random);
  return candidates;
}

function searchFullSpan(
  length: number,
  cellCount: number,
  blocked: Set<number>,
  random: () => number,
  preferTop: boolean,
) {
  const rows = rowCountForCellCount(cellCount);
  const starts: number[] = [];
  for (let index = 0; index < cellCount; index += 1) {
    if (blocked.has(index)) continue;
    const row = rowOf(index);
    const col = colOf(index);
    if (row === 0 || row === rows - 1 || col === 0 || col === COLS - 1) starts.push(index);
  }
  if (!preferTop) shuffleInPlace(starts, random);

  let found: number[] | null = null;
  let nodes = 0;
  const budget = 20000;

  function walk(path: number[], minCol: number, maxCol: number, minRow: number, maxRow: number) {
    if (found || nodes > budget) return;
    nodes += 1;
    if (path.length === length) {
      const horizontal = minCol === 0 && maxCol === COLS - 1;
      const vertical = rows > 1 && minRow === 0 && maxRow === rows - 1;
      if (horizontal || vertical) found = path;
      return;
    }

    const last = path[path.length - 1]!;
    const remaining = length - path.length;
    const stepsHorizontal = stepsToCoverEdges(colOf(last), minCol, maxCol, 0, COLS - 1);
    const stepsVertical =
      rows <= 1
        ? Number.POSITIVE_INFINITY
        : stepsToCoverEdges(rowOf(last), minRow, maxRow, 0, rows - 1);
    if (Math.min(stepsHorizontal, stepsVertical) > remaining) return;

    const nextSteps = neighborIndexes(last, cellCount).filter(
      (index) => !blocked.has(index) && !path.includes(index),
    );
    if (preferTop) nextSteps.sort((a, b) => a - b);
    else shuffleInPlace(nextSteps, random);

    for (const next of nextSteps) {
      const col = colOf(next);
      const row = rowOf(next);
      walk(
        [...path, next],
        Math.min(minCol, col),
        Math.max(maxCol, col),
        Math.min(minRow, row),
        Math.max(maxRow, row),
      );
      if (found) return;
    }
  }

  for (const start of starts) {
    const col = colOf(start);
    const row = rowOf(start);
    walk([start], col, col, row, row);
    if (found) return found;
  }
  return null;
}

/**
 * Lay the spangram from one edge as far toward the opposite edge as the word allows,
 * preferring a path that actually touches both opposite sides.
 */
function findSpanningPath(
  length: number,
  cellCount: number,
  blocked: Set<number>,
  random: () => number,
  preferTop: boolean,
) {
  const rows = rowCountForCellCount(cellCount);
  const preferred = bestSpanAxis(length, rows);
  const axes: SpanAxis[] =
    preferred === "horizontal" ? ["horizontal", "vertical"] : ["vertical", "horizontal"];
  let bestPartial: number[] | null = null;
  let bestScore = -1;

  for (const axis of axes) {
    for (const candidate of spanCandidates(axis, rows, random, preferTop)) {
      const path = buildEdgeSpan(
        length,
        cellCount,
        blocked,
        axis,
        candidate.origin,
        candidate.forward,
        candidate.turn,
      );
      if (!path) continue;
      if (pathSpansOppositeEdges(path, cellCount)) {
        if (axis === preferred) return path;
        if (!bestPartial || spanReach(path, cellCount) > bestScore) {
          bestPartial = path;
          bestScore = spanReach(path, cellCount);
        }
        continue;
      }
      const score = spanReach(path, cellCount);
      if (score > bestScore) {
        bestScore = score;
        bestPartial = path;
      }
    }
    if (bestPartial && pathSpansOppositeEdges(bestPartial, cellCount)) break;
  }

  const canSpan = length >= COLS || (rows > 1 && length >= rows);
  if (canSpan && !(bestPartial && pathSpansOppositeEdges(bestPartial, cellCount))) {
    const searched = searchFullSpan(length, cellCount, blocked, random, preferTop);
    if (searched) return searched;
  }

  return bestPartial;
}

function placedWord(
  letters: string,
  cellCount: number,
  existingWords: ThemeWord[],
  word: string,
  path: number[],
  isSpangram: boolean,
) {
  const chars = letters.padEnd(cellCount, " ").split("");
  path.forEach((index, letterIndex) => {
    chars[index] = word[letterIndex]!;
  });
  return {
    letters: chars.join(""),
    path,
    word: {
      id: wordId(
        word,
        existingWords.map((item) => item.id),
      ),
      word,
      path,
      isSpangram,
    } satisfies ThemeWord,
  };
}

export function placeWordOnOpenCells(
  letters: string,
  existingWords: ThemeWord[],
  inputWord: string,
  options?: { seed?: number; isSpangram?: boolean; preferTop?: boolean },
) {
  const word = inputWord.toUpperCase().replace(/[^A-Z]/g, "");
  if (word.length < 4) return null;

  // Default is random snake placement. Pass preferTop: true to pack from the top.
  // A spangram is laid across the board first, from one edge toward the other.

  const preferTop = options?.preferTop === true;
  const cellCount = cellCountForLetters(letters);
  const blocked = new Set(existingWords.flatMap((item) => item.path));
  const random = seeded(options?.seed ?? Date.now());
  const isSpangram =
    options?.isSpangram ??
    (existingWords.length === 0 ||
      word.length > Math.max(...existingWords.map((item) => item.word.length), 0));

  if (isSpangram) {
    const path = findSpanningPath(word.length, cellCount, blocked, random, preferTop);
    if (!path) return null;
    const rows = rowCountForCellCount(cellCount);
    const canSpan = word.length >= COLS || (rows > 1 && word.length >= rows);
    if (canSpan && !pathSpansOppositeEdges(path, cellCount)) return null;
    return placedWord(letters, cellCount, existingWords, word, path, true);
  }

  const starts = Array.from({ length: cellCount }, (_, index) => index).filter(
    (index) => !blocked.has(index),
  );

  if (preferTop) {
    starts.sort((a, b) => a - b);
  } else {
    shuffleInPlace(starts, random);
  }

  function walk(path: number[]): number[] | null {
    if (path.length === word.length) return path;
    const last = path[path.length - 1]!;
    const nextSteps = neighborIndexes(last, cellCount).filter(
      (index) => !blocked.has(index) && !path.includes(index),
    );
    if (preferTop) {
      nextSteps.sort((a, b) => a - b);
    } else {
      shuffleInPlace(nextSteps, random);
    }
    for (const next of nextSteps) {
      const found = walk([...path, next]);
      if (found) return found;
    }
    return null;
  }

  for (const start of starts) {
    const path = walk([start]);
    if (!path) continue;
    return placedWord(letters, cellCount, existingWords, word, path, false);
  }

  return null;
}

export function wordId(word: string, existing: string[]) {
  const existingSet = new Set(existing);
  const base = slugify(word) || "word";
  if (!existingSet.has(base)) return base;
  let n = 2;
  while (existingSet.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

export function puzzleIssues(puzzle: Puzzle): string[] {
  const issues: string[] = [];
  if (!puzzle.id) issues.push("Missing id");
  if (!puzzle.theme.trim()) issues.push("Theme is required");
  if (!puzzle.date.trim()) issues.push("Date is required");
  if (puzzle.letters.length % COLS !== 0) {
    issues.push(`Letters must fill complete rows of ${COLS}`);
  }
  if (/[^A-Z]/.test(puzzle.letters)) {
    issues.push("Every cell needs a letter before publishing");
  }
  if (puzzle.words.length === 0) issues.push("Add at least one theme word");
  const spangrams = puzzle.words.filter((word) => word.isSpangram);
  if (spangrams.length !== 1) {
    issues.push("Mark exactly one word as the spangram");
  } else if (!pathSpansOppositeEdges(spangrams[0]!.path, puzzle.letters.length)) {
    issues.push("Spangram must touch two opposite sides of the board");
  }
  if (puzzle.wordsPerHint < 1) issues.push("wordsPerHint must be at least 1");
  for (const word of puzzle.words) {
    if (word.path.length < 4) {
      issues.push(`${word.word || "Word"} must be at least 4 letters`);
    }
    const spelled = wordFromPath(puzzle.letters, word.path);
    if (word.word !== spelled) {
      issues.push(`${word.word} does not match its path (${spelled})`);
    }
  }

  issues.push(...coverageIssues(puzzle.words.map((word) => word.path)));
  return issues;
}

export function draftPuzzle(input: {
  id?: string;
  theme: string;
  date: string;
  difficulty: Puzzle["difficulty"];
  wordsPerHint: number;
  letters: string;
  words: ThemeWord[];
}): Puzzle {
  return {
    id: input.id || slugify(input.theme),
    theme: input.theme.trim() || "UNTITLED",
    date: input.date.trim(),
    difficulty: input.difficulty,
    wordsPerHint: input.wordsPerHint,
    letters: lettersFromCells(cellsFromLetters(input.letters), cellCountForLetters(input.letters)),
    words: input.words,
  };
}
