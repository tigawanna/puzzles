"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";

type WordTagInputProps = {
  words: string[];
  maxWords?: number;
  /** Max letters for the next word (remaining board capacity). */
  maxLetters?: number;
  hint?: string | null;
  onAddWord: (word: string) => boolean;
  onRemoveWord: (word: string) => void;
};

function cleanWord(value: string) {
  return value.toUpperCase().replace(/[^A-Z]/g, "");
}

export function WordTagInput({
  words,
  maxWords = 7,
  maxLetters = Number.POSITIVE_INFINITY,
  hint,
  onAddWord,
  onRemoveWord,
}: WordTagInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const atMaxWords = words.length >= maxWords;
  const atMaxLetters = maxLetters < 4;
  const atMax = atMaxWords || atMaxLetters;
  const letterCap = Number.isFinite(maxLetters) ? Math.max(0, Math.floor(maxLetters)) : undefined;

  function commitInput() {
    setError(null);
    if (atMax) return;
    const word = cleanWord(inputValue);
    if (word.length === 0) {
      setInputValue("");
      return;
    }
    if (word.length < 4) {
      setError("Words need at least 4 letters");
      return;
    }
    if (letterCap != null && word.length > letterCap) {
      setError(`Only ${letterCap} character${letterCap === 1 ? "" : "s"} left on the board`);
      return;
    }
    if (onAddWord(word)) {
      setInputValue("");
    } else {
      setError("Couldn't add that word");
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === "," || event.key === " ") {
      event.preventDefault();
      commitInput();
    }
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    let next = cleanWord(event.target.value);
    if (letterCap != null && next.length > letterCap) {
      next = next.slice(0, letterCap);
    }
    setInputValue(next);
    if (error) setError(null);
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text");
    if (!/[\n,\s]/.test(text)) return;
    event.preventDefault();
    if (atMax) return;
    const parts = text
      .split(/[\n,\s]+/)
      .map(cleanWord)
      .filter((w) => w.length >= 4);
    const known = new Set(words);
    let capacity = letterCap ?? Number.POSITIVE_INFINITY;
    let added = false;
    for (const word of parts) {
      if (known.size >= maxWords) break;
      if (word.length > capacity) continue;
      if (!known.has(word) && onAddWord(word)) {
        known.add(word);
        capacity -= word.length;
        added = true;
      }
    }
    if (added) {
      setInputValue("");
      setError(null);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        commitInput();
      }}
      className="w-full min-w-0"
    >
      {words.length > 0 ? (
        <div className="mb-2 flex flex-wrap gap-2">
          {words.map((word) => (
            <span
              key={word}
              className="inline-flex max-w-full items-center gap-1 rounded-lg bg-surface py-1 pl-3 pr-1.5 text-base font-semibold tracking-wide text-foreground ring-1 ring-inset ring-border"
            >
              <span className="truncate uppercase">{word}</span>
              <button
                type="button"
                aria-label={`Remove ${word}`}
                className="shrink-0 rounded-sm p-1 text-faint hover:bg-background hover:text-miss"
                onClick={() => onRemoveWord(word)}
              >
                <X className="size-4" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      {atMax ? null : (
        <div
          data-focused={focused ? "true" : undefined}
          data-error={error ? "true" : undefined}
          className="rounded-2xl bg-surface px-3 py-1.5 ring-1 ring-inset ring-border data-[error=true]:ring-miss data-[focused=true]:ring-2 data-[focused=true]:ring-preview data-[error=true]:data-[focused=true]:ring-miss"
        >
          <input
            ref={inputRef}
            value={inputValue}
            maxLength={letterCap}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Type a word, press Enter"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            className="w-full bg-transparent py-2 text-base uppercase text-foreground outline-none placeholder:normal-case placeholder:text-faint"
          />
        </div>
      )}
      {error ? <p className="mt-1.5 text-xs text-miss">{error}</p> : null}
      {hint && !error ? <p className="mt-1.5 text-xs text-faint">{hint}</p> : null}
    </form>
  );
}
