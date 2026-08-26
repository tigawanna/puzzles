import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminGamesList } from "@/components/strands/AdminGamesList";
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
          <h1 className="text-lg font-semibold tracking-tight">Puzzles</h1>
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
          All saved puzzles. Edit one, or promote it to the live home-page board.
        </p>
        <AdminGamesList games={games} />
      </main>
    </div>
  );
}
