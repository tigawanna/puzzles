import "server-only";

import { migrate } from "drizzle-orm/libsql/migrator";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRemoteDb } from "@/lib/db/http-client";
import { createLocalDb } from "@/lib/db/local-client";
import * as schema from "@/lib/db/schema";
import { DEFAULT_DATABASE_URL, isTursoRemote } from "@/lib/db/turso";
import type { GameRow } from "@/lib/strands/persistence/types";

type AppDatabase = ReturnType<typeof createLocalDb> | ReturnType<typeof createRemoteDb>;

export type { AppDatabase };

/** Anchored to this file — avoids `process.cwd()` which Next traces as the whole project. */
const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(MODULE_DIR, "../..");
const DATA_DIR = path.join(PROJECT_ROOT, "data");
const MIGRATIONS_DIR = path.join(PROJECT_ROOT, "drizzle");
const LEGACY_JSON = path.join(DATA_DIR, "games.json");

let db: AppDatabase | null = null;
let initPromise: Promise<AppDatabase> | null = null;

export function databaseUrl() {
  return process.env.DATABASE_URL?.trim() || DEFAULT_DATABASE_URL;
}

/**
 * `file:./data/puzzles.db` → absolute `file:` under the project root.
 */
export function resolveDatabaseUrl(url: string) {
  if (!url.startsWith("file:")) return url;
  const raw = url.slice("file:".length);
  const absolute = path.isAbsolute(raw) ? raw : path.join(PROJECT_ROOT, raw);
  return `file:${absolute}`;
}

async function importLegacyJson(database: AppDatabase) {
  try {
    const raw = readFileSync(LEGACY_JSON, "utf8");
    const store = JSON.parse(raw) as { current: string; games: GameRow[] };
    if (store.games.length === 0) return;

    for (const game of store.games) {
      await database
        .insert(schema.games)
        .values(game)
        .onConflictDoUpdate({
          target: schema.games.id,
          set: game,
        });
    }

    if (store.current) {
      await database
        .insert(schema.appSettings)
        .values({ key: schema.CURRENT_AVAILABLE_KEY, value: store.current })
        .onConflictDoUpdate({
          target: schema.appSettings.key,
          set: { value: store.current },
        });
    }
  } catch {
    /* no legacy file */
  }
}

function openDb(): AppDatabase {
  const url = databaseUrl();
  const authToken = process.env.DATABASE_AUTH_TOKEN?.trim();

  if (isTursoRemote(url)) {
    if (!authToken) {
      throw new Error("DATABASE_AUTH_TOKEN is required for Turso");
    }
    return createRemoteDb(url, authToken);
  }

  const resolved = resolveDatabaseUrl(url);
  if (resolved.startsWith("file:")) {
    const dir = path.dirname(resolved.slice("file:".length));
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  }

  return createLocalDb(resolved, authToken);
}

async function initialize(): Promise<AppDatabase> {
  const database = openDb();
  const remote = isTursoRemote(databaseUrl());

  // Schema on Turso is applied with `pnpm db:push` / `pnpm db:migrate` —
  // do not migrate on every serverless cold start (tigawanna: push: false).
  if (!remote) {
    await migrate(database, {
      migrationsFolder: MIGRATIONS_DIR,
    });
    const rows = await database.select().from(schema.games).all();
    if (rows.length === 0) await importLegacyJson(database);
  }

  db = database;
  return database;
}

/** Lazy singleton: HTTP Turso vs native local `file:`. */
export async function getDb(): Promise<AppDatabase> {
  if (db) return db;
  initPromise ??= initialize();
  return initPromise;
}
