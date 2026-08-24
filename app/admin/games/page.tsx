import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listAdminGames } from "@/lib/strands/queries/games";

export const dynamic = "force-dynamic";

export default async function AdminGamesPage() {
  const games = await listAdminGames();

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between px-4 py-3 md:px-8">
        <div className="flex items-center gap-3">
          <Link
            href="/admin"
            aria-label="Back to editor"
            className="rounded-full p-1.5 text-muted hover:bg-surface hover:text-foreground"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <h1 className="text-lg font-semibold tracking-tight">Games</h1>
        </div>
        <Link
          href="/admin"
          className="rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-on-accent"
        >
          New
        </Link>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 px-4 pb-10">
        <p className="mb-6 text-sm leading-6 text-muted">
          Drafts and published boards. Open one to edit, or publish from Create.
        </p>

        {games.length === 0 ? (
          <p className="rounded-2xl bg-surface px-4 py-8 text-center text-sm text-muted ring-1 ring-border">
            No games saved yet.
          </p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
            {games.map((game) => (
              <li key={game.id}>
                <Link
                  href={`/admin/edit/${game.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-background/40"
                >
                  <div className="min-w-0">
                    <p className="truncate font-serif text-lg text-foreground">{game.theme}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {game.date} · {game.difficulty}
                      {game.isCurrent ? " · current" : ""}
                      {` · ${game.id}`}
                    </p>
                  </div>
                  <span
                    data-status={game.status}
                    className="shrink-0 rounded-full px-2.5 py-0.5 text-[0.65rem] font-semibold tracking-wider uppercase ring-1 ring-border data-[status=available]:bg-strand/30 data-[status=available]:text-found-ink data-[status=draft]:text-muted"
                  >
                    {game.status === "available" ? "live" : "draft"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
