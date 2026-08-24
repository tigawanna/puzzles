import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { appSettings, CURRENT_AVAILABLE_KEY, games } from "@/lib/db/schema";
import type { GameListResponse, GameRow } from "./types";
import type { GameRepository, ListGamesOptions } from "./repository";

/** Drizzle/libSQL implementation of GameRepository (local file or Turso). */

async function readCurrentId(): Promise<string> {
  const db = await getDb();
  const setting = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, CURRENT_AVAILABLE_KEY))
    .get();
  return setting?.value ?? "";
}

export class DrizzleGameRepository implements GameRepository {
  async list(options?: ListGamesOptions): Promise<GameListResponse> {
    const db = await getDb();
    const rows = options?.status
      ? await db
          .select()
          .from(games)
          .where(eq(games.status, options.status))
          .orderBy(desc(games.updatedAt))
          .all()
      : await db.select().from(games).orderBy(desc(games.updatedAt)).all();

    return {
      current: await readCurrentId(),
      games: rows,
    };
  }

  async get(id: string): Promise<GameRow | null> {
    const db = await getDb();
    return (await db.select().from(games).where(eq(games.id, id)).get()) ?? null;
  }

  async upsert(row: GameRow): Promise<GameRow> {
    const db = await getDb();
    const next: GameRow = {
      ...row,
      updatedAt: row.updatedAt || new Date().toISOString(),
    };
    await db
      .insert(games)
      .values(next)
      .onConflictDoUpdate({
        target: games.id,
        set: next,
      });
    return next;
  }

  async delete(id: string): Promise<void> {
    const db = await getDb();
    await db.delete(games).where(eq(games.id, id));

    const current = await readCurrentId();
    if (current === id) {
      const fallback = await db
        .select()
        .from(games)
        .where(eq(games.status, "available"))
        .orderBy(desc(games.updatedAt))
        .get();
      if (fallback) {
        await db
          .insert(appSettings)
          .values({ key: CURRENT_AVAILABLE_KEY, value: fallback.id })
          .onConflictDoUpdate({
            target: appSettings.key,
            set: { value: fallback.id },
          });
      } else {
        await db.delete(appSettings).where(eq(appSettings.key, CURRENT_AVAILABLE_KEY));
      }
    }
  }

  async getCurrentAvailable(): Promise<GameRow | null> {
    const db = await getDb();
    const currentId = await readCurrentId();
    if (currentId) {
      const current = await db.select().from(games).where(eq(games.id, currentId)).get();
      if (current?.status === "available") return current;
    }
    return (
      (await db
        .select()
        .from(games)
        .where(eq(games.status, "available"))
        .orderBy(desc(games.updatedAt))
        .get()) ?? null
    );
  }

  async setCurrentAvailable(id: string): Promise<GameListResponse> {
    const db = await getDb();
    const game = await db.select().from(games).where(eq(games.id, id)).get();
    if (!game) throw new Error(`Game not found: ${id}`);

    await db
      .insert(appSettings)
      .values({ key: CURRENT_AVAILABLE_KEY, value: id })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: { value: id },
      });

    return this.list({ status: "available" });
  }
}
