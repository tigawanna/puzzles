"use client";

import { createStore } from "zustand";
import { persist } from "zustand/middleware";
import { draftPuzzle, fillEmptyCells, wordId } from "@/lib/strands/author";
import { wordFromPath } from "@/lib/strands/grid";
import { haptic } from "@/lib/strands/haptics";
import { notify } from "@/lib/strands/notify";
import { shoreThings } from "@/lib/strands/puzzles/shore-things";
import { defaultEditorDraft, type EditorDraftFields } from "@/lib/strands/stores/defaults";
import { createContextStore } from "@/lib/strands/stores/create-context-store";
import { CELL_COUNT, type Puzzle, type ThemeWord } from "@/lib/strands/types";
import { applyStep, canStep } from "@/lib/strands/validate";

/** Admin editor Zustand store — draft fields persist in localStorage; save/publish go through server actions. */

const PERSIST_KEY = "strands-admin-draft";

type EditorEphemeral = {
  currentPath: number[];
  selectedIndex: number | null;
  showGaps: boolean;
  nextIsSpangram: boolean;
  pendingWord: string;
  saving: boolean;
  _hasHydrated: boolean;
};

export type EditorState = EditorDraftFields &
  EditorEphemeral & {
    setTheme: (theme: string) => void;
    setDate: (date: string) => void;
    setDifficulty: (difficulty: Puzzle["difficulty"]) => void;
    setWordsPerHint: (n: number) => void;
    setLetters: (letters: string) => void;
    setWords: (words: ThemeWord[] | ((prev: ThemeWord[]) => ThemeWord[])) => void;
    setSelectedIndex: (index: number | null) => void;
    toggleShowGaps: () => void;
    setPendingWord: (word: string) => void;
    setNextIsSpangram: (value: boolean) => void;
    setSaving: (saving: boolean) => void;
    onCell: (index: number, locked: Set<number>) => void;
    clearPath: () => void;
    setCellLetter: (index: number, letter: string, locked: Set<number>) => void;
    commitPath: (path: number[], locked: Set<number>, wordOverride?: string) => boolean;
    onRelease: (locked: Set<number>) => void;
    loadExample: () => void;
    fillRemaining: () => void;
    clearBoard: () => void;
    clearPersistedDraft: () => void;
    getDraftPuzzle: () => ReturnType<typeof draftPuzzle>;
  };

