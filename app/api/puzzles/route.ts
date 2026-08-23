import { NextResponse } from "next/server";
import { getGameRepository } from "@/lib/strands/persistence/server";
import { readIndex } from "@/lib/strands/store";

/** Legacy index — prefer GET /api/games */
export async function GET() {
  try {
    const list = await getGameRepository().list({ status: "available" });
    return NextResponse.json({
      current: list.current,
      puzzles: list.games.map((game) => ({
        id: game.id,
        theme: game.theme,
        date: game.date,
        difficulty: game.difficulty,
      })),
    });
  } catch {
    try {
      return NextResponse.json(await readIndex());
    } catch {
      return NextResponse.json({ current: "", puzzles: [] });
    }
  }
}
