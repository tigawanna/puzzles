import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import * as schema from "@/lib/db/schema";
import type { GameRow } from "@/lib/strands/persistence/types";

/** SQLite path for the live game store (replaces data/games.json). */
const dbPath = () => path.join(process.cwd(), "data", "puzzles.db");
/** Pre-Drizzle JSON store — only read once to seed an empty DB. */
const legacyJsonPath = () => path.join(process.cwd(), "data", "games.json");

let db: ReturnType<typeof drizzle<typeof schema>> | null = null;
let initialized = false;

/** One-shot migration: upsert games.json into SQLite when the DB has no rows yet. */
function importLegacyJson(database: ReturnType<typeof drizzle<typeof schema>>) {
  try {
    const raw = readFileSync(legacyJsonPath(), "utf8");
    const store = JSON.parse(raw) as { current: string; games: GameRow[] };
    if (store.games.length === 0) return;

    for (const game of store.games) {
      database
        .insert(schema.games)
        .values(game)
        .onConflictDoUpdate({
          target: schema.games.id,
          set: game,
        })
        .run();
    }

    // Preserve which puzzle was the "current available" daily.
    if (store.current) {
      database
        .insert(schema.appSettings)
        .values({ key: schema.CURRENT_AVAILABLE_KEY, value: store.current })
        .onConflictDoUpdate({
          target: schema.appSettings.key,
          set: { value: store.current },
        })
        .run();
    }
  } catch {
    /* no legacy file */
  }
}

/** Open DB, run migrations, and import legacy JSON if this is a fresh database. */
function ensureInitialized() {
  if (initialized) return;

  const dir = path.dirname(dbPath());
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

  const sqlite = new Database(dbPath());
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });

  const count = db.select().from(schema.games).all().length;
  if (count === 0) importLegacyJson(db);

  initialized = true;
}

/** Lazy singleton accessor used by the Drizzle repository. */
export function getDb() {
  ensureInitialized();
  if (!db) throw new Error("Database failed to initialize");
  return db;
}
