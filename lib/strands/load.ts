import type { PuzzleIndex } from "./author";
import { shoreThings } from "./puzzles/shore-things";
import type { Puzzle } from "./types";

export async function loadPublishedPuzzle(): Promise<Puzzle> {
  try {
    const indexRes = await fetch("/puzzles/index.json", { cache: "no-store" });
    if (!indexRes.ok) return shoreThings;
    const index = (await indexRes.json()) as PuzzleIndex;
    const id = index.current || index.puzzles[0]?.id;
    if (!id) return shoreThings;
    const puzzleRes = await fetch(`/puzzles/${id}.json`, { cache: "no-store" });
    if (!puzzleRes.ok) return shoreThings;
    return (await puzzleRes.json()) as Puzzle;
  } catch {
    return shoreThings;
  }
}
