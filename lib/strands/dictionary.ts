/** Enable1 (4+ letters). Same lexicon most US word games use. */
import words from "./english.json";

const lexicon = new Set(words as string[]);

export function isExtraWord(played: string, themeWords: Set<string>) {
  const word = played.toUpperCase();
  if (word.length < 4) return false;
  if (themeWords.has(word)) return false;
  return lexicon.has(word);
}
