import { NextResponse } from "next/server";
import {
  gameRowFromPuzzle,
  getGameRepository,
  puzzleFromGameRow,
  type GameRow,
} from "@/lib/strands/persistence/server";
import { puzzleIssues } from "@/lib/strands/author";
import { shoreThings } from "@/lib/strands/puzzles/shore-things";
import type { Puzzle } from "@/lib/strands/types";

async function ensureSeed() {
  const repo = getGameRepository();
  const list = await repo.list();
  if (list.games.length > 0) return;
  const row = gameRowFromPuzzle(shoreThings, "available");
  await repo.upsert(row);
  await repo.setCurrentAvailable(row.id);
}

export async function GET(request: Request) {
  await ensureSeed();
  const repo = getGameRepository();
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  if (status === "draft" || status === "available") {
    return NextResponse.json(await repo.list({ status }));
  }
  return NextResponse.json(await repo.list());
}

export async function PUT(request: Request) {
  await ensureSeed();
  const body = (await request.json()) as { game?: GameRow; puzzle?: Puzzle; status?: GameRow["status"] };
  const repo = getGameRepository();

  let row: GameRow | null = null;
  if (body.game) {
    row = body.game;
  } else if (body.puzzle) {
    row = gameRowFromPuzzle(body.puzzle, body.status ?? "draft");
  }

  if (!row?.id) {
    return NextResponse.json({ error: "Missing game or puzzle" }, { status: 400 });
  }

  const saved = await repo.upsert({
    ...row,
    status: row.status ?? "draft",
    updatedAt: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true, game: saved });
}

export async function POST(request: Request) {
  await ensureSeed();
  const body = (await request.json()) as {
    puzzle?: Puzzle;
    id?: string;
    setCurrent?: boolean;
  };
  const repo = getGameRepository();

  let puzzle = body.puzzle;
  if (!puzzle && body.id) {
    const existing = await repo.get(body.id);
    if (existing) puzzle = puzzleFromGameRow(existing);
  }

  if (!puzzle) {
    return NextResponse.json({ error: "Missing puzzle" }, { status: 400 });
  }

  const issues = puzzleIssues(puzzle);
  if (issues.length > 0) {
    return NextResponse.json({ error: issues[0], issues }, { status: 400 });
  }

  const row = gameRowFromPuzzle(puzzle, "available");
  await repo.upsert(row);
  const list =
    body.setCurrent !== false
      ? await repo.setCurrentAvailable(row.id)
      : await repo.list();

  return NextResponse.json({
    ok: true,
    game: row,
    current: list.current,
    id: row.id,
  });
}
