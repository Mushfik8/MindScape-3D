import type { Difficulty } from '@/types';
import { createSeededRandom, randInt } from '@/utils/random';
import { DIR_VECTORS, Dir, coordKey, inBounds } from '../utils/grid';
import { BfsMove, bfsSolve } from '../utils/bfsSolve';

/**
 * Sliding Block — swipe a block along its own axis and it slides as far as
 * it can go (same "slide until blocked" language as the Gravity puzzle, so
 * the two mechanics feel like variations on one gesture rather than two
 * unrelated games). Free the target block to the exit edge. Generation
 * places blockers randomly, then BFS-validates the layout is solvable
 * within a difficulty-appropriate number of moves before accepting it.
 */

export interface SlidingBlockPiece {
  id: string;
  x: number;
  y: number;
  length: number;
  orientation: 'h' | 'v';
  isTarget?: boolean;
}

export interface SlidingBlockConfig {
  width: number;
  height: number;
  blocks: SlidingBlockPiece[];
  exitDir: Dir;
}

function occupiedCells(blocks: SlidingBlockPiece[], excludeId?: string): Set<string> {
  const set = new Set<string>();
  for (const b of blocks) {
    if (b.id === excludeId) continue;
    for (let i = 0; i < b.length; i++) {
      const x = b.orientation === 'h' ? b.x + i : b.x;
      const y = b.orientation === 'v' ? b.y + i : b.y;
      set.add(coordKey(x, y));
    }
  }
  return set;
}

export function blockValidDirs(block: SlidingBlockPiece): Dir[] {
  return block.orientation === 'h' ? ['E', 'W'] : ['N', 'S'];
}

/** Slides one block as far as it can go in `dir`. Returns null if it can't move at all. */
export function slideBlockFull(
  blocks: SlidingBlockPiece[],
  blockId: string,
  dir: Dir,
  width: number,
  height: number
): SlidingBlockPiece[] | null {
  const block = blocks.find((b) => b.id === blockId);
  if (!block || !blockValidDirs(block).includes(dir)) return null;

  const occ = occupiedCells(blocks, blockId);
  const dv = DIR_VECTORS[dir];
  let dist = 0;

  while (true) {
    const testDist = dist + 1;
    let ok = true;
    for (let i = 0; i < block.length; i++) {
      const cellX = block.orientation === 'h' ? block.x + i + dv.x * testDist : block.x + dv.x * testDist;
      const cellY = block.orientation === 'v' ? block.y + i + dv.y * testDist : block.y + dv.y * testDist;
      if (!inBounds(cellX, cellY, width, height) || occ.has(coordKey(cellX, cellY))) {
        ok = false;
        break;
      }
    }
    if (!ok) break;
    dist = testDist;
  }

  if (dist === 0) return null;
  return blocks.map((b) => (b.id === blockId ? { ...b, x: b.x + dv.x * dist, y: b.y + dv.y * dist } : b));
}

export function isSlidingBlockSolved(config: SlidingBlockConfig, blocks: SlidingBlockPiece[]): boolean {
  const target = blocks.find((b) => b.isTarget);
  if (!target) return false;
  switch (config.exitDir) {
    case 'E':
      return target.x + target.length - 1 === config.width - 1;
    case 'W':
      return target.x === 0;
    case 'S':
      return target.y + target.length - 1 === config.height - 1;
    case 'N':
      return target.y === 0;
  }
}

function serializeBlocks(blocks: SlidingBlockPiece[]): string {
  return blocks.map((b) => `${b.x},${b.y}`).join('|');
}

export interface SlideMove {
  blockId: string;
  dir: Dir;
}

export function solveSlidingBlockFrom(config: SlidingBlockConfig, from: SlidingBlockPiece[]) {
  return bfsSolve<SlidingBlockPiece[], SlideMove>(
    from,
    (state) => isSlidingBlockSolved(config, state),
    (state) => {
      const moves: BfsMove<SlidingBlockPiece[], SlideMove>[] = [];
      for (const block of state) {
        for (const dir of blockValidDirs(block)) {
          const next = slideBlockFull(state, block.id, dir, config.width, config.height);
          if (next) moves.push({ move: { blockId: block.id, dir }, nextState: next });
        }
      }
      return moves;
    },
    serializeBlocks
  );
}

function fallbackConfig(): SlidingBlockConfig {
  const width = 5;
  const height = 5;
  const blocks: SlidingBlockPiece[] = [
    { id: 'target', x: 0, y: 2, length: 2, orientation: 'h', isTarget: true },
    { id: 'blocker', x: 3, y: 2, length: 1, orientation: 'v' }
  ];
  return { width, height, blocks, exitDir: 'E' };
}

export function generateSlidingBlockConfig(difficulty: Difficulty, seed: number): SlidingBlockConfig {
  const width = 5 + (difficulty >= 4 ? 1 : 0);
  const height = 5;
  const blockerCount = Math.min(2 + difficulty, 7);
  const minMoves = 2 + Math.floor(difficulty / 2);
  const maxMoves = 4 + difficulty * 2;

  for (let attempt = 0; attempt < 20; attempt++) {
    const rng = createSeededRandom(seed + attempt * 104729);
    const targetY = randInt(rng, 0, height - 1);
    const targetX = randInt(rng, 0, width - 3);
    const blocks: SlidingBlockPiece[] = [
      { id: 'target', x: targetX, y: targetY, length: 2, orientation: 'h', isTarget: true }
    ];

    let placed = 0;
    let guard = 0;
    while (placed < blockerCount && guard++ < 60) {
      const orientation: 'h' | 'v' = rng() < 0.5 ? 'h' : 'v';
      const length = rng() < 0.7 ? 2 : 3;
      const bx = randInt(rng, 0, width - (orientation === 'h' ? length : 1));
      const by = randInt(rng, 0, height - (orientation === 'v' ? length : 1));
      const candidate: SlidingBlockPiece = { id: `b${placed}`, x: bx, y: by, length, orientation };

      const occ = occupiedCells(blocks);
      let overlaps = false;
      for (let i = 0; i < length; i++) {
        const cx = orientation === 'h' ? bx + i : bx;
        const cy = orientation === 'v' ? by + i : by;
        if (occ.has(coordKey(cx, cy))) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) {
        blocks.push(candidate);
        placed++;
      }
    }

    const config: SlidingBlockConfig = { width, height, blocks, exitDir: 'E' };
    if (isSlidingBlockSolved(config, blocks)) continue; // no puzzle if it starts solved

    const result = solveSlidingBlockFrom(config, blocks);
    if (result.solvable && result.path.length >= minMoves && result.path.length <= maxMoves) {
      return config;
    }
  }

  return fallbackConfig();
}
