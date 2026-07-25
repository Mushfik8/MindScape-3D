/**
 * Shared grid primitives for every tile-based puzzle (pipe, circuit, laser,
 * mirror, gravity, sliding-block, color-match). Keeping direction math in one
 * place means a bug fix here fixes it everywhere instead of six times.
 */

export type Dir = 'N' | 'E' | 'S' | 'W';

export const ALL_DIRS: Dir[] = ['N', 'E', 'S', 'W'];

/** Grid convention: x increases right, y increases downward (standard for
 *  2D array indexing — row = y, col = x). */
export const DIR_VECTORS: Record<Dir, { x: number; y: number }> = {
  N: { x: 0, y: -1 },
  E: { x: 1, y: 0 },
  S: { x: 0, y: 1 },
  W: { x: -1, y: 0 }
};

export function oppositeDir(dir: Dir): Dir {
  switch (dir) {
    case 'N':
      return 'S';
    case 'S':
      return 'N';
    case 'E':
      return 'W';
    case 'W':
      return 'E';
  }
}

/** Rotate a direction clockwise by 90° * times. */
export function rotateDir(dir: Dir, times: number): Dir {
  const order: Dir[] = ['N', 'E', 'S', 'W'];
  const idx = order.indexOf(dir);
  const n = ((times % 4) + 4) % 4;
  return order[(idx + n) % 4];
}

/** Rotate a *set* of open directions (e.g. a pipe piece's connections)
 *  clockwise by 90° * times. */
export function rotateDirSet(dirs: Dir[], times: number): Dir[] {
  return dirs.map((d) => rotateDir(d, times));
}

export interface GridCoord {
  x: number;
  y: number;
}

export function inBounds(x: number, y: number, width: number, height: number): boolean {
  return x >= 0 && y >= 0 && x < width && y < height;
}

export function coordKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function step(coord: GridCoord, dir: Dir): GridCoord {
  const v = DIR_VECTORS[dir];
  return { x: coord.x + v.x, y: coord.y + v.y };
}

/** Deep-ish clone for small 2D arrays of plain objects/primitives — used
 *  heavily by generators that mutate a working copy of a template grid. */
export function cloneGrid<T>(grid: T[][]): T[][] {
  return grid.map((row) => row.map((cell) => (Array.isArray(cell) ? ([...cell] as unknown as T) : { ...cell })));
}

/** Maps a grid cell to centered XZ world coordinates — every grid-based
 *  puzzle (Pipe, Circuit, Laser, Mirror, Gravity, Sliding Block, Color
 *  Match) lays its board flat on the ground plane this same way, so they
 *  all share one camera language instead of each inventing its own layout. */
export function gridToWorld(x: number, y: number, width: number, height: number, cellSize = 0.85): [number, number] {
  const worldX = (x - (width - 1) / 2) * cellSize;
  const worldZ = (y - (height - 1) / 2) * cellSize;
  return [worldX, worldZ];
}

export function makeGrid<T>(width: number, height: number, factory: (x: number, y: number) => T): T[][] {
  const rows: T[][] = [];
  for (let y = 0; y < height; y++) {
    const row: T[] = [];
    for (let x = 0; x < width; x++) row.push(factory(x, y));
    rows.push(row);
  }
  return rows;
}
