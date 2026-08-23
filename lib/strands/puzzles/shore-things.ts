import { assertCompleteCoverage } from "../grid";
import type { Puzzle } from "../types";

/**
 * Letters laid on a row-wise zigzag so each theme word is one contiguous 8-way path.
 * Index = row * 6 + col.
 */
export const shoreThings: Puzzle = {
  id: "shore-things",
  theme: "SHORE THINGS",
  date: "May 17, 2026",
  difficulty: "easy",
  wordsPerHint: 3,
  letters: "TOWELWRUSEVAFINGSHSACLLETLESUNESSALGSSHORESGNIHT",
  words: [
    { id: "towel", word: "TOWEL", path: [0, 1, 2, 3, 4], isSpangram: false },
    { id: "wave", word: "WAVE", path: [5, 11, 10, 9], isSpangram: false },
    {
      id: "surfing",
      word: "SURFING",
      path: [8, 7, 6, 12, 13, 14, 15],
      isSpangram: false,
    },
    { id: "shell", word: "SHELL", path: [16, 17, 23, 22, 21], isSpangram: false },
    {
      id: "castle",
      word: "CASTLE",
      path: [20, 19, 18, 24, 25, 26],
      isSpangram: false,
    },
    {
      id: "sunglasses",
      word: "SUNGLASSES",
      path: [27, 28, 29, 35, 34, 33, 32, 31, 30, 36],
      isSpangram: false,
    },
    {
      id: "shorethings",
      word: "SHORETHINGS",
      path: [37, 38, 39, 40, 41, 47, 46, 45, 44, 43, 42],
      isSpangram: true,
    },
  ],
};

assertCompleteCoverage(shoreThings.words.map((word) => word.path));

if (shoreThings.letters.length !== 48) {
  throw new Error("Puzzle letters must be length 48");
}
