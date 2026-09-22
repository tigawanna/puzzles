"use client";

import { createStore } from "zustand";
import { persist } from "zustand/middleware";
import { celebrate } from "@/lib/strands/confetti";
import { haptic } from "@/lib/strands/haptics";
import { hintCharge } from "@/lib/strands/hints";
import { notify } from "@/lib/strands/notify";
import { playerProgressKey } from "@/lib/strands/player-progress";
import { createContextStore } from "@/lib/strands/stores/create-context-store";
import { defaultPlayerProgress, type PlayerProgressFields } from "@/lib/strands/stores/defaults";
import type { Puzzle } from "@/lib/strands/types";
import { applyStep, canStep, resolvePath } from "@/lib/strands/validate";

/** Player game Zustand store — found words / hints persist per puzzleId in localStorage. */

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
          haptic("selection");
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

          if (result.kind === "too-short") {
            set({
              lastWord: "",
              banner: state.hintedId ? "hint" : "idle",
            });
            return;
          }
          if (result.kind === "theme") {
            haptic("success");
            const nextFound = foundSet.has(result.word.id)
              ? state.foundIds
              : [...state.foundIds, result.word.id];
            set({
              foundIds: nextFound,
              hintedId: state.hintedId === result.word.id ? null : state.hintedId,
              lastWord: result.word.word,
              banner: "found",
            });
            if (nextFound.length === puzzle.words.length) celebrate();
            return;
          }
          if (result.kind === "already-found") {
            set({ lastWord: result.word.word, banner: "found" });
            notify("found", "Already found");
            return;
          }
          if (result.kind === "extra") {
            haptic("nudge");
            set((prev) => ({
              extras: prev.extras.includes(result.played)
                ? prev.extras
                : [...prev.extras, result.played],
              lastWord: result.played,
              banner: "extra",
              extraPath: path,
            }));
            return;
          }
          if (result.kind === "already-extra") {
            set({
              lastWord: result.played,
              banner: "extra",
              extraPath: path,
            });
            notify("extra", "Already counted");
            return;
          }
          if (result.kind === "miss") {
            haptic("error");
            set({
              lastWord: result.played,
              banner: "miss",
              missPath: path,
            });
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
            window.localStorage.removeItem(playerProgressKey(puzzleId));
          }
        },

        hint: (puzzle) => {
          const state = get();
          const foundSet = new Set(state.foundIds);
          const remaining = puzzle.words.filter((word) => !foundSet.has(word.id));
          const next = remaining[0];
          if (!next) {
            notify("found", "Board complete");
            return;
          }
          if (state.hintedId) {
            notify("hint", "Hint already showing");
            return;
          }
          const charge = hintCharge(state.extras.length, state.usedHints, puzzle.wordsPerHint);
          if (charge.available <= 0) {
            const need = charge.wordsPerHint - charge.remainder;
            notify(
              "hint",
              `${charge.remainder} of ${charge.wordsPerHint} extras. Find ${need} more to unlock a hint.`,
            );
            return;
          }
          set({
            usedHints: state.usedHints + 1,
            hintedId: next.id,
            lastWord: "HINT",
            banner: "hint",
          });
          notify("hint", "Hinted letters circled");
        },

        reveal: (puzzle) => {
          const alreadyDone = get().foundIds.length === puzzle.words.length;
          haptic("success");
          set({
            foundIds: puzzle.words.map((word) => word.id),
            currentPath: [],
            hintedId: null,
            lastWord: "REVEALED",
            banner: "found",
            missPath: [],
            extraPath: [],
          });
          if (!alreadyDone) celebrate();
        },

        clearFlashPaths: () => set({ missPath: [], extraPath: [] }),
      }),
      {
        name: playerProgressKey(puzzleId),
        partialize: (state) => ({
          puzzleId: state.puzzleId,
          foundIds: state.foundIds,
          extras: state.extras,
          usedHints: state.usedHints,
          hintedId: state.hintedId,
        }),
      },
    ),
  );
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
