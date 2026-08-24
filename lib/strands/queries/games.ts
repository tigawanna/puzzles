import "server-only";

import { puzzleFromGameRow, gameRowFromPuzzle } from "@/lib/strands/persistence/types";
import { getGameRepository } from "@/lib/strands/persistence/server";
import { shoreThings } from "@/lib/strands/puzzles/shore-things";
import type { EditorDraftFields } from "@/lib/strands/stores/defaults";
import type { Puzzle, PuzzleListItem } from "@/lib/strands/types";

/** Server-only loaders for RSC pages (home, archive, play, admin). */

export type { PuzzleListItem };

/** Seed the built-in shore-things puzzle if the DB is empty after migrations. */
async function ensureSeed() {
  const repo = getGameRepository();
  const list = await repo.list();
  if (list.games.length > 0) return;
  const row = gameRowFromPuzzle(shoreThings, "available");
  await repo.upsert(row);
  await repo.setCurrentAvailable(row.id);
}

/** Current published puzzle for the player. Always resolves (falls back to seed). */
export async function getCurrentPuzzle(): Promise<Puzzle> {
  await ensureSeed();
  const game = await getGameRepository().getCurrentAvailable();
  if (game) return puzzleFromGameRow(game);
  return shoreThings;
}

/** Published puzzles for the player archive, newest first. */
export async function listAvailablePuzzles(): Promise<PuzzleListItem[]> {
  await ensureSeed();
  const { current, games } = await getGameRepository().list({ status: "available" });
  return games.map((row) => ({
    id: row.id,
    theme: row.theme,
    date: row.date,
    difficulty: row.difficulty,
    wordCount: row.words.length,
    status: row.status,
    updatedAt: row.updatedAt,
    isCurrent: row.id === current,
  }));
}

/** Load a published puzzle by id, or null if missing / still a draft. */
export async function getAvailablePuzzle(id: string): Promise<Puzzle | null> {
  await ensureSeed();
  const row = await getGameRepository().get(id);
  if (!row || row.status !== "available") return null;
  return puzzleFromGameRow(row);
}

/** All games for the admin library (drafts + published). */
export async function listAdminGames(): Promise<PuzzleListItem[]> {
  await ensureSeed();
  const { current, games } = await getGameRepository().list();
  return games.map((row) => ({
    id: row.id,
    theme: row.theme,
    date: row.date,
    difficulty: row.difficulty,
    wordCount: row.words.length,
    status: row.status,
    updatedAt: row.updatedAt,
    isCurrent: row.id === current,
  }));
}

/** Load any game into the editor by id. */
export async function getEditorDraftById(id: string): Promise<EditorDraftFields | null> {
  await ensureSeed();
  const row = await getGameRepository().get(id);
  if (!row) return null;
  const puzzle = puzzleFromGameRow(row);
  return {
    theme: puzzle.theme,
    date: puzzle.date,
    difficulty: puzzle.difficulty,
    wordsPerHint: puzzle.wordsPerHint,
    letters: puzzle.letters,
    words: puzzle.words,
  };
}

/** Most recently updated draft for the admin editor, if any. */
export async function getLatestServerDraft(): Promise<EditorDraftFields | null> {
  await ensureSeed();
  const { games } = await getGameRepository().list({ status: "draft" });
  const row = games[0];
  if (!row) return null;
  const puzzle = puzzleFromGameRow(row);
  return {
    theme: puzzle.theme,
    date: puzzle.date,
    difficulty: puzzle.difficulty,
    wordsPerHint: puzzle.wordsPerHint,
    letters: puzzle.letters,
    words: puzzle.words,
  };
}
