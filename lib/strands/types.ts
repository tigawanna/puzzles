export const COLS = 6;
export const ROWS = 8;
export const CELL_COUNT = COLS * ROWS;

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
};

export type ResolveResult =
  | { kind: "theme"; word: ThemeWord }
  | { kind: "already-found"; word: ThemeWord }
  | { kind: "too-short" }
  | { kind: "miss"; played: string };