function createEditorStore(initial: EditorDraftFields, persistLocal: boolean) {
  return createStore<EditorState>()(
    persist(
      (set, get) => ({
        ...initial,
        currentPath: [],
        selectedIndex: null,
        showGaps: true,
        nextIsSpangram: false,
        pendingWord: "",
        saving: false,
        _hasHydrated: false,

        setTheme: (theme) => set({ theme: theme.toUpperCase() }),
        setDate: (date) => set({ date }),
        setDifficulty: (difficulty) => set({ difficulty }),
        setWordsPerHint: (wordsPerHint) => set({ wordsPerHint }),
        setLetters: (letters) => set({ letters }),
        setWords: (words) =>
          set((state) => ({
            words: typeof words === "function" ? words(state.words) : words,
          })),
        setSelectedIndex: (selectedIndex) => set({ selectedIndex }),
        toggleShowGaps: () => set((state) => ({ showGaps: !state.showGaps })),
        setPendingWord: (pendingWord) => set({ pendingWord: pendingWord.toUpperCase() }),
        setNextIsSpangram: (nextIsSpangram) => set({ nextIsSpangram }),
        setSaving: (saving) => set({ saving }),

        onCell: (index, locked) => {
          const { currentPath } = get();
          if (!canStep(currentPath, index, locked)) return;
          haptic("selection");
          set({
            currentPath: applyStep(currentPath, index),
            selectedIndex: null,
          });
        },

        clearPath: () => set({ currentPath: [] }),

        setCellLetter: (index, letter, locked) => {
          if (locked.has(index)) return;
          set((state) => {
            const chars = state.letters.padEnd(CELL_COUNT, " ").split("");
            chars[index] = letter ? letter.toUpperCase() : " ";
            return { letters: chars.join("") };
          });
        },

        commitPath: (path, locked, wordOverride) => {
          if (path.length < 4) {
            notify("miss", "Words need at least 4 letters");
            return false;
          }
          const { letters, words, nextIsSpangram } = get();
          const fromGrid = wordFromPath(letters, path);
          let word = (wordOverride || fromGrid).toUpperCase().replace(/[^A-Z]/g, "");
          let nextLetters = letters;

          if (wordOverride) {
            if (word.length !== path.length) {
              notify("miss", `Path is ${path.length} cells; word is ${word.length} letters`);
              return false;
            }
            const chars = letters.padEnd(CELL_COUNT, " ").split("");
            path.forEach((index, i) => {
              chars[index] = word[i]!;
            });
            nextLetters = chars.join("");
          } else if (/[^A-Z]/.test(fromGrid) || fromGrid.length !== path.length) {
            notify("miss", "Type letters into the path first, or enter the word below");
            return false;
          } else {
            word = fromGrid;
          }

          const id = wordId(
            word,
            words.map((item) => item.id),
          );
          const isSpangram = nextIsSpangram;
          set({
            letters: nextLetters,
            words: [
              ...words.map((item) => (isSpangram ? { ...item, isSpangram: false } : item)),
              { id, word, path, isSpangram },
            ],
            nextIsSpangram: false,
            pendingWord: "",
            currentPath: [],
          });
          notify("found", isSpangram ? `Spangram · ${word}` : word);
          return true;
        },

        onRelease: (locked) => {
          const { currentPath, pendingWord, commitPath } = get();
          if (currentPath.length === 0) return;
          if (pendingWord.trim()) {
            commitPath(currentPath, locked, pendingWord);
            return;
          }
          commitPath(currentPath, locked);
        },

        loadExample: () => {
          set({
            theme: shoreThings.theme,
            date: shoreThings.date,
            difficulty: shoreThings.difficulty,
            wordsPerHint: shoreThings.wordsPerHint,
            letters: shoreThings.letters,
            words: shoreThings.words,
            currentPath: [],
            selectedIndex: null,
          });
          notify("info", "Loaded shore-things");
        },

        fillRemaining: () => {
          set((state) => ({ letters: fillEmptyCells(state.letters) }));
          notify("info", "Filled empty cells");
        },

        clearBoard: () =>
          set({
            letters: "".padEnd(CELL_COUNT, " "),
            words: [],
            selectedIndex: null,
            currentPath: [],
          }),

        clearPersistedDraft: () => {
          set({ ...defaultEditorDraft(), currentPath: [], selectedIndex: null });
          if (typeof window !== "undefined") {
            window.localStorage.removeItem(PERSIST_KEY);
          }
        },

        getDraftPuzzle: () => {
          const { theme, date, difficulty, wordsPerHint, letters, words } = get();
          return draftPuzzle({
            theme,
            date,
            difficulty,
            wordsPerHint,
            letters,
            words,
          });
        },
      }),
      {
        name: persistLocal ? PERSIST_KEY : `${PERSIST_KEY}:session`,
        storage: persistLocal
          ? undefined
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            },
        partialize: (state) => ({
          theme: state.theme,
          date: state.date,
          difficulty: state.difficulty,
          wordsPerHint: state.wordsPerHint,
          letters: state.letters,
          words: state.words,
        }),
        merge: (persisted, current) => {
          if (!persistLocal) return current;
          return {
            ...current,
            ...(persisted as Partial<EditorDraftFields>),
          };
        },
        onRehydrateStorage: () => (state, error) => {
          if (error || !state) return;
          state._hasHydrated = true;
          if (!persistLocal) return;
          const draft = state as EditorDraftFields;
          if (draft.words.length > 0 || draft.letters.trim() !== "") {
            notify("info", "Restored your local draft");
          }
        },
      },
    ),
  );
}

const { StoreProvider, useStoreContext } = createContextStore<EditorState>();

export function EditorStoreProvider({
  children,
  initialDraft,
  persistLocal = true,
}: {
  children: React.ReactNode;
  initialDraft?: EditorDraftFields | null;
  persistLocal?: boolean;
}) {
  return (
    <StoreProvider
      createStoreFn={() =>
        createEditorStore({ ...defaultEditorDraft(), ...initialDraft }, persistLocal)
      }
    >
      {children}
    </StoreProvider>
  );
}

export { useStoreContext as useEditorStore };
