import { Suspense } from "react";
import { GameShell } from "@/components/strands/GameShell";
import { getCurrentPuzzle } from "@/lib/strands/queries/games";

/** Home: stream the current published puzzle into GameShell. */
export const dynamic = "force-dynamic";

export default function Home() {
  const puzzlePromise = getCurrentPuzzle();

  return (
    <Suspense
      fallback={
        <div className="flex min-h-full items-center justify-center text-sm text-muted">
          Loading puzzle…
        </div>
      }
    >
      <GameShell puzzlePromise={puzzlePromise} />
    </Suspense>
  );
}
