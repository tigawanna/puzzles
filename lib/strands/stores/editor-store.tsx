"use client";

import { createStore } from "zustand";
import { persist } from "zustand/middleware";
import {
  autoArrangeWords,
  defaultSpangramWord,
  draftPuzzle,
  fillEmptyCells,
  parseWordList,
  placeWordOnOpenCells,
  wordId,
} from "@/lib/strands/author";
import { pathSpansOppositeEdges, wordFromPath } from "@/lib/strands/grid";
import { haptic } from "@/lib/strands/haptics";
import { notify } from "@/lib/strands/notify";
import { shoreThings } from "@/lib/strands/puzzles/shore-things";
import { defaultEditorDraft, type EditorDraftFields } from "@/lib/strands/stores/defaults";
import { createContextStore } from "@/lib/strands/stores/create-context-store";
import { CELL_COUNT, type Puzzle, type ThemeWord } from "@/lib/strands/types";
import { applyStep, canStep } from "@/lib/strands/validate";

const ARRANGE_ATTEMPTS = 24;
const OPEN_CELL_ATTEMPTS = 48;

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

function tryArrangeWords(
  parsedWords: string[],
  options: {
    shuffle: boolean;
    spangram: string | null;
    minCellCount: number;
  },
) {
  const attempts = options.shuffle ? ARRANGE_ATTEMPTS : 1;
  const baseSeed = Date.now();
  for (let i = 0; i < attempts; i += 1) {
    const next = autoArrangeWords(parsedWords, {
      seed: baseSeed + i * 104729,
      spangram: options.spangram,
      preserveOrder: !options.shuffle,
      minCellCount: options.minCellCount,
      preferTop: !options.shuffle,
    });
    if (next.failed.length === 0) return next;
  }
  return null;
}

