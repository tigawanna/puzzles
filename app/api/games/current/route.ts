import { NextResponse } from "next/server";
import { getGameRepository, puzzleFromGameRow } from "@/lib/strands/persistence/server";

export async function GET() {
  const game = await getGameRepository().getCurrentAvailable();
  if (!game) {
    return NextResponse.json({ error: "No published game" }, { status: 404 });
  }
  return NextResponse.json({
    game,
    puzzle: puzzleFromGameRow(game),
  });
}
