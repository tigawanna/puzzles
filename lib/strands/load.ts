import { shoreThings } from "./puzzles/shore-things";
import type { Puzzle } from "./types";

export async function loadPublishedPuzzle(): Promise<Puzzle> {
  try {
    const res = await fetch("/api/games/current", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { puzzle: Puzzle };
      return data.puzzle;
    }
  } catch {
    /* fall through */
  }

  try {
    const indexRes = await fetch("/api/games?status=available", { cache: "no-store" });
    if (indexRes.ok) {
      const index = (await indexRes.json()) as {
        current: string;
        games: { id: string }[];
      };
      const id = index.current || index.games[0]?.id;
      if (id) {
        const puzzleRes = await fetch(`/api/games/${id}`, { cache: "no-store" });
        if (puzzleRes.ok) {
          const data = (await puzzleRes.json()) as { puzzle: Puzzle };
          return data.puzzle;
        }
      }
    }
  } catch {
    /* fall through */
  }

  try {
    const legacy = await fetch("/puzzles/shore-things.json", { cache: "no-store" });
    if (legacy.ok) return (await legacy.json()) as Puzzle;
  } catch {
    /* fall through */
  }

  return shoreThings;
}
