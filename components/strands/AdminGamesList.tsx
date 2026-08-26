"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deletePuzzleAction, promotePuzzleAction } from "@/lib/strands/actions/games";
import { notify } from "@/lib/strands/notify";
import type { PuzzleListItem } from "@/lib/strands/types";

export function AdminGamesList({ games }: { games: PuzzleListItem[] }) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (games.length === 0) {
    return (
      <p className="rounded-2xl bg-surface px-4 py-8 text-center text-sm text-muted ring-1 ring-border">
        No games saved yet.
      </p>
    );
  }

  function promote(id: string) {
    setPendingId(id);
    startTransition(async () => {
      const result = await promotePuzzleAction(id);
      setPendingId(null);
      if (!result.ok) {
        notify("miss", result.error);
        return;
      }
      notify("found", "Promoted to live");
      router.refresh();
    });
  }

  function remove(id: string) {
    if (!window.confirm("Delete this puzzle permanently?")) return;
    setPendingId(id);
    startTransition(async () => {
      const result = await deletePuzzleAction(id);
      setPendingId(null);
      if (!result.ok) {
        notify("miss", result.error);
        return;
      }
      notify("found", "Puzzle deleted");
      router.refresh();
    });
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
      {games.map((game) => {
        const pending = isPending && pendingId === game.id;
        return (
          <li key={game.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
            <Link href={`/admin/edit/${game.id}`} className="min-w-0 flex-1 hover:opacity-90">
              <p className="truncate text-lg font-semibold text-foreground">{game.theme}</p>
              <p className="mt-0.5 text-xs text-muted">
                {game.wordCount} words
                {game.date ? ` · ${game.date}` : ""}
                {` · ${game.id}`}
              </p>
            </Link>
            <div className="flex shrink-0 items-center gap-2">
              <span
                data-status={game.isCurrent ? "current" : game.status}
                className="rounded-full px-2.5 py-0.5 text-[0.65rem] font-semibold tracking-wider uppercase ring-1 ring-border data-[status=current]:bg-strand-found/20 data-[status=current]:text-found-ink data-[status=available]:bg-strand/30 data-[status=available]:text-found-ink data-[status=draft]:text-muted"
              >
                {game.isCurrent ? "live" : game.status === "available" ? "published" : "draft"}
              </span>
              {!game.isCurrent ? (
                <button
                  type="button"
                  disabled={pending}
                  className="rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent disabled:opacity-50"
                  onClick={() => promote(game.id)}
                >
                  {pending ? "Working…" : "Make live"}
                </button>
              ) : null}
              <Link
                href={`/admin/edit/${game.id}`}
                className="rounded-full bg-background px-3 py-1.5 text-xs font-semibold text-muted ring-1 ring-border hover:text-foreground"
              >
                Edit
              </Link>
              <button
                type="button"
                disabled={pending}
                className="rounded-full bg-background px-3 py-1.5 text-xs font-semibold text-miss ring-1 ring-border disabled:opacity-50"
                onClick={() => remove(game.id)}
              >
                Delete
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
