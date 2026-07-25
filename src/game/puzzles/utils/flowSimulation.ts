import { coordKey, Dir, GridCoord, inBounds, oppositeDir, step } from './grid';

/**
 * Shared connection-flow engine, used by Pipe Connection (water/energy) and
 * Circuit (electricity + switches). Both are "flood outward from a source
 * through cells whose open sides line up" puzzles — the only real
 * difference is Circuit adds toggleable switch cells, and the two get
 * different visual treatment (pipes vs. glowing wire/bulbs).
 */

export type FlowCellType = 'empty' | 'pipe' | 'source' | 'sink' | 'switch';

export interface FlowCell {
  type: FlowCellType;
  /** Open sides this piece connects on, in its *current* rotation. */
  connections: Dir[];
  locked?: boolean;
  /** Only meaningful for type 'switch': when false, acts as if it has no
   *  connections at all (current/water cannot pass through it). */
  switchOn?: boolean;
}

export interface FlowResult {
  poweredCells: Set<string>;
  allSinksPowered: boolean;
  sinkCount: number;
  poweredSinkCount: number;
}

function isActive(cell: FlowCell | undefined): cell is FlowCell {
  if (!cell || cell.type === 'empty') return false;
  if (cell.type === 'switch' && !cell.switchOn) return false;
  return true;
}

export function simulateFlow(cells: FlowCell[][], width: number, height: number): FlowResult {
  const poweredCells = new Set<string>();
  const queue: GridCoord[] = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = cells[y]?.[x];
      if (cell?.type === 'source') {
        poweredCells.add(coordKey(x, y));
        queue.push({ x, y });
      }
    }
  }

  let head = 0;
  while (head < queue.length) {
    const pos = queue[head++];
    const cell = cells[pos.y][pos.x];
    if (!isActive(cell)) continue;

    for (const dir of cell.connections) {
      const next = step(pos, dir);
      if (!inBounds(next.x, next.y, width, height)) continue;

      const neighbor = cells[next.y]?.[next.x];
      if (!isActive(neighbor)) continue;
      if (!neighbor.connections.includes(oppositeDir(dir))) continue;

      const key = coordKey(next.x, next.y);
      if (poweredCells.has(key)) continue;
      poweredCells.add(key);
      queue.push(next);
    }
  }

  let sinkCount = 0;
  let poweredSinkCount = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (cells[y]?.[x]?.type === 'sink') {
        sinkCount++;
        if (poweredCells.has(coordKey(x, y))) poweredSinkCount++;
      }
    }
  }

  return {
    poweredCells,
    allSinksPowered: sinkCount > 0 && poweredSinkCount === sinkCount,
    sinkCount,
    poweredSinkCount
  };
}
