"use client";

/** Read persisted progress for a puzzle without mounting the player store. */

export type ProgressSnapshot = {
  foundCount: number;
  extrasCount: number;
  usedHints: number;
};

function persistKey(puzzleId: string) {
  return `strands-player-progress:${puzzleId}`;
}

export function readProgress(puzzleId: string): ProgressSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(persistKey(puzzleId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      state?: { foundIds?: string[]; extras?: string[]; usedHints?: number };
    };
    const state = parsed.state;
    if (!state) return null;
    return {
      foundCount: state.foundIds?.length ?? 0,
      extrasCount: state.extras?.length ?? 0,
      usedHints: state.usedHints ?? 0,
    };
  } catch {
    return null;
  }
}

export { persistKey as playerProgressKey };
