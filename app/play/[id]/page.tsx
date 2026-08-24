import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GameShell } from "@/components/strands/GameShell";
import { getAvailablePuzzle } from "@/lib/strands/queries/games";

export const dynamic = "force-dynamic";

export default async function PlayPuzzlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const puzzle = await getAvailablePuzzle(id);
  if (!puzzle) notFound();

  return (
    <Suspense
      fallback={
        <div className="flex min-h-full items-center justify-center text-sm text-muted">
          Loading puzzle…
        </div>
      }
    >
      <GameShell puzzlePromise={Promise.resolve(puzzle)} />
    </Suspense>
  );
}
