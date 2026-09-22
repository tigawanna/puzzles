import { isExtraWord } from "./dictionary";
import { areAdjacent, wordFromPath } from "./grid";
import type { Puzzle, ResolveResult, ThemeWord } from "./types";

export function canStep(path: number[], next: number, locked: Set<number>) {
  if (locked.has(next)) return false;
  if (path.length === 0) return true;
  const last = path[path.length - 1]!;
  if (path.length >= 2 && path[path.length - 2] === next) return true;
  if (path.includes(next)) return false;
  return areAdjacent(last, next);
}

export function applyStep(path: number[], next: number): number[] {
  if (path.length >= 2 && path[path.length - 2] === next) {
    return path.slice(0, -1);
  }
  return [...path, next];
}

function pathsMatch(a: number[], b: number[]) {
  if (a.length !== b.length) return false;
  if (a.every((index, i) => index === b[i])) return true;
  return a.every((index, i) => index === b[b.length - 1 - i]);
}

export function findThemeWord(puzzle: Puzzle, path: number[]): ThemeWord | undefined {
  return puzzle.words.find((word) => pathsMatch(word.path, path));
}

export function resolvePath(
  puzzle: Puzzle,
  path: number[],
  foundIds: Set<string>,
  extras: Set<string> = new Set(),
): ResolveResult {
  if (path.length < 3) return { kind: "too-short" };

  const played = wordFromPath(puzzle.letters, path);
  const byPath = findThemeWord(puzzle, path);
  const byLetters = puzzle.words.find((word) => word.word === played);
  const matched = byPath ?? byLetters;

  if (matched) {
    if (foundIds.has(matched.id)) return { kind: "already-found", word: matched };
    return { kind: "theme", word: matched };
  }

  const themeWords = new Set(puzzle.words.map((word) => word.word));
  if (isExtraWord(played, themeWords)) {
    if (extras.has(played)) return { kind: "already-extra", played };
    return { kind: "extra", played };
  }

  return { kind: "miss", played };
}
