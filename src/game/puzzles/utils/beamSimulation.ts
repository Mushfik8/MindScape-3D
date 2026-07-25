import { ALL_DIRS, DIR_VECTORS, Dir, GridCoord, inBounds, step } from './grid';

/**
 * Shared light-beam tracing engine, used by both the Laser Reflection puzzle
 * (single beam, fixed + rotate-in-place mirrors) and the Mirror puzzle
 * (multiple beams, splitters, player-placed mirrors). Centralizing the
 * reflection math means both puzzle types are guaranteed to behave
 * consistently, and a fix to one fixes the other.
 */

export type BeamCellType = 'empty' | 'wall' | 'mirror' | 'source' | 'receiver' | 'splitter';

export interface BeamCell {
  type: BeamCellType;
  /** Mirrors: 0 = '/' orientation, 1 = '\' orientation. */
  orientation?: 0 | 1;
  /** Source: the direction it emits in. */
  emitDir?: Dir;
  /** Receiver: if set, only counts as lit when hit from this incoming direction. */
  requiredDir?: Dir;
  /** Whether a rotatable/placeable mirror can be interacted with by the player. */
  locked?: boolean;
}

export interface BeamPath {
  cells: GridCoord[];
  hitReceiver: boolean;
}

export interface BeamSimResult {
  beams: BeamPath[];
  litReceiverKeys: Set<string>;
}

/** Reflect a direction off a mirror. See docs/ARCHITECTURE.md for the
 *  derivation — short version: '/' maps (dx,dy) -> (-dy,-dx), '\' maps
 *  (dx,dy) -> (dy,dx), using a y-down grid convention. */
function reflect(dir: Dir, orientation: 0 | 1): Dir {
  const v = DIR_VECTORS[dir];
  const reflected = orientation === 0 ? { x: -v.y, y: -v.x } : { x: v.y, y: v.x };
  for (const d of ALL_DIRS) {
    const dv = DIR_VECTORS[d];
    if (dv.x === reflected.x && dv.y === reflected.y) return d;
  }
  return dir;
}

export function perpendicular(dir: Dir): [Dir, Dir] {
  return dir === 'N' || dir === 'S' ? ['E', 'W'] : ['N', 'S'];
}

/** Which mirror orientation turns an incoming beam from `inDir` into
 *  `outDir`. Shared by Laser Reflection and Mirror generators — both need
 *  to know "what orientation makes this turn work" when constructing a
 *  guaranteed-solvable path. */
export function orientationForTurn(inDir: Dir, outDir: Dir): 0 | 1 {
  const table: Record<string, Dir> = {
    'N,0': 'E', 'E,0': 'N', 'S,0': 'W', 'W,0': 'S',
    'N,1': 'W', 'W,1': 'N', 'S,1': 'E', 'E,1': 'S'
  };
  return table[`${inDir},0`] === outDir ? 0 : 1;
}

const MAX_STEPS = 512;

export function simulateBeams(cells: BeamCell[][], width: number, height: number): BeamSimResult {
  const litReceiverKeys = new Set<string>();
  const beams: BeamPath[] = [];

  const queue: { pos: GridCoord; dir: Dir }[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = cells[y]?.[x];
      if (cell?.type === 'source' && cell.emitDir) {
        queue.push({ pos: { x, y }, dir: cell.emitDir });
      }
    }
  }

  for (const startBeam of queue) {
    traceOneBeam(startBeam.pos, startBeam.dir, cells, width, height, beams, litReceiverKeys);
  }

  return { beams, litReceiverKeys };
}

function traceOneBeam(
  startPos: GridCoord,
  startDir: Dir,
  cells: BeamCell[][],
  width: number,
  height: number,
  outBeams: BeamPath[],
  litReceiverKeys: Set<string>
): void {
  const visited = new Set<string>();
  const path: GridCoord[] = [startPos];
  let pos = startPos;
  let dir = startDir;
  let hitReceiver = false;
  let steps = 0;

  while (steps++ < MAX_STEPS) {
    const stateKey = `${pos.x},${pos.y},${dir}`;
    if (visited.has(stateKey)) break; // reflective loop — beam never terminates naturally
    visited.add(stateKey);

    const next = step(pos, dir);
    if (!inBounds(next.x, next.y, width, height)) break;

    const cell = cells[next.y][next.x];
    path.push(next);

    if (!cell || cell.type === 'wall') break;

    if (cell.type === 'receiver') {
      if (!cell.requiredDir || cell.requiredDir === dir) {
        litReceiverKeys.add(`${next.x},${next.y}`);
        hitReceiver = true;
      }
      break;
    }

    if (cell.type === 'mirror' && cell.orientation !== undefined) {
      dir = reflect(dir, cell.orientation);
      pos = next;
      continue;
    }

    if (cell.type === 'splitter') {
      const [d1, d2] = perpendicular(dir);
      traceOneBeam(next, d1, cells, width, height, outBeams, litReceiverKeys);
      traceOneBeam(next, d2, cells, width, height, outBeams, litReceiverKeys);
      break;
    }

    // 'empty' or 'source' cell: beam passes straight through.
    pos = next;
  }

  outBeams.push({ cells: path, hitReceiver });
}