function openCellCount(letters: string, words: ThemeWord[]) {
  const locked = words.reduce((sum, word) => sum + word.path.length, 0);
  return Math.max(0, letters.length - locked);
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
    removeWordFromBoard: (word: string) => void;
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
        setSelectedSpangram: (selectedSpangram) => {
          const state = get();
          const word = selectedSpangram?.toUpperCase().replace(/[^A-Z]/g, "") || null;
          if (!word) {
            set({
              selectedSpangram: null,
              words: state.words.map((item) => ({ ...item, isSpangram: false })),
            });
            return;
          }

          const onBoard = state.words.find((item) => item.word === word);
          if (onBoard && pathSpansOppositeEdges(onBoard.path, state.letters.length)) {
            set({
              selectedSpangram: word,
              words: state.words.map((item) => ({ ...item, isSpangram: item.word === word })),
            });
            return;
          }

          const parsed = parseWordList(state.wordListText);
          if (!parsed.includes(word)) {
            set({
              selectedSpangram: word,
              words: state.words.map((item) => ({ ...item, isSpangram: item.word === word })),
            });
            return;
          }

          const arrangement = tryArrangeWords(parsed, {
            shuffle: true,
            spangram: word,
            minCellCount: Math.max(CELL_COUNT, state.letters.length),
          });
          if (!arrangement) {
            set({
              selectedSpangram: word,
              words: state.words.map((item) => ({ ...item, isSpangram: item.word === word })),
            });
            notify("miss", "Couldn't place that spangram across the board");
            return;
          }

          const span = arrangement.words.find((item) => item.isSpangram);
          if (span && !pathSpansOppositeEdges(span.path, arrangement.letters.length)) {
            notify("miss", "That word is too short to reach both sides");
          }
          set({
            letters: arrangement.letters,
            words: arrangement.words,
            selectedSpangram: span?.word ?? word,
            suggestedWordLength: arrangement.suggestedWordLength,
            currentPath: [],
            selectedIndex: null,
            pendingWord: "",
            nextIsSpangram: false,
          });
        },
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
        },

        arrangeWords: (shuffle = false) => {
          const state = get();
          const parsedWords = parseWordList(state.wordListText);
          if (parsedWords.length === 0) {
            notify("miss", "Add words in the list first");
            return false;
          }
          const arrangement = tryArrangeWords(parsedWords, {
            shuffle,
            spangram: state.selectedSpangram,
            minCellCount: Math.max(CELL_COUNT, state.letters.length),
          });
          if (!arrangement) {
            notify("miss", "Not arrangeable — remove one word and add it later");
            return false;
          }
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
          return true;
        },

        placeWordRandomly: (inputWord) => {
          const state = get();
          const word = inputWord.toUpperCase().replace(/[^A-Z]/g, "");
          if (word.length < 4) {
            notify("miss", "Words need at least 4 letters");
            return false;
          }
          if (state.words.some((item) => item.word === word)) {
            return false;
          }
          const listed = parseWordList(state.wordListText);
          const letterTotal = listed.reduce((sum, item) => sum + item.length, 0);
          const capacity = CELL_COUNT - letterTotal;
          if (word.length > capacity) {
            notify(
              "miss",
              capacity <= 0
                ? "Board is full"
                : `Only ${capacity} character${capacity === 1 ? "" : "s"} left on the board`,
            );
            return false;
          }
          const nextList = listed.includes(word) ? listed : [...listed, word];
          const minCellCount = Math.max(CELL_COUNT, state.letters.length);
          const prospectiveSpangram = defaultSpangramWord(nextList, state.selectedSpangram);

          // Prefer packing into leftover open cells before a full reshuffle.
          // A new spangram has to be placed across the board first, with the other words around it.
          if (
            prospectiveSpangram !== word &&
            !listed.includes(word) &&
            word.length <= openCellCount(state.letters, state.words)
          ) {
            const baseSeed = Date.now();
            for (let i = 0; i < OPEN_CELL_ATTEMPTS; i += 1) {
              const placed = placeWordOnOpenCells(state.letters, state.words, word, {
                seed: baseSeed + i * 7919,
                isSpangram: false,
              });
              if (!placed) continue;
              const nextWords = [...state.words, placed.word];
              const nextSpangram = defaultSpangramWord(
                nextWords.map((item) => item.word),
                state.selectedSpangram,
              );
              set({
                letters: placed.letters,
                words: nextWords.map((item) => ({
                  ...item,
                  isSpangram: item.word === nextSpangram,
                })),
                wordListText: nextList.join("\n"),
                selectedSpangram: nextSpangram,
                suggestedWordLength:
                  openCellCount(placed.letters, nextWords) >= 4
                    ? openCellCount(placed.letters, nextWords)
                    : null,
                currentPath: [],
                selectedIndex: null,
                pendingWord: "",
                nextIsSpangram: false,
              });
              return true;
            }
          }

          const spangram = defaultSpangramWord(nextList, state.selectedSpangram);
          const arrangement = tryArrangeWords(nextList, {
            shuffle: true,
            spangram,
            minCellCount,
          });
          if (!arrangement) {
            notify("miss", "Couldn't fit that word on the grid");
            return false;
          }
          set({
            letters: arrangement.letters,
            words: arrangement.words,
            wordListText: nextList.join("\n"),
            selectedSpangram: arrangement.words.find((item) => item.isSpangram)?.word ?? spangram,
            suggestedWordLength: arrangement.suggestedWordLength,
            currentPath: [],
            selectedIndex: null,
            pendingWord: "",
            nextIsSpangram: false,
          });
          return true;
        },

        removeWordFromBoard: (word) => {
          set((state) => {
            const target = state.words.find((item) => item.word === word);
            if (!target) return {};
            const chars = state.letters.split("");
            for (const index of target.path) chars[index] = " ";
            const nextWords = state.words.filter((item) => item.word !== word);
            const nextSpangram = defaultSpangramWord(
              nextWords.map((item) => item.word),
              state.selectedSpangram === word ? null : state.selectedSpangram,
            );
            return {
              letters: chars.join(""),
              words: nextWords.map((item) => ({
                ...item,
                isSpangram: item.word === nextSpangram,
              })),
              selectedSpangram: nextSpangram,
            };
          });
        },

        fillRemaining: () => {
          set((state) => ({ letters: fillEmptyCells(state.letters) }));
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
