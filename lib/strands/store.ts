import { promises as fs } from "node:fs";
import path from "node:path";
import { indexEntry, puzzleIssues, type PuzzleIndex } from "./author";
import type { Puzzle } from "./types";

const dir = () => path.join(process.cwd(), "public", "puzzles");

export async function readIndex(): Promise<PuzzleIndex> {
  const raw = await fs.readFile(path.join(dir(), "index.json"), "utf8");
  return JSON.parse(raw) as PuzzleIndex;
}

export async function readPuzzle(id: string): Promise<Puzzle> {
  const raw = await fs.readFile(path.join(dir(), `${id}.json`), "utf8");
  return JSON.parse(raw) as Puzzle;
}

export async function writePuzzle(puzzle: Puzzle, setCurrent = true) {
  const issues = puzzleIssues(puzzle);
  if (issues.length > 0) {
    throw new Error(issues[0]);
  }

  await fs.mkdir(dir(), { recursive: true });
  await fs.writeFile(
    path.join(dir(), `${puzzle.id}.json`),
    `${JSON.stringify(puzzle, null, 2)}\n`,
    "utf8",
  );

  let index: PuzzleIndex;
  try {
    index = await readIndex();
  } catch {
    index = { current: puzzle.id, puzzles: [] };
  }

  const entry = indexEntry(puzzle);
  index.puzzles = [
    entry,
    ...index.puzzles.filter((item) => item.id !== puzzle.id),
  ];
  if (setCurrent) index.current = puzzle.id;
  await fs.writeFile(
    path.join(dir(), "index.json"),
    `${JSON.stringify(index, null, 2)}\n`,
    "utf8",
  );
  return index;
}
