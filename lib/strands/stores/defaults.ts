import type { Puzzle, ThemeWord } from "@/lib/strands/types";
import { CELL_COUNT } from "@/lib/strands/types";

/** Shared initial shapes for editor draft + player progress (Zustand + server loaders). */

export type EditorDraftFields = {
  theme: string;
  date: string;
  difficulty: Puzzle["difficulty"];
  wordsPerHint: number;
  letters: string;
  words: ThemeWord[];
};

export function defaultEditorDraft(): EditorDraftFields {
  return {
    theme: "SHORE THINGS",
    date: "May 17, 2026",
    difficulty: "easy",
    wordsPerHint: 3,
    letters: "".padEnd(CELL_COUNT, " "),
    words: [],
  };
}

export type PlayerProgressFields = {
  puzzleId: string;
  foundIds: string[];
  extras: string[];
  usedHints: number;
  hintedId: string | null;
};

export function defaultPlayerProgress(puzzleId: string): PlayerProgressFields {
  return {
    puzzleId,
    foundIds: [],
    extras: [],
    usedHints: 0,
    hintedId: null,
  };
}
