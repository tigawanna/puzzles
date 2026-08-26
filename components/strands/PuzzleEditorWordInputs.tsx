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
}: PuzzleEditorWordInputsProps) {
  return (
    <section className="min-h-0 space-y-3 lg:col-start-3 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:self-start">
      <div className="max-h-[min(70dvh,36rem)] space-y-1.5 overflow-y-auto overscroll-contain pb-4 pr-1 lg:max-h-[calc(100dvh-3rem)]">
        {values.map((value, index) => {
          const cleaned = value.toUpperCase().replace(/[^A-Z]/g, "");
          const placed = placedWords.some((word) => word.word === cleaned);
          const isSpangram =
            cleaned && placedWords.some((word) => word.word === cleaned && word.isSpangram);
          return (
            <div
              key={rowIds[index]!}
              className="rounded-xl bg-surface px-3 py-2 ring-1 ring-inset ring-border"
            >
              <input
                value={value}
                onChange={(event) => onChange(index, event.target.value)}
                placeholder={`Word ${index + 1}`}
                className="w-full bg-transparent text-sm font-semibold tracking-wide text-foreground outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                <button
                  type="button"
                  disabled={!cleaned || placed}
                  className="rounded-full bg-background px-2.5 py-1 ring-1 ring-border disabled:opacity-40"
                  onClick={() => onPlace(cleaned)}
                >
                  {placed ? "Placed" : "Place"}
                </button>
                <button
                  type="button"
                  disabled={!cleaned}
                  className="rounded-full bg-background px-2.5 py-1 ring-1 ring-border disabled:opacity-40"
                  onClick={() => onMakeSpangram(cleaned)}
                >
                  {isSpangram || selectedSpangram === cleaned ? "Spangram" : "Make span"}
                </button>
                {placed ? (
                  <button
                    type="button"
                    className="rounded-full bg-background px-2.5 py-1 text-miss ring-1 ring-border"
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
    </section>
  );
}
