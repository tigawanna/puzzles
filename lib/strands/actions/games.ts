"use server";

import { revalidatePath } from "next/cache";
import { puzzleIssues } from "@/lib/strands/author";
import { requireAdmin } from "@/lib/strands/actions/auth";
import {
  gameRowFromPuzzle,
  getGameRepository,
  puzzleFromGameRow,
} from "@/lib/strands/persistence/server";
import type { Puzzle } from "@/lib/strands/types";

/** Server actions that replace the old /api/games REST routes for admin save/publish. */

export type ActionResult = { ok: true; id: string } | { ok: false; error: string };

function isPuzzle(value: unknown): value is Puzzle {
  if (!value || typeof value !== "object") return false;
  const puzzle = value as Partial<Puzzle>;
  return (
    typeof puzzle.id === "string" &&
    typeof puzzle.theme === "string" &&
    typeof puzzle.date === "string" &&
    typeof puzzle.letters === "string" &&
    typeof puzzle.wordsPerHint === "number" &&
    Array.isArray(puzzle.words) &&
    (puzzle.difficulty === "easy" || puzzle.difficulty === "daily" || puzzle.difficulty === "hard")
  );
}

export async function saveDraftAction(puzzle: Puzzle): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Unauthorized" };
  }

  if (!isPuzzle(puzzle)) {
    return { ok: false, error: "Invalid puzzle payload" };
  }

  const saved = await getGameRepository().upsert(gameRowFromPuzzle(puzzle, "draft"));
  revalidatePath("/admin");
  revalidatePath("/admin/games");
  revalidatePath(`/admin/edit/${saved.id}`);
  return { ok: true, id: saved.id };
}

export async function publishPuzzleAction(puzzle: Puzzle): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Unauthorized" };
  }

  if (!isPuzzle(puzzle)) {
    return { ok: false, error: "Invalid puzzle payload" };
  }

  const issues = puzzleIssues(puzzle);
  if (issues.length > 0) {
    return { ok: false, error: issues[0]! };
  }

  const repo = getGameRepository();
  const row = gameRowFromPuzzle(puzzle, "available");
  await repo.upsert(row);
  await repo.setCurrentAvailable(row.id);

  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath(`/play/${row.id}`);
  revalidatePath("/admin");
  revalidatePath("/admin/games");
  revalidatePath(`/admin/edit/${row.id}`);
  return { ok: true, id: row.id };
}

export async function promotePuzzleAction(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Unauthorized" };
  }

  if (!id.trim()) {
    return { ok: false, error: "Missing puzzle id" };
  }

  const repo = getGameRepository();
  const existing = await repo.get(id);
  if (!existing) {
    return { ok: false, error: "Puzzle not found" };
  }

  const puzzle = puzzleFromGameRow(existing);

  const issues = puzzleIssues(puzzle);
  if (issues.length > 0) {
    return { ok: false, error: issues[0]! };
  }

  if (existing.status !== "available") {
    await repo.upsert(gameRowFromPuzzle(puzzle, "available"));
  }
  await repo.setCurrentAvailable(id);

  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath(`/play/${id}`);
  revalidatePath("/admin");
  revalidatePath("/admin/games");
  revalidatePath(`/admin/edit/${id}`);
  return { ok: true, id };
}

export async function deletePuzzleAction(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Unauthorized" };
  }

  if (!id.trim()) {
    return { ok: false, error: "Missing puzzle id" };
  }

  const repo = getGameRepository();
  const existing = await repo.get(id);
  if (!existing) {
    return { ok: false, error: "Puzzle not found" };
  }

  await repo.delete(id);

  revalidatePath("/");
  revalidatePath("/archive");
  revalidatePath(`/play/${id}`);
  revalidatePath("/admin");
  revalidatePath("/admin/games");
  revalidatePath(`/admin/edit/${id}`);
  return { ok: true, id };
}
