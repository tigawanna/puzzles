"use client";

import { useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  draftPuzzle,
  fillEmptyCells,
  parseWordList,
  puzzleIssues,
} from "@/lib/strands/author";
import { wordFromPath } from "@/lib/strands/grid";
import { publishPuzzleAction, saveDraftAction } from "@/lib/strands/actions/games";
import { notify } from "@/lib/strands/notify";
import { useEditorStore } from "@/lib/strands/stores/editor-store";
import { COLS } from "@/lib/strands/types";

function createRowId() {
  return crypto.randomUUID();
}

function formatPuzzleDate(date = new Date()) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function usePuzzleEditorController() {
  const {
    theme,
    letters,
    words,
    wordListText,
    selectedSpangram,
    suggestedWordLength,
    currentPath,
    selectedIndex,
    showGaps,
    saving,
    setTheme,
    setWords,
    setWordListText,
    setSelectedSpangram,
    setSelectedIndex,
    toggleShowGaps,
    setPendingWord,
    setSaving,
    onCell,
    clearPath,
    setCellLetter,
    onRelease,
    loadExample,
    arrangeWords,
    placeWordRandomly,
    fillRemaining,
    clearBoard,
    clearPersistedDraft,
  } = useEditorStore(
    useShallow((state) => ({
      theme: state.theme,
      letters: state.letters,
      words: state.words,
      wordListText: state.wordListText,
      selectedSpangram: state.selectedSpangram,
      suggestedWordLength: state.suggestedWordLength,
      currentPath: state.currentPath,
      selectedIndex: state.selectedIndex,
      showGaps: state.showGaps,
      saving: state.saving,
      setTheme: state.setTheme,
      setWords: state.setWords,
      setWordListText: state.setWordListText,
      setSelectedSpangram: state.setSelectedSpangram,
      setSelectedIndex: state.setSelectedIndex,
      toggleShowGaps: state.toggleShowGaps,
      setPendingWord: state.setPendingWord,
      setSaving: state.setSaving,
      onCell: state.onCell,
      clearPath: state.clearPath,
      setCellLetter: state.setCellLetter,
      onRelease: state.onRelease,
      loadExample: state.loadExample,
      arrangeWords: state.arrangeWords,
      placeWordRandomly: state.placeWordRandomly,
      fillRemaining: state.fillRemaining,
      clearBoard: state.clearBoard,
      clearPersistedDraft: state.clearPersistedDraft,
    })),
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [wordRowIds, setWordRowIds] = useState(() => Array.from({ length: 7 }, createRowId));

  const locked = useMemo(() => new Set(words.flatMap((word) => word.path)), [words]);
  const draft = useMemo(
    () =>
      draftPuzzle({
        theme,
        date: formatPuzzleDate(),
        difficulty: "easy",
        wordsPerHint: 3,
        letters,
        words,
      }),
    [theme, letters, words],
  );
  const issues = puzzleIssues(draft);
  const gapCount = letters.length - locked.size;
  const rows = Math.ceil(Math.max(letters.length, COLS) / COLS);
  const parsedWords = useMemo(() => parseWordList(wordListText), [wordListText]);
  const liveWord =
    currentPath.length > 0 ? wordFromPath(letters, currentPath).replace(/ /g, "·") : "";
  const wordInputs = useMemo(() => {
    const lines = wordListText ? wordListText.split("\n") : [];
    while (lines.length < 7) lines.push("");
    return lines;
  }, [wordListText]);

  if (wordRowIds.length < wordInputs.length) {
    setWordRowIds([
      ...wordRowIds,
      ...Array.from({ length: wordInputs.length - wordRowIds.length }, createRowId),
    ]);
  } else if (wordRowIds.length > wordInputs.length) {
    setWordRowIds(wordRowIds.slice(0, wordInputs.length));
  }

  const letterTotal = parsedWords.reduce((sum, word) => sum + word.length, 0);

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (words.length === 0 && letters.trim() === "") return;
      event.preventDefault();
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [letters, words.length]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (currentPath.length === 0 && selectedIndex == null) return;
      event.preventDefault();
      clearPath();
      setPendingWord("");
      setSelectedIndex(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clearPath, currentPath.length, selectedIndex, setPendingWord, setSelectedIndex]);

  async function saveDraftRemote() {
    const filledLetters = fillEmptyCells(letters);
    const puzzle = draftPuzzle({
      theme,
      date: draft.date,
      difficulty: draft.difficulty,
      wordsPerHint: draft.wordsPerHint,
      letters: filledLetters,
      words,
    });
    setSaving(true);
    try {
      const result = await saveDraftAction(puzzle);
      if (!result.ok) {
        notify("miss", result.error);
        return;
      }
      notify("found", "Draft saved on server");
    } catch {
      notify("miss", "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    const filledLetters = fillEmptyCells(letters);
    const toPublish = draftPuzzle({
      theme,
      date: draft.date,
      difficulty: draft.difficulty,
      wordsPerHint: draft.wordsPerHint,
      letters: filledLetters,
      words,
    });
    const publishIssues = puzzleIssues(toPublish);
    if (publishIssues.length > 0) {
      notify("miss", publishIssues[0]!);
      return;
    }
    setSaving(true);
    try {
      const result = await publishPuzzleAction(toPublish);
      if (!result.ok) {
        notify("miss", result.error);
        return;
      }
      clearPersistedDraft();
      notify("found", `Published · ${result.id}`);
    } catch {
      notify("miss", "Save failed");
    } finally {
      setSaving(false);
    }
  }

  function updateWordInput(index: number, value: string) {
    const lines = wordListText ? wordListText.split("\n") : [];
    while (lines.length < 7) lines.push("");
    lines[index] = value.toUpperCase().replace(/[^A-Z]/g, "");
    while (lines.length > 7 && !lines.at(-1)?.trim()) lines.pop();
    setWordListText(lines.join("\n"));
  }

  function addWordInput() {
    const lines = wordListText ? wordListText.split("\n") : [];
    setWordListText([...lines, ""].join("\n"));
  }

  return {
    theme,
    letters,
    words,
    selectedSpangram,
    suggestedWordLength,
    currentPath,
    selectedIndex,
    showGaps,
    saving,
    setTheme,
    setWords,
    setSelectedSpangram,
    setSelectedIndex,
    toggleShowGaps,
    onCell,
    setCellLetter,
    onRelease,
    loadExample,
    arrangeWords,
    placeWordRandomly,
    fillRemaining,
    clearBoard,
    clearPersistedDraft,
    menuOpen,
    setMenuOpen,
    locked,
    issues,
    gapCount,
    rows,
    parsedWords,
    liveWord,
    wordInputs,
    wordRowIds,
    letterTotal,
    saveDraftRemote,
    publish,
    updateWordInput,
    addWordInput,
  };
}
