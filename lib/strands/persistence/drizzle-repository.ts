import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { appSettings, CURRENT_AVAILABLE_KEY, games } from "@/lib/db/schema";
import type { GameListResponse, GameRow } from "./types";
import type { GameRepository, ListGamesOptions } from "./repository";

/** Drizzle/SQLite implementation of GameRepository (replaces the old file-backed store). */

function readCurrentId(db: ReturnType<typeof getDb>): string {
  const setting = db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, CURRENT_AVAILABLE_KEY))
    .get();
  return setting?.value ?? "";
}

export class DrizzleGameRepository implements GameRepository {
  async list(options?: ListGamesOptions): Promise<GameListResponse> {
    const db = getDb();
    const rows = options?.status
      ? db
          .select()
          .from(games)
          .where(eq(games.status, options.status))
          .orderBy(desc(games.updatedAt))
          .all()
      : db.select().from(games).orderBy(desc(games.updatedAt)).all();

    return {
      current: readCurrentId(db),
      games: rows,
    };
  }

  async get(id: string): Promise<GameRow | null> {
    const db = getDb();
    return db.select().from(games).where(eq(games.id, id)).get() ?? null;
  }

  async upsert(row: GameRow): Promise<GameRow> {
    const db = getDb();
    const next: GameRow = {
      ...row,
      updatedAt: row.updatedAt || new Date().toISOString(),
    };
    db.insert(games)
      .values(next)
      .onConflictDoUpdate({
        target: games.id,
        set: next,
      })
      .run();
    return next;
  }

  async delete(id: string): Promise<void> {
    const db = getDb();
    db.delete(games).where(eq(games.id, id)).run();

    const current = readCurrentId(db);
    if (current === id) {
      const fallback = db
        .select()
        .from(games)
        .where(eq(games.status, "available"))
        .orderBy(desc(games.updatedAt))
        .get();
      if (fallback) {
        db.insert(appSettings)
          .values({ key: CURRENT_AVAILABLE_KEY, value: fallback.id })
          .onConflictDoUpdate({
            target: appSettings.key,
            set: { value: fallback.id },
          })
          .run();
      } else {
        db.delete(appSettings).where(eq(appSettings.key, CURRENT_AVAILABLE_KEY)).run();
      }
    }
  }

  async getCurrentAvailable(): Promise<GameRow | null> {
    const db = getDb();
    const currentId = readCurrentId(db);
    if (currentId) {
      const current = db.select().from(games).where(eq(games.id, currentId)).get();
      if (current?.status === "available") return current;
    }
    return (
      db
        .select()
        .from(games)
        .where(eq(games.status, "available"))
        .orderBy(desc(games.updatedAt))
        .get() ?? null
    );
  }

  async setCurrentAvailable(id: string): Promise<GameListResponse> {
    const db = getDb();
    const game = db.select().from(games).where(eq(games.id, id)).get();
    if (!game) throw new Error(`Game not found: ${id}`);

    db.insert(appSettings)
      .values({ key: CURRENT_AVAILABLE_KEY, value: id })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value: id },
      })
      .run();

    return this.list({ status: "available" });
  }
}
