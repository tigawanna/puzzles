import { COLS, rowCountForCellCount } from "./types";

export function rowOf(index: number) {
  return Math.floor(index / COLS);
}

export function colOf(index: number) {
  return index % COLS;
}

export function cellIndex(row: number, col: number) {
  return row * COLS + col;
}

export function inBounds(row: number, col: number, rows: number) {
  return row >= 0 && row < rows && col >= 0 && col < COLS;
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
  rows: number,
): number | null {
  const fx = ((clientX - rect.left) / rect.width) * COLS;
  const fy = ((clientY - rect.top) / rect.height) * rows;
  const col = Math.floor(fx);
  const row = Math.floor(fy);
  let best: number | null = null;
  let bestDist = HIT_RADIUS;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const r = row + dr;
      const c = col + dc;
      if (!inBounds(r, c, rows)) continue;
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

export function coverageIssues(paths: number[][]): string[] {
  const issues: string[] = [];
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

/** How far a path stretches toward the opposite edge, on its stronger axis (0–1). */
export function spanReach(path: number[], cellCount: number) {
  if (path.length === 0) return 0;
  const rows = rowCountForCellCount(cellCount);
  let minCol = COLS;
  let maxCol = 0;
  let minRow = rows;
  let maxRow = 0;
  for (const index of path) {
    const col = colOf(index);
    const row = rowOf(index);
    if (col < minCol) minCol = col;
    if (col > maxCol) maxCol = col;
    if (row < minRow) minRow = row;
    if (row > maxRow) maxRow = row;
  }
  const horizontal = COLS <= 1 ? 1 : (maxCol - minCol) / (COLS - 1);
  const vertical = rows <= 1 ? 0 : (maxRow - minRow) / (rows - 1);
  return Math.max(horizontal, vertical);
}

/** True when the path touches both left and right, or both top and bottom. */
export function pathSpansOppositeEdges(path: number[], cellCount: number) {
  if (path.length === 0) return false;
  const rows = rowCountForCellCount(cellCount);
  let minCol = COLS;
  let maxCol = 0;
  let minRow = rows;
  let maxRow = 0;
  for (const index of path) {
    const col = colOf(index);
    const row = rowOf(index);
    if (col < minCol) minCol = col;
    if (col > maxCol) maxCol = col;
    if (row < minRow) minRow = row;
    if (row > maxRow) maxRow = row;
  }
  const horizontal = minCol === 0 && maxCol === COLS - 1;
  const vertical = rows > 1 && minRow === 0 && maxRow === rows - 1;
  return horizontal || vertical;
}

export function neighborIndexes(index: number, cellCount: number) {
  const row = rowOf(index);
  const col = colOf(index);
  const rows = rowCountForCellCount(cellCount);
  const neighbors: number[] = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nextRow = row + dr;
      const nextCol = col + dc;
      if (!inBounds(nextRow, nextCol, rows)) continue;
      neighbors.push(cellIndex(nextRow, nextCol));
    }
  }
  return neighbors;
}

export function traversalForCellCount(cellCount: number, variant = 0) {
  const rows = rowCountForCellCount(cellCount);
  const horizontal = Array.from({ length: rows }, (_, row) => {
    const cols = Array.from({ length: COLS }, (_, col) => col);
    const rowCells = (row % 2 === 0 ? cols : [...cols].reverse()).map((col) => cellIndex(row, col));
    return rowCells;
  }).flat();
  const vertical = Array.from({ length: COLS }, (_, col) => {
    const rowIndexes = Array.from({ length: rows }, (_, row) => row);
    const colCells = (col % 2 === 0 ? rowIndexes : [...rowIndexes].reverse()).map((row) =>
      cellIndex(row, col),
    );
    return colCells;
  }).flat();

  switch (variant % 4) {
    case 1:
      return [...horizontal].reverse();
    case 2:
      return vertical;
    case 3:
      return [...vertical].reverse();
    default:
      return horizontal;
  }
}
