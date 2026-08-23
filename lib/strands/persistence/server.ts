import { FileGameRepository } from "./file-repository";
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

/** Demo backend — replace with Firebase (or similar) without touching API routes. */
export function getGameRepository(): GameRepository {
  if (!repository) repository = new FileGameRepository();
  return repository;
}

export function setGameRepository(next: GameRepository) {
  repository = next;
}
