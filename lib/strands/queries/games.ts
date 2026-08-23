import "server-only";

import { puzzleFromGameRow, gameRowFromPuzzle } from "@/lib/strands/persistence/types";
import { getGameRepository } from "@/lib/strands/persistence/server";
import { shoreThings } from "@/lib/strands/puzzles/shore-things";
import type { EditorDraftFields } from "@/lib/strands/stores/defaults";
import type { Puzzle } from "@/lib/strands/types";

/** Server-only loaders for RSC pages (home + admin). */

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
