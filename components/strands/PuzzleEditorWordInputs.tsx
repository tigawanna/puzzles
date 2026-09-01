"use client";

type PuzzleEditorWordInputsProps = {
  values: string[];
  rowIds: string[];
  placedWords: { word: string; isSpangram?: boolean }[];
  selectedSpangram: string | null;
  onChange: (index: number, value: string) => void;
  onPlace: (word: string) => void;
  onMakeSpangram: (word: string) => void;
  onRemove: (word: string) => void;
  onAddRow: () => void;
};

export function PuzzleEditorWordInputs({
  values,
  rowIds,
  placedWords,
  selectedSpangram,
  onChange,
  onPlace,
  onMakeSpangram,
  onRemove,
  onAddRow,
}: PuzzleEditorWordInputsProps) {
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="space-y-1.5 overflow-y-auto overscroll-contain pb-2 pr-1">
        {values.map((value, index) => {
          const cleaned = value.toUpperCase().replace(/[^A-Z]/g, "");
          const placed = placedWords.some((word) => word.word === cleaned);
          const isSpangram =
            cleaned && placedWords.some((word) => word.word === cleaned && word.isSpangram);
          return (
            <div
              key={rowIds[index]!}
              className="rounded-xl bg-background px-3 py-2 ring-1 ring-inset ring-border"
            >
              <input
                value={value}
                onChange={(event) => onChange(index, event.target.value)}
                placeholder={`Word ${index + 1}`}
                className="w-full bg-transparent text-base font-semibold tracking-wide text-foreground outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                <button
                  type="button"
                  disabled={!cleaned || placed}
                  className="rounded-full bg-surface px-2.5 py-1 ring-1 ring-border disabled:opacity-40"
                  onClick={() => onPlace(cleaned)}
                >
                  {placed ? "Placed" : "Place"}
                </button>
                <button
                  type="button"
                  disabled={!cleaned}
                  className="rounded-full bg-surface px-2.5 py-1 ring-1 ring-border disabled:opacity-40"
                  onClick={() => onMakeSpangram(cleaned)}
                >
                  {isSpangram || selectedSpangram === cleaned ? "Spangram" : "Make span"}
                </button>
                {placed ? (
                  <button
                    type="button"
                    className="rounded-full bg-surface px-2.5 py-1 text-miss ring-1 ring-border"
                    onClick={() => onRemove(cleaned)}
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className="shrink-0 rounded-full bg-background px-3 py-1.5 text-sm ring-1 ring-border"
        onClick={onAddRow}
      >
        Add word row
      </button>
    </div>
  );
}
