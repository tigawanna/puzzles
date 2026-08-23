"use client";

import { DbClient, collectionOptions, localStorageCollectionOptions } from "@tanstack/db";
import { queryCollectionOptions } from "@tanstack/query-db-collection";
import { QueryClient } from "@tanstack/query-core";
import type {
  AdminDraft,
  GameRow,
  PlayerProgress,
} from "@/lib/strands/persistence/types";
import {
  ADMIN_DRAFT_KEY,
  PLAYER_PROGRESS_KEY,
} from "@/lib/strands/persistence/types";

let queryClient: QueryClient | undefined;
let dbClient: DbClient | undefined;

export function getQueryClient() {
  if (!queryClient) {
    queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: 30_000 } },
    });
  }
  return queryClient;
}

export function getDbClient() {
  if (!dbClient) {
    dbClient = new DbClient({ queryClient: getQueryClient() });
  }
  return dbClient;
}

export const adminDraftCollection = collectionOptions("admin-draft", () =>
  localStorageCollectionOptions<AdminDraft>({
    id: "admin-draft",
    storageKey: "strands-admin-draft",
    getKey: (item) => item.id,
  }),
);

export const playerProgressCollection = collectionOptions("player-progress", () =>
  localStorageCollectionOptions<PlayerProgress>({
    id: "player-progress",
    storageKey: "strands-player-progress",
    getKey: (item) => item.id,
  }),
);

export const availableGamesCollection = collectionOptions("available-games", (client) =>
  queryCollectionOptions<GameRow>({
    id: "available-games",
    queryKey: ["games", "available"],
    queryClient: client.requireDependency<QueryClient>("queryClient"),
    queryFn: async () => {
      const res = await fetch("/api/games?status=available");
      if (!res.ok) return [];
      const data = (await res.json()) as { games: GameRow[] };
      return data.games;
    },
    getKey: (item) => item.id,
    onInsert: async ({ transaction }) => {
      const row = transaction.mutations[0]?.modified as GameRow;
      await fetch("/api/games", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game: row }),
      });
    },
    onUpdate: async ({ transaction }) => {
      const row = transaction.mutations[0]?.modified as GameRow;
      await fetch("/api/games", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game: row }),
      });
    },
  }),
);

export { ADMIN_DRAFT_KEY, PLAYER_PROGRESS_KEY };
