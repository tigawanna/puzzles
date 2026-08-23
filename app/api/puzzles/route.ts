import { NextResponse } from "next/server";
import { puzzleIssues } from "@/lib/strands/author";
import { readIndex, writePuzzle } from "@/lib/strands/store";
import type { Puzzle } from "@/lib/strands/types";

export async function GET() {
  try {
    const index = await readIndex();
    return NextResponse.json(index);
  } catch {
    return NextResponse.json(
      { current: "", puzzles: [] },
      { status: 200 },
    );
  }
}

export async function POST(request: Request) {
  const body = (await request.json()) as { puzzle?: Puzzle; setCurrent?: boolean };
  const puzzle = body.puzzle;
  if (!puzzle) {
    return NextResponse.json({ error: "Missing puzzle" }, { status: 400 });
  }

  const issues = puzzleIssues(puzzle);
  if (issues.length > 0) {
    return NextResponse.json({ error: issues[0], issues }, { status: 400 });
  }

  const index = await writePuzzle(puzzle, body.setCurrent !== false);
  return NextResponse.json({ ok: true, index, id: puzzle.id });
}
