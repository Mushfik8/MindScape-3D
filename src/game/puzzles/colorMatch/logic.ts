import type { ColorId, Difficulty } from '@/types';
import { ALL_COLOR_IDS } from '@/types';
import { createSeededRandom, pick, shuffle } from '@/utils/random';

/**
 * Color Match — classic flood-fill: tap a color and the connected region
 * touching the top-left seed cell repaints to it (absorbing any
 * newly-adjacent same-colored cells too). Get the whole board to one color.
 * Always eventually solvable by construction (repeatedly flooding a
 * connected grid must terminate), so generation just needs to pick a fair
 * size/palette for the difficulty — no BFS-reject-and-retry needed here.
 */

export interface ColorMatchConfig {
  size: number;
  grid: ColorId[][];
  palette: ColorId[];
}

const NEIGHBOR_OFFSETS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1]
] as const;

function getFloodedRegion(grid: ColorId[][], size: number, color: ColorId): Set<string> {
  const visited = new Set<string>(['0,0']);
  const stack: [number, number][] = [[0, 0]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    for (const [dx, dy] of NEIGHBOR_OFFSETS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      if (grid[ny][nx] === color) {
        visited.add(key);
        stack.push([nx, ny]);
      }
    }
  }
  return visited;
}

/** Applies a flood move and returns a new grid. Cascading merges with
 *  already-matching neighbor regions happen "for free" — the next flood
 *  query naturally includes them because they're now the same color and
 *  adjacent. */
export function applyFloodMove(grid: ColorId[][], size: number, newColor: ColorId): ColorId[][] {
  const oldColor = grid[0][0];
  if (oldColor === newColor) return grid;
  const region = getFloodedRegion(grid, size, oldColor);
  const newGrid = grid.map((row) => [...row]);
  for (const key of region) {
    const [x, y] = key.split(',').map(Number);
    newGrid[y][x] = newColor;
  }
  return newGrid;
}

export function isColorMatchSolved(grid: ColorId[][], size: number): boolean {
  return getFloodedRegion(grid, size, grid[0][0]).size === size * size;
}

/** One-ply greedy lookahead: the color that floods the most new cells this
 *  turn. Not globally optimal (optimal Flood-It is NP-hard) but a genuinely
 *  useful hint, and good enough to size a fair move-par at generation time. */
export function suggestNextColor(grid: ColorId[][], size: number, palette: ColorId[]): ColorId {
  let bestColor = grid[0][0];
  let bestSize = -1;
  for (const color of palette) {
    if (color === grid[0][0]) continue;
    const trial = applyFloodMove(grid, size, color);
    const region = getFloodedRegion(trial, size, color);
    if (region.size > bestSize) {
      bestSize = region.size;
      bestColor = color;
    }
  }
  return bestColor;
}

export function greedySolveLength(grid: ColorId[][], size: number, palette: ColorId[]): number {
  let g = grid;
  let moves = 0;
  const cap = size * size;
  while (moves < cap) {
    if (isColorMatchSolved(g, size)) break;
    const next = suggestNextColor(g, size, palette);
    g = applyFloodMove(g, size, next);
    moves++;
  }
  return moves;
}

export function generateColorMatchConfig(difficulty: Difficulty, seed: number): ColorMatchConfig {
  const rng = createSeededRandom(seed);
  const size = Math.min(4 + Math.floor((difficulty - 1) * 0.75), 7);
  const paletteSize = Math.min(3 + Math.floor(difficulty / 2), 5);
  const palette = shuffle(rng, ALL_COLOR_IDS).slice(0, paletteSize);

  const grid: ColorId[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => pick(rng, palette)));

  return { size, grid, palette };
}
