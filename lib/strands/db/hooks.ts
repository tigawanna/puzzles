"use client";

import {
  ADMIN_DRAFT_KEY,
  adminDraftCollection,
  PLAYER_PROGRESS_KEY,
  playerProgressCollection,
} from "@/lib/strands/db/client";
import type { AdminDraft, PlayerProgress } from "@/lib/strands/persistence/types";
import type { ThemeWord } from "@/lib/strands/types";
import { CELL_COUNT } from "@/lib/strands/types";
import { eq, useDbClient, useLiveQuery } from "@tanstack/react-db";
import { useCallback, useEffect, useRef } from "react";

export function useAdminDraftCollection() {
  return useDbClient().collection(adminDraftCollection);
}

export function usePlayerProgressCollection() {
  return useDbClient().collection(playerProgressCollection);
}

export function usePersistedAdminDraft() {
  const collection = useAdminDraftCollection();
  const { data } = useLiveQuery({
    query: (q) =>
      q
        .from({ draft: adminDraftCollection })
        .where(({ draft }) => eq(draft.id, ADMIN_DRAFT_KEY))
        .findOne(),
  });

  const draft = data
  const hydrated = useRef(false);

  const persist = useCallback(
    (input: Omit<AdminDraft, "id" | "updatedAt">) => {
      const next: AdminDraft = {
        id: ADMIN_DRAFT_KEY,
        ...input,
        updatedAt: new Date().toISOString(),
      };
      if (collection.has(ADMIN_DRAFT_KEY)) {
        collection.update(ADMIN_DRAFT_KEY, (row) => {
          Object.assign(row, next);
        });
      } else {
        collection.insert(next);
      }
    },
    [collection],
  );

  const clear = useCallback(() => {
    if (collection.has(ADMIN_DRAFT_KEY)) {
      collection.delete(ADMIN_DRAFT_KEY);
    }
  }, [collection]);

  return { draft, persist, clear, hydrated };
}

export function useDebouncedAdminPersist(
  state: Omit<AdminDraft, "id" | "updatedAt">,
  enabled: boolean,
  delayMs = 250,
) {
  const { persist } = usePersistedAdminDraft();
  const timer = useRef<number>(0);

  useEffect(() => {
    if (!enabled) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => persist(state), delayMs);
    return () => window.clearTimeout(timer.current);
  }, [enabled, persist, state, delayMs]);
}

export function defaultAdminDraft(): Omit<AdminDraft, "id" | "updatedAt"> {
  return {
    theme: "SHORE THINGS",
    date: "May 17, 2026",
    difficulty: "easy",
    wordsPerHint: 3,
    letters: "".padEnd(CELL_COUNT, " "),
    words: [] as ThemeWord[],
  };
}

export function adminDraftToEditorState(draft: AdminDraft) {
  return {
    theme: draft.theme,
    date: draft.date,
    difficulty: draft.difficulty,
    wordsPerHint: draft.wordsPerHint,
    letters: draft.letters,
    words: draft.words,
  };
}

export function usePersistedPlayerProgress(puzzleId: string) {
  const collection = usePlayerProgressCollection();
  const { data } = useLiveQuery({
    query: (q) =>
      q
        .from({ progress: playerProgressCollection })
        .where(({ progress }) => eq(progress.id, PLAYER_PROGRESS_KEY)),
  });

  const saved = data[0] as PlayerProgress | undefined;
  const applies = saved?.puzzleId === puzzleId ? saved : undefined;

  const persist = useCallback(
    (input: Omit<PlayerProgress, "id" | "updatedAt" | "puzzleId">) => {
      const next: PlayerProgress = {
        id: PLAYER_PROGRESS_KEY,
        puzzleId,
        ...input,
        updatedAt: new Date().toISOString(),
      };
      if (collection.has(PLAYER_PROGRESS_KEY)) {
        collection.update(PLAYER_PROGRESS_KEY, (row) => {
          Object.assign(row, next);
        });
      } else {
        collection.insert(next);
      }
    },
    [collection, puzzleId],
  );

  const clear = useCallback(() => {
    if (collection.has(PLAYER_PROGRESS_KEY)) {
      collection.delete(PLAYER_PROGRESS_KEY);
    }
  }, [collection]);

  return { progress: applies, persist, clear };
}

export function useDebouncedPlayerPersist(
  puzzleId: string,
  state: Omit<PlayerProgress, "id" | "updatedAt" | "puzzleId">,
  enabled: boolean,
  delayMs = 300,
) {
  const { persist } = usePersistedPlayerProgress(puzzleId);
  const timer = useRef<number>(0);

  useEffect(() => {
    if (!enabled || !puzzleId) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => persist(state), delayMs);
    return () => window.clearTimeout(timer.current);
  }, [enabled, persist, puzzleId, state, delayMs]);
}

export type { AdminDraft, PlayerProgress };
