import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ArchiveList } from "@/components/strands/ArchiveList";
import { listAvailablePuzzles } from "@/lib/strands/queries/games";

export const dynamic = "force-dynamic";

export default async function ArchivePage() {
  const games = await listAvailablePuzzles();

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center gap-3 px-4 py-3 md:px-8">
        <Link
          href="/"
          aria-label="Back to today"
          className="rounded-full p-1.5 text-muted hover:bg-surface hover:text-foreground"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="text-lg font-semibold tracking-tight">Archive</h1>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-4 pb-10">
        <p className="mb-6 text-sm leading-6 text-muted">
          Every published board. Tap one to play — your progress is saved per game.
        </p>
        <ArchiveList games={games} />
      </main>
    </div>
  );
}
