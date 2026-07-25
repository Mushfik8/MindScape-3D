import type { Difficulty } from '@/types';
import { RNG, randInt } from '@/utils/random';
import { Dir, GridCoord, coordKey, inBounds, oppositeDir, rotateDirSet, step } from './grid';
import { FlowCell } from './flowSimulation';

/**
 * Shared "carve a random self-avoiding path, then turn it into scrambled
 * pipe pieces" builder. Both Pipe Connection and Circuit are flow-network
 * puzzles that only differ in *how they're rendered* and, for Circuit,
 * that a couple of path cells get replaced with toggle switches — so the
 * actual grid/path construction lives here once instead of twice.
 */

export interface BuiltFlowPath {
  width: number;
  height: number;
  cells: FlowCell[][];
  solution: Record<string, Dir[]>;
  /** Full path including the source and sink cell, in travel order — handy
   *  for callers that want to pick an intermediate cell (e.g. Circuit
   *  choosing where to drop a switch). */
  pathCoords: GridCoord[];
}

function dirBetween(a: GridCoord, b: GridCoord): Dir {
  if (b.x === a.x + 1) return 'E';
  if (b.x === a.x - 1) return 'W';
  if (b.y === a.y + 1) return 'S';
  return 'N';
}

export function buildFlowPath(difficulty: Difficulty, rng: RNG): BuiltFlowPath {
  const size = Math.min(4 + Math.floor(difficulty / 2), 6);
  const width = size;
  const height = size;

  const cells: FlowCell[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => ({ type: 'empty' as const, connections: [] as Dir[] }))
  );

  const sourceY = randInt(rng, 0, height - 1);
  const path: GridCoord[] = [{ x: 0, y: sourceY }];
  const visited = new Set<string>([coordKey(0, sourceY)]);

  const targetLength = 4 + difficulty * 2;
  let dir: Dir = 'E';
  while (path.length < targetLength) {
    const current = path[path.length - 1];
    const forward = step(current, dir);
    const canGoForward = inBounds(forward.x, forward.y, width, height) && !visited.has(coordKey(forward.x, forward.y));

    const turnOptions: Dir[] = (['N', 'E', 'S', 'W'] as Dir[]).filter((d) => {
      if (d === oppositeDir(dir)) return false;
      const p = step(current, d);
      return inBounds(p.x, p.y, width, height) && !visited.has(coordKey(p.x, p.y));
    });

    let nextDir: Dir | null = null;
    if (canGoForward && rng() < 0.65) nextDir = dir;
    else if (turnOptions.length > 0) nextDir = turnOptions[Math.floor(rng() * turnOptions.length)];
    else if (canGoForward) nextDir = dir;
    if (!nextDir) break;

    const next = step(current, nextDir);
    path.push(next);
    visited.add(coordKey(next.x, next.y));
    dir = nextDir;
  }

  if (path.length < 3) {
    // Degenerate seed — caller retries with a different RNG draw.
    return buildFlowPath(difficulty, rng);
  }

  const solution: Record<string, Dir[]> = {};
  cells[sourceY][0] = { type: 'source', connections: [dirBetween(path[0], path[1])], locked: true };

  for (let i = 1; i < path.length - 1; i++) {
    const inDir = oppositeDir(dirBetween(path[i - 1], path[i]));
    const outDir = dirBetween(path[i], path[i + 1]);
    const correct = [inDir, outDir];
    solution[coordKey(path[i].x, path[i].y)] = correct;
    const scrambleSteps = randInt(rng, 1, 3);
    cells[path[i].y][path[i].x] = { type: 'pipe', connections: rotateDirSet(correct, scrambleSteps), locked: false };
  }

  const last = path[path.length - 1];
  const sinkIn = oppositeDir(dirBetween(path[path.length - 2], last));
  cells[last.y][last.x] = { type: 'sink', connections: [sinkIn], locked: true };

  // Decorative unconnected pieces for visual richness at higher difficulty.
  if (difficulty >= 3) {
    const shapes: Dir[][] = [
      ['N', 'S'],
      ['E', 'W'],
      ['N', 'E'],
      ['E', 'S'],
      ['S', 'W'],
      ['W', 'N']
    ];
    let placed = 0;
    let guard = 0;
    while (placed < difficulty - 1 && guard++ < 40) {
      const x = randInt(rng, 0, width - 1);
      const y = randInt(rng, 0, height - 1);
      if (!visited.has(coordKey(x, y)) && cells[y][x].type === 'empty') {
        cells[y][x] = { type: 'pipe', connections: shapes[Math.floor(rng() * shapes.length)], locked: false };
        placed++;
      }
    }
  }

  return { width, height, cells, solution, pathCoords: path };
}
