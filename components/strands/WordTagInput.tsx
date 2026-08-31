"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";

type WordTagInputProps = {
  words: string[];
  maxWords?: number;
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
  hint,
  onAddWord,
  onRemoveWord,
}: WordTagInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = useState("");
  const [focused, setFocused] = useState(false);
  const atMax = words.length >= maxWords;

  function commitInput() {
    if (atMax) return;
    const word = cleanWord(inputValue.trim());
    if (word.length < 4) return;
    if (onAddWord(word)) setInputValue("");
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commitInput();
      return;
    }
    if (event.key === "Backspace" && inputValue === "" && words.length > 0) {
      event.preventDefault();
      onRemoveWord(words[words.length - 1]!);
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text");
    if (!/[\n,\s]/.test(text)) return;
    event.preventDefault();
    const parts = text
      .split(/[\n,\s]+/)
      .map(cleanWord)
      .filter((w) => w.length >= 4);
    const known = new Set(words);
    let added = false;
    for (const word of parts) {
      if (known.size >= maxWords) break;
      if (!known.has(word) && onAddWord(word)) {
        known.add(word);
        added = true;
      }
    }
    if (added) setInputValue("");
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        commitInput();
      }}
      className="w-full min-w-0"
    >
      <div
        data-focused={focused ? "true" : undefined}
        className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-2xl bg-surface px-3 py-1.5 ring-1 ring-inset ring-border data-[focused=true]:ring-2 data-[focused=true]:ring-preview"
      >
        {words.map((word) => (
          <span
            key={word}
            className="inline-flex max-w-full items-center gap-0.5 rounded-md bg-background py-0.5 pl-2.5 pr-1 text-sm font-semibold tracking-wide text-foreground ring-1 ring-inset ring-border"
          >
            <span className="truncate">{word}</span>
            <button
              type="button"
              aria-label={`Remove ${word}`}
              className="shrink-0 rounded-sm p-0.5 text-faint hover:bg-surface hover:text-miss"
              onClick={(event) => {
                event.stopPropagation();
                onRemoveWord(word);
              }}
            >
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        {atMax ? null : (
          <input
            ref={inputRef}
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={words.length === 0 ? "Type a word, press Enter" : "Add another…"}
            autoComplete="off"
            spellCheck={false}
            className="min-w-24 flex-1 bg-transparent py-0.5 text-sm text-foreground outline-none placeholder:text-faint"
          />
        )}
        {hint ? <span className="py-0.5 text-xs text-faint">{hint}</span> : null}
      </div>
    </form>
  );
}
