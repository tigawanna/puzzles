import { promises as fs } from "node:fs";
import path from "node:path";
import type { GameListResponse, GameRow } from "./types";
import type { GameRepository, ListGamesOptions } from "./repository";

type Store = {
  current: string;
  games: GameRow[];
};

const storePath = () => path.join(process.cwd(), "data", "games.json");

async function readStore(): Promise<Store> {
  try {
    const raw = await fs.readFile(storePath(), "utf8");
    return JSON.parse(raw) as Store;
  } catch {
    return { current: "", games: [] };
  }
}

async function writeStore(store: Store) {
  await fs.mkdir(path.dirname(storePath()), { recursive: true });
  await fs.writeFile(storePath(), `${JSON.stringify(store, null, 2)}\n`, "utf8");
}

export class FileGameRepository implements GameRepository {
  async list(options?: ListGamesOptions): Promise<GameListResponse> {
    const store = await readStore();
    const games = options?.status
      ? store.games.filter((game) => game.status === options.status)
      : store.games;
    return { current: store.current, games };
  }

  async get(id: string): Promise<GameRow | null> {
    const store = await readStore();
    return store.games.find((game) => game.id === id) ?? null;
  }

  async upsert(row: GameRow): Promise<GameRow> {
    const store = await readStore();
    const next = { ...row, updatedAt: row.updatedAt || new Date().toISOString() };
    store.games = [next, ...store.games.filter((game) => game.id !== next.id)];
    await writeStore(store);
    return next;
  }

  async delete(id: string): Promise<void> {
    const store = await readStore();
    store.games = store.games.filter((game) => game.id !== id);
    if (store.current === id) store.current = store.games.find((g) => g.status === "available")?.id ?? "";
    await writeStore(store);
  }

  async getCurrentAvailable(): Promise<GameRow | null> {
    const store = await readStore();
    if (store.current) {
      const current = store.games.find((game) => game.id === store.current);
      if (current?.status === "available") return current;
    }
    return store.games.find((game) => game.status === "available") ?? null;
  }

  async setCurrentAvailable(id: string): Promise<GameListResponse> {
    const store = await readStore();
    const game = store.games.find((row) => row.id === id);
    if (!game) throw new Error(`Game not found: ${id}`);
    store.current = id;
    await writeStore(store);
    return this.list({ status: "available" });
  }
}
