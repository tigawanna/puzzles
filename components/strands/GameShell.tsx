"use client";

import { use } from "react";
import { StrandsGame } from "@/components/strands/StrandsGame";
import { PlayerStoreProvider } from "@/lib/strands/stores/player-store";
import type { Puzzle } from "@/lib/strands/types";

/** Client boundary: unwrap the RSC puzzle promise and mount the player store. */
export function GameShell({ puzzlePromise }: { puzzlePromise: Promise<Puzzle> }) {
  const puzzle = use(puzzlePromise);

  return (
    <PlayerStoreProvider key={puzzle.id} puzzleId={puzzle.id}>
      <StrandsGame puzzle={puzzle} />
    </PlayerStoreProvider>
  );
}
