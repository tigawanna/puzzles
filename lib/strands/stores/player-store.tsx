"use client";

import { createStore } from "zustand";
import { persist } from "zustand/middleware";
import { celebrate } from "@/lib/strands/confetti";
import { wordFromPath } from "@/lib/strands/grid";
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

export type LineFeedback = {
  generation: number;
  played: string;
  reason: string;
  shake: boolean;
};

export type HintFlight = {
  wordId: string;
  generation: number;
};

type PlayerEphemeral = {
  currentPath: number[];
  helpOpen: boolean;
  difficulty: "easy" | "daily" | "hard";
  lastWord: string;
  banner: BannerTone;
  missPath: number[];
  extraPath: number[];
  shakePath: number[];
  feedback: LineFeedback | null;
  hintFlight: HintFlight | null;
  freshIds: string[];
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
    clearHintFlight: () => void;
    clearFresh: () => void;
  };

function createPlayerStore(puzzleId: string) {
  let feedbackGeneration = 0;
  let hintGeneration = 0;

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
        shakePath: [],
        feedback: null,
        hintFlight: null,
        freshIds: [],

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

          set({ currentPath: [], missPath: [], extraPath: [], shakePath: [] });

          const restingBanner = state.hintedId ? "hint" : "idle";
          const reject = (
            played: string,
            reason: string,
            tone: "miss" | "extra" | "shake",
          ) => {
            feedbackGeneration += 1;
            set({
              lastWord: "",
              banner: restingBanner,
              missPath: tone === "miss" ? path : [],
              extraPath: tone === "extra" ? path : [],
              shakePath: path,
              feedback: {
                generation: feedbackGeneration,
                played,
                reason,
                shake: true,
              },
              freshIds: [],
            });
          };

          if (result.kind === "too-short") {
            haptic("error");
            reject(wordFromPath(puzzle.letters, path), "Too short", "miss");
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
              feedback: null,
              freshIds: [result.word.id],
              hintFlight: state.hintedId === result.word.id ? null : state.hintFlight,
            });
            if (nextFound.length === puzzle.words.length) celebrate();
            return;
          }
          if (result.kind === "already-found") {
            haptic("error");
            reject(result.word.word, "Already found", "shake");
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
              feedback: null,
              freshIds: [],
            }));
            return;
          }
          if (result.kind === "already-extra") {
            haptic("error");
            reject(result.played, "Already counted", "extra");
            return;
          }
          if (result.kind === "miss") {
            haptic("error");
            reject(result.played, "Not a word", "miss");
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
            shakePath: [],
            feedback: null,
            hintFlight: null,
            freshIds: [],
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
            feedbackGeneration += 1;
            set({
              feedback: {
                generation: feedbackGeneration,
                played: "",
                reason: "Hint already showing",
                shake: false,
              },
            });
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
          hintGeneration += 1;
          set({
            usedHints: state.usedHints + 1,
            hintedId: next.id,
            lastWord: "",
            banner: "hint",
            feedback: null,
            hintFlight: { wordId: next.id, generation: hintGeneration },
          });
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
            shakePath: [],
            feedback: null,
            hintFlight: null,
            freshIds: puzzle.words.map((word) => word.id),
          });
          if (!alreadyDone) celebrate();
        },

        clearFlashPaths: () => set({ missPath: [], extraPath: [], shakePath: [] }),
        clearHintFlight: () => set({ hintFlight: null }),
        clearFresh: () => set({ freshIds: [] }),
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
