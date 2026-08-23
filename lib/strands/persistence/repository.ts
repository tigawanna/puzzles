import type { GameListResponse, GameRow, GameStatus } from "./types";

export type ListGamesOptions = {
  status?: GameStatus;
};

export interface GameRepository {
  list(options?: ListGamesOptions): Promise<GameListResponse>;
  get(id: string): Promise<GameRow | null>;
  upsert(row: GameRow): Promise<GameRow>;
  delete(id: string): Promise<void>;
  getCurrentAvailable(): Promise<GameRow | null>;
  setCurrentAvailable(id: string): Promise<GameListResponse>;
}
