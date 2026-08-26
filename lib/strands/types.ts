export const COLS = 6;
export const ROWS = 8;
export const CELL_COUNT = COLS * ROWS;

export function rowCountForCellCount(cellCount: number) {
  return Math.max(1, Math.ceil(cellCount / COLS));
}

export function cellCountForLetters(letters: string) {
  return rowCountForCellCount(letters.length) * COLS;
}

export function rowCountForLetters(letters: string) {
  return rowCountForCellCount(letters.length);
}

export type ThemeWord = {
  id: string;
  word: string;
  path: number[];
  isSpangram: boolean;
};

export type Puzzle = {
  id: string;
  theme: string;
  date: string;
  difficulty: "easy" | "daily" | "hard";
  letters: string;
  words: ThemeWord[];
  /** Extra (non-theme) words that must be found to unlock one hint. */
  wordsPerHint: number;
};

/** Catalog row for archive / admin games lists. */
export type PuzzleListItem = {
  id: string;
  theme: string;
  date: string;
  difficulty: Puzzle["difficulty"];
  wordCount: number;
  status: "draft" | "available";
  updatedAt: string;
  isCurrent: boolean;
};

export type ResolveResult =
  | { kind: "theme"; word: ThemeWord }
  | { kind: "already-found"; word: ThemeWord }
  | { kind: "extra"; played: string }
  | { kind: "already-extra"; played: string }
  | { kind: "too-short" }
  | { kind: "miss"; played: string };
