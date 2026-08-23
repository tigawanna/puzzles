import type { Puzzle, ThemeWord } from "../types";

export type GameStatus = "draft" | "available";

/** Server row — swap the repository impl without changing callers. */
export type GameRow = {
  id: string;
  status: GameStatus;
  updatedAt: string;
  theme: string;
  date: string;
  difficulty: Puzzle["difficulty"];
  letters: string;
  words: ThemeWord[];
  wordsPerHint: number;
};

export type GameListResponse = {
  current: string;
  games: GameRow[];
};

export function gameRowFromPuzzle(
  puzzle: Puzzle,
  status: GameStatus,
  updatedAt = new Date().toISOString(),
): GameRow {
  return {
    id: puzzle.id,
    status,
    updatedAt,
    theme: puzzle.theme,
    date: puzzle.date,
    difficulty: puzzle.difficulty,
    letters: puzzle.letters,
    words: puzzle.words,
    wordsPerHint: puzzle.wordsPerHint,
  };
}

export function puzzleFromGameRow(row: GameRow): Puzzle {
  return {
    id: row.id,
    theme: row.theme,
    date: row.date,
    difficulty: row.difficulty,
    letters: row.letters,
    words: row.words,
    wordsPerHint: row.wordsPerHint,
  };
}

/** Single localStorage document for the admin editor. */
export type AdminDraft = {
  id: "current";
  theme: string;
  date: string;
  difficulty: Puzzle["difficulty"];
  wordsPerHint: number;
  letters: string;
  words: ThemeWord[];
  updatedAt: string;
};

/** Single localStorage document for in-progress play. */
export type PlayerProgress = {
  id: string;
  puzzleId: string;
  foundIds: string[];
  extras: string[];
  usedHints: number;
  hintedId: string | null;
  updatedAt: string;
};

export const ADMIN_DRAFT_KEY = "current" as const;
export const PLAYER_PROGRESS_KEY = "current" as const;
