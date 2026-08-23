import { NextResponse } from "next/server";
import { getGameRepository, puzzleFromGameRow } from "@/lib/strands/persistence/server";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const game = await getGameRepository().get(id);
  if (!game) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ game, puzzle: puzzleFromGameRow(game) });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  await getGameRepository().delete(id);
  return NextResponse.json({ ok: true });
}
