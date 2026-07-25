import type { Difficulty } from '@/types';
import { createSeededRandom, pick } from '@/utils/random';
import { ALL_DIRS, Dir, GridCoord, coordKey, inBounds, makeGrid, step } from '../utils/grid';
import { BfsResult, bfsSolve } from '../utils/bfsSolve';

/**
 * Gravity — swipe a direction and the ball slides like it's on ice until it
 * hits a wall or the edge (classic "ice sliding" mechanic). Generation
 * places random obstacles, then *verifies* solvability with real BFS rather
 * than hoping — if a random layout turns out to be unsolvable or trivial,
 * it's rejected and regenerated. A guaranteed-valid fallback (empty room,
 * corner to corner) makes the generator total even for pathological seeds.
 */

export interface GravityConfig {
  width: number;
  height: number;
  walls: boolean[][];
  start: GridCoord;
  goal: GridCoord;
}

export function slideBall(from: GridCoord, dir: Dir, walls: boolean[][], width: number, height: number): GridCoord {
  let cur = from;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const next = step(cur, dir);
    if (!inBounds(next.x, next.y, width, height) || walls[next.y][next.x]) break;
    cur = next;
  }
  return cur;
}

function manhattan(a: GridCoord, b: GridCoord): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function solveGravityFrom(config: GravityConfig, from: GridCoord): BfsResult<Dir> {
  return bfsSolve<GridCoord, Dir>(
    from,
    (s) => s.x === config.goal.x && s.y === config.goal.y,
    (s) =>
      ALL_DIRS.map((d) => ({ move: d, nextState: slideBall(s, d, config.walls, config.width, config.height) })).filter(
        (m) => m.nextState.x !== s.x || m.nextState.y !== s.y
      ),
    (s) => coordKey(s.x, s.y)
  );
}

function fallbackGravityConfig(difficulty: Difficulty): GravityConfig {
  const size = Math.min(4 + Math.floor(difficulty / 2), 6);
  return {
    width: size,
    height: size,
    walls: makeGrid(size, size, () => false),
    start: { x: 0, y: 0 },
    goal: { x: size - 1, y: size - 1 }
  };
}

export function generateGravityConfig(difficulty: Difficulty, seed: number): GravityConfig {
  const size = Math.min(5 + Math.floor(difficulty / 2), 7);
  const width = size;
  const height = size;
  const wallDensity = 0.1 + difficulty * 0.02;
  const minMoves = 2 + Math.floor(difficulty / 2);
  const maxMoves = 4 + difficulty;

  for (let attempt = 0; attempt < 16; attempt++) {
    const rng = createSeededRandom(seed + attempt * 7919);
    const walls = makeGrid(width, height, () => rng() < wallDensity);

    const emptyCells: GridCoord[] = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (!walls[y][x]) emptyCells.push({ x, y });
      }
    }
    if (emptyCells.length < 6) continue;

    const start = pick(rng, emptyCells);
    walls[start.y][start.x] = false;
    const farCells = emptyCells.filter((c) => manhattan(c, start) >= 3);
    if (farCells.length === 0) continue;
    const goal = pick(rng, farCells);
    walls[goal.y][goal.x] = false;

    const config: GravityConfig = { width, height, walls, start, goal };
    const result = solveGravityFrom(config, start);
    if (result.solvable && result.path.length >= minMoves && result.path.length <= maxMoves) {
      return config;
    }
  }

  return fallbackGravityConfig(difficulty);
}

export function isGravitySolved(config: GravityConfig, ballPos: GridCoord): boolean {
  return ballPos.x === config.goal.x && ballPos.y === config.goal.y;
}
