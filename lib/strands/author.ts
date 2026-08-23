import { coverageIssues, wordFromPath } from "./grid";
import {
  CELL_COUNT,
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

export function emptyLetters() {
  return "".padEnd(CELL_COUNT, " ");
}

export function lettersFromCells(cells: string[]) {
  return cells.map((cell) => (cell[0] ?? " ").toUpperCase()).join("").padEnd(CELL_COUNT, " ").slice(0, CELL_COUNT);
}

export function cellsFromLetters(letters: string) {
  return Array.from({ length: CELL_COUNT }, (_, index) => {
    const ch = letters[index] ?? " ";
    return ch === " " ? "" : ch.toUpperCase();
  });
}

export function fillEmptyCells(letters: string) {
  const chars = lettersFromCells(cellsFromLetters(letters)).split("");
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] === " ") {
      chars[i] = LETTERS[Math.floor(Math.random() * LETTERS.length)]!;
    }
  }
  return chars.join("");
}

export function wordId(word: string, existing: string[]) {
  const base = slugify(word) || "word";
  if (!existing.includes(base)) return base;
  let n = 2;
  while (existing.includes(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

export function puzzleIssues(puzzle: Puzzle): string[] {
  const issues: string[] = [];
  if (!puzzle.id) issues.push("Missing id");
  if (!puzzle.theme.trim()) issues.push("Theme is required");
  if (!puzzle.date.trim()) issues.push("Date is required");
  if (puzzle.letters.length !== CELL_COUNT) {
    issues.push(`Letters must be length ${CELL_COUNT}`);
  }
  if (/[^A-Z]/.test(puzzle.letters)) {
    issues.push("Every cell needs a letter before publishing");
  }
  if (puzzle.words.length === 0) issues.push("Add at least one theme word");
  const spangrams = puzzle.words.filter((word) => word.isSpangram);
  if (spangrams.length !== 1) {
    issues.push("Mark exactly one word as the spangram");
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
    letters: lettersFromCells(cellsFromLetters(input.letters)),
    words: input.words,
  };
}

export type PuzzleIndexEntry = {
  id: string;
  theme: string;
  date: string;
  difficulty: Puzzle["difficulty"];
};

export type PuzzleIndex = {
  current: string;
  puzzles: PuzzleIndexEntry[];
};

export function indexEntry(puzzle: Puzzle): PuzzleIndexEntry {
  return {
    id: puzzle.id,
    theme: puzzle.theme,
    date: puzzle.date,
    difficulty: puzzle.difficulty,
  };
}
