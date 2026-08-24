"use client";

import Link from "next/link";
import { useMemo } from "react";
import { readProgress, type ProgressSnapshot } from "@/lib/strands/player-progress";
import type { PuzzleListItem } from "@/lib/strands/types";
import { useIsClient } from "@/lib/strands/use-is-client";

type ArchiveListProps = {
  games: PuzzleListItem[];
};

export function ArchiveList({ games }: ArchiveListProps) {
  const ready = useIsClient();
  const progress = useMemo(() => {
    if (!ready) return {} as Record<string, ProgressSnapshot>;
    const next: Record<string, ProgressSnapshot> = {};
    for (const game of games) {
      const snap = readProgress(game.id);
      if (snap) next[game.id] = snap;
    }
    return next;
  }, [games, ready]);

  const groups = useMemo(() => groupByDate(games), [games]);

  if (games.length === 0) {
    return (
      <p className="rounded-2xl bg-surface px-4 py-8 text-center text-sm text-muted ring-1 ring-border">
        No published games yet. Publish one from Create.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      {groups.map(([date, items]) => (
        <section key={date}>
          <h2 className="mb-3 text-[0.65rem] tracking-[0.18em] text-muted uppercase">{date}</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
            {items.map((game) => {
              const snap = progress[game.id];
              const done = snap && snap.foundCount >= game.wordCount && game.wordCount > 0;
              return (
                <li key={game.id}>
                  <Link
                    href={`/play/${game.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-background/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-serif text-lg text-foreground">{game.theme}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {game.difficulty}
                        {game.isCurrent ? " · today" : ""}
                        {items.length > 1 ? ` · ${game.id}` : ""}
                      </p>
                    </div>
                    <div className="shrink-0 text-right text-xs tabular-nums text-muted">
                      {snap ? (
                        <span
                          data-done={done ? "true" : undefined}
                          className="data-[done=true]:text-found-ink"
                        >
                          {snap.foundCount}/{game.wordCount}
                          {done ? " · done" : ""}
                        </span>
                      ) : (
                        <span>0/{game.wordCount}</span>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function groupByDate(games: PuzzleListItem[]) {
  const map = new Map<string, PuzzleListItem[]>();
  for (const game of games) {
    const list = map.get(game.date) ?? [];
    list.push(game);
    map.set(game.date, list);
  }
  return [...map.entries()];
}
