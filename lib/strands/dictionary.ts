/** Enable1, including 3-letter words so short extras can charge a hint. */
import words from "./english.json";

const lexicon = new Set(words as string[]);

export function isExtraWord(played: string, themeWords: Set<string>) {
  const word = played.toUpperCase();
  if (word.length < 3) return false;
  if (themeWords.has(word)) return false;
  return lexicon.has(word);
}
