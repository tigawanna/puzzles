"use client";

import { createStore } from "zustand";
import { persist } from "zustand/middleware";
import {
  autoArrangeWords,
  draftPuzzle,
  fillEmptyCells,
  parseWordList,
  placeWordOnOpenCells,
  wordId,
} from "@/lib/strands/author";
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
  wordListText: string;
  selectedSpangram: string | null;
  suggestedWordLength: number | null;
  currentPath: number[];
  selectedIndex: number | null;
  showGaps: boolean;
  nextIsSpangram: boolean;
  pendingWord: string;
  saving: boolean;
  _hasHydrated: boolean;
};

function wordListTextFor(words: ThemeWord[]) {
  return words.map((word) => word.word).join("\n");
}

export type EditorState = EditorDraftFields &
  EditorEphemeral & {
    setTheme: (theme: string) => void;
    setDate: (date: string) => void;
    setDifficulty: (difficulty: Puzzle["difficulty"]) => void;
    setWordsPerHint: (n: number) => void;
    setLetters: (letters: string) => void;
    setWords: (words: ThemeWord[] | ((prev: ThemeWord[]) => ThemeWord[])) => void;
    setWordListText: (text: string) => void;
    setSelectedSpangram: (word: string | null) => void;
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
    arrangeWords: (shuffle?: boolean) => boolean;
    placeWordRandomly: (word: string) => boolean;
    fillRemaining: () => void;
    clearBoard: () => void;
    clearPersistedDraft: () => void;
    getDraftPuzzle: () => ReturnType<typeof draftPuzzle>;
  };

function createEditorStore(initial: EditorDraftFields, persistLocal: boolean) {
  const initialWordListText = wordListTextFor(initial.words);
  const initialSpangram = initial.words.find((word) => word.isSpangram)?.word ?? null;
  return createStore<EditorState>()(
    persist(
      (set, get) => ({
        ...initial,
        wordListText: initialWordListText,
        selectedSpangram: initialSpangram,
        suggestedWordLength: null,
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
          set((state) => {
            const nextWords = typeof words === "function" ? words(state.words) : words;
            return {
              words: nextWords,
              wordListText: wordListTextFor(nextWords),
              selectedSpangram: nextWords.find((word) => word.isSpangram)?.word ?? null,
            };
          }),
        setWordListText: (wordListText) => set({ wordListText }),
        setSelectedSpangram: (selectedSpangram) =>
          set((state) => ({
            selectedSpangram,
            words: state.words.map((word) => ({
              ...word,
              isSpangram: selectedSpangram ? word.word === selectedSpangram : word.isSpangram,
            })),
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
            const chars = state.letters.split("");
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
            const chars = letters.split("");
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
            wordListText: wordListTextFor([
              ...words.map((item) => (isSpangram ? { ...item, isSpangram: false } : item)),
              { id, word, path, isSpangram },
            ]),
            selectedSpangram: isSpangram
              ? word
              : (words.find((item) => item.isSpangram)?.word ?? null),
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
            wordListText: shoreThings.words.map((word) => word.word).join("\n"),
            selectedSpangram: shoreThings.words.find((word) => word.isSpangram)?.word ?? null,
            suggestedWordLength: null,
            currentPath: [],
            selectedIndex: null,
          });
          notify("info", "Loaded shore-things");
        },

        arrangeWords: (shuffle = false) => {
          const state = get();
          const parsedWords = parseWordList(state.wordListText);
          if (parsedWords.length === 0) {
            notify("miss", "Add words in the list first");
            return false;
          }
          const arrangement = autoArrangeWords(parsedWords, {
            seed: Date.now(),
            spangram: state.selectedSpangram,
            preserveOrder: !shuffle,
          });
          set({
            letters: arrangement.letters,
            words: arrangement.words,
            selectedSpangram:
              arrangement.words.find((word) => word.isSpangram)?.word ?? state.selectedSpangram,
            suggestedWordLength: arrangement.suggestedWordLength,
            currentPath: [],
            selectedIndex: null,
            pendingWord: "",
            nextIsSpangram: false,
          });
          if (arrangement.failed.length > 0) {
            notify(
              "miss",
              `Placed ${arrangement.words.length}; could not fit ${arrangement.failed.join(", ")}`,
            );
          } else {
            notify(
              "found",
              shuffle
                ? `Rearranged into 6 x ${arrangement.rows}`
                : `Arranged into 6 x ${arrangement.rows}`,
            );
          }
          return arrangement.failed.length === 0;
        },

        placeWordRandomly: (inputWord) => {
          const state = get();
          const word = inputWord.toUpperCase().replace(/[^A-Z]/g, "");
          if (word.length < 4) {
            notify("miss", "Words need at least 4 letters");
            return false;
          }
          if (state.words.some((item) => item.word === word)) {
            notify("info", "That word is already on the board");
            return false;
          }
          const placed = placeWordOnOpenCells(state.letters, state.words, word, {
            seed: Date.now(),
            isSpangram:
              state.selectedSpangram != null ? state.selectedSpangram === word : undefined,
          });
          if (!placed) {
            notify("miss", "No open path fits that word right now");
            return false;
          }
          const nextWords = placed.word.isSpangram
            ? state.words.map((item) => ({ ...item, isSpangram: false })).concat(placed.word)
            : [...state.words, placed.word];
          set({
            letters: placed.letters,
            words: nextWords,
            wordListText: wordListTextFor(nextWords),
            selectedSpangram: nextWords.find((item) => item.isSpangram)?.word ?? null,
            currentPath: [],
            selectedIndex: null,
            pendingWord: "",
            nextIsSpangram: false,
          });
          notify("found", `Placed · ${word}`);
          return true;
        },

        fillRemaining: () => {
          set((state) => ({ letters: fillEmptyCells(state.letters) }));
          notify("info", "Filled empty cells");
        },

        clearBoard: () =>
          set({
            letters: "".padEnd(CELL_COUNT, " "),
            words: [],
            wordListText: "",
            selectedSpangram: null,
            suggestedWordLength: null,
            selectedIndex: null,
            currentPath: [],
          }),

        clearPersistedDraft: () => {
          set({
            ...defaultEditorDraft(),
            wordListText: "",
            selectedSpangram: null,
            suggestedWordLength: null,
            currentPath: [],
            selectedIndex: null,
          });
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
