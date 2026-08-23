"use client";

import toast from "react-hot-toast";
import { createStore } from "zustand";
import { persist } from "zustand/middleware";
import { hintCharge } from "@/lib/strands/hints";
import { createContextStore } from "@/lib/strands/stores/create-context-store";
import { defaultPlayerProgress, type PlayerProgressFields } from "@/lib/strands/stores/defaults";
import type { Puzzle } from "@/lib/strands/types";
import { applyStep, canStep, resolvePath } from "@/lib/strands/validate";

/** Player game Zustand store — found words / hints persist per puzzleId in localStorage. */

const PERSIST_KEY = "strands-player-progress";

type BannerTone = "found" | "hint" | "miss" | "extra" | "idle";

type PlayerEphemeral = {
  currentPath: number[];
  helpOpen: boolean;
  difficulty: "easy" | "daily" | "hard";
  lastWord: string;
  banner: BannerTone;
  missPath: number[];
  extraPath: number[];
};

export type PlayerState = PlayerProgressFields &
  PlayerEphemeral & {
    setHelpOpen: (open: boolean) => void;
    setDifficulty: (level: "easy" | "daily" | "hard") => void;
    onCell: (index: number, locked: Set<number>) => void;
    onRelease: (puzzle: Puzzle) => void;
    reset: () => void;
    hint: (puzzle: Puzzle) => void;
    reveal: (puzzle: Puzzle) => void;
    clearFlashPaths: () => void;
  };

function createPlayerStore(puzzleId: string) {
  return createStore<PlayerState>()(
    persist(
      (set, get) => ({
        ...defaultPlayerProgress(puzzleId),
        currentPath: [],
        helpOpen: false,
        difficulty: "easy",
        lastWord: "",
        banner: "idle",
        missPath: [],
        extraPath: [],

        setHelpOpen: (helpOpen) => set({ helpOpen }),
        setDifficulty: (difficulty) => set({ difficulty }),

        onCell: (index, locked) => {
          const { currentPath } = get();
          if (!canStep(currentPath, index, locked)) return;
          set({ currentPath: applyStep(currentPath, index) });
        },

        onRelease: (puzzle) => {
          const state = get();
          const path = state.currentPath;
          if (path.length === 0) return;

          const foundSet = new Set(state.foundIds);
          const extraSet = new Set(state.extras);
          const result = resolvePath(puzzle, path, foundSet, extraSet);

          set({ currentPath: [], missPath: [], extraPath: [] });

          if (result.kind === "theme") {
            set((prev) => ({
              foundIds: prev.foundIds.includes(result.word.id)
                ? prev.foundIds
                : [...prev.foundIds, result.word.id],
              hintedId: prev.hintedId === result.word.id ? null : prev.hintedId,
              lastWord: result.word.word,
              banner: "found",
            }));
            notice(
              "found",
              result.word.isSpangram ? `Spangram · ${result.word.word}` : result.word.word,
            );
            return;
          }
          if (result.kind === "already-found") {
            set({ lastWord: result.word.word, banner: "found" });
            notice("found", "Already found");
            return;
          }
          if (result.kind === "extra") {
            set((prev) => ({
              extras: prev.extras.includes(result.played)
                ? prev.extras
                : [...prev.extras, result.played],
              lastWord: result.played,
              banner: "extra",
              extraPath: path,
            }));
            notice("extra", `Extra · ${result.played}`);
            return;
          }
          if (result.kind === "already-extra") {
            set({
              lastWord: result.played,
              banner: "extra",
              extraPath: path,
            });
            notice("extra", "Already counted");
            return;
          }
          if (result.kind === "miss") {
            set({
              lastWord: result.played,
              banner: "miss",
              missPath: path,
            });
            notice("miss", result.played);
            return;
          }
          set({
            lastWord: "",
            banner: state.hintedId ? "hint" : "idle",
          });
        },

        reset: () => {
          set({
            ...defaultPlayerProgress(puzzleId),
            currentPath: [],
            helpOpen: false,
            lastWord: "",
            banner: "idle",
            missPath: [],
            extraPath: [],
          });
          if (typeof window !== "undefined") {
            window.localStorage.removeItem(PERSIST_KEY);
          }
        },

        hint: (puzzle) => {
          const state = get();
          const foundSet = new Set(state.foundIds);
          const remaining = puzzle.words.filter((word) => !foundSet.has(word.id));
          const next = remaining[0];
          if (!next) {
            toast.success("Board complete");
            return;
          }
          if (state.hintedId) {
            toast("Hint already showing");
            return;
          }
          const charge = hintCharge(state.extras.length, state.usedHints, puzzle.wordsPerHint);
          if (charge.available <= 0) {
            const need = charge.wordsPerHint - charge.remainder;
            toast(
              `${charge.remainder}/${charge.wordsPerHint} extras · find ${need} more to unlock a hint`,
            );
            return;
          }
          set({
            usedHints: state.usedHints + 1,
            hintedId: next.id,
            lastWord: "HINT",
            banner: "hint",
          });
          notice("hint", "Hinted letters circled");
        },

        reveal: (puzzle) => {
          set({
            foundIds: puzzle.words.map((word) => word.id),
            currentPath: [],
            hintedId: null,
            lastWord: "REVEALED",
            banner: "found",
            missPath: [],
            extraPath: [],
          });
        },

        clearFlashPaths: () => set({ missPath: [], extraPath: [] }),
      }),
      {
        name: PERSIST_KEY,
        partialize: (state) => ({
          puzzleId: state.puzzleId,
          foundIds: state.foundIds,
          extras: state.extras,
          usedHints: state.usedHints,
          hintedId: state.hintedId,
        }),
        merge: (persisted, current) => {
          const saved = persisted as Partial<PlayerProgressFields> | undefined;
          if (saved?.puzzleId && saved.puzzleId !== current.puzzleId) {
            return current;
          }
          return { ...current, ...saved };
        },
      },
    ),
  );
}

function notice(kind: "found" | "hint" | "miss" | "extra" | "info", message: string) {
  const color =
    kind === "found"
      ? "var(--strand-found)"
      : kind === "hint"
        ? "var(--hint)"
        : kind === "miss"
          ? "var(--miss)"
          : kind === "extra"
            ? "var(--extra)"
            : "var(--foreground)";
  toast(message, {
    style: {
      background: "var(--surface-raised)",
      color,
      border: `1px solid ${color}`,
      fontFamily: "var(--font-sans)",
    },
  });
}

const { StoreProvider, useStoreContext } = createContextStore<PlayerState>();

export function PlayerStoreProvider({
  children,
  puzzleId,
}: {
  children: React.ReactNode;
  puzzleId: string;
}) {
  return (
    <StoreProvider createStoreFn={() => createPlayerStore(puzzleId)}>{children}</StoreProvider>
  );
}

export { useStoreContext as usePlayerStore };
