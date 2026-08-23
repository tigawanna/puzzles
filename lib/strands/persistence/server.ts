import { DrizzleGameRepository } from "./drizzle-repository";
import type { GameRepository } from "./repository";

export type { GameRepository, ListGamesOptions } from "./repository";
export {
  gameRowFromPuzzle,
  puzzleFromGameRow,
  type AdminDraft,
  type GameListResponse,
  type GameRow,
  type GameStatus,
  type PlayerProgress,
} from "./types";

let repository: GameRepository | null = null;

/** Server persistence — SQLite via Drizzle. Swap the repository impl without touching callers. */
export function getGameRepository(): GameRepository {
  if (!repository) repository = new DrizzleGameRepository();
  return repository;
}
