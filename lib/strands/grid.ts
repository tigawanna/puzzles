import { CELL_COUNT, COLS, ROWS } from "./types";

export function rowOf(index: number) {
  return Math.floor(index / COLS);
}

export function colOf(index: number) {
  return index % COLS;
}

export function cellIndex(row: number, col: number) {
  return row * COLS + col;
}

export function inBounds(row: number, col: number) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS;
}

export function areAdjacent(a: number, b: number) {
  if (a === b) return false;
  const dr = Math.abs(rowOf(a) - rowOf(b));
  const dc = Math.abs(colOf(a) - colOf(b));
  return dr <= 1 && dc <= 1;
}

/** Hit radius in cell units. Below 0.5 so rectangle corners stay dead — otherwise a
 *  diagonal drag always clips a cardinal neighbor first and 8-way steps never happen. */
const HIT_RADIUS = 0.46;

export function cellFromPoint(
  clientX: number,
  clientY: number,
  rect: DOMRect,
): number | null {
  const fx = ((clientX - rect.left) / rect.width) * COLS;
  const fy = ((clientY - rect.top) / rect.height) * ROWS;
  const col = Math.floor(fx);
  const row = Math.floor(fy);
  let best: number | null = null;
  let bestDist = HIT_RADIUS;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = row + dr;
      const c = col + dc;
      if (!inBounds(r, c)) continue;
      const dist = Math.hypot(fx - (c + 0.5), fy - (r + 0.5));
      if (dist <= bestDist) {
        bestDist = dist;
        best = cellIndex(r, c);
      }
    }
  }
  return best;
}

export function wordFromPath(letters: string, path: number[]) {
  return path.map((i) => letters[i] ?? "").join("");
}

export function usedCells(paths: number[][]) {
  const used = new Set<number>();
  for (const path of paths) {
    for (const i of path) used.add(i);
  }
  return used;
}

export function coverageIssues(paths: number[][]): string[] {
  const issues: string[] = [];
  const used = usedCells(paths);
  if (used.size !== CELL_COUNT) {
    issues.push(`Theme words cover ${used.size} of ${CELL_COUNT} cells`);
  }
  const seen = new Set<number>();
  for (const path of paths) {
    for (const index of path) {
      if (seen.has(index)) {
        issues.push(`Cell ${index} is used by more than one word`);
      }
      seen.add(index);
    }
    for (let i = 1; i < path.length; i++) {
      if (!areAdjacent(path[i - 1]!, path[i]!)) {
        issues.push(`Non-adjacent path: ${path[i - 1]} → ${path[i]}`);
      }
    }
  }
  return issues;
}

export function assertCompleteCoverage(paths: number[][]) {
  const issues = coverageIssues(paths);
  if (issues[0]) throw new Error(issues[0]);
}
