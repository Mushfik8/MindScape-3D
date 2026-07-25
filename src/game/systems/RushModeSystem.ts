import type { Difficulty, LevelDefinition } from '@/types';
import { ALL_PUZZLE_TYPES } from '@/types';
import { createSeededRandom, pick } from '@/utils/random';
import { PUZZLE_REGISTRY } from '../puzzles/registry';

/**
 * Rush Mode — one global timer, a chain of quick puzzles, difficulty
 * gently ramping every few puzzles. The sequence is generated up front
 * (unlike Endless, which generates one-at-a-time) since a run is bounded
 * and short enough that pre-building it is cheap and simplifies "what's
 * puzzle #7" bookkeeping.
 */

export const RUSH_MODE_DURATION_SECONDS = 90;

export function generateRushSequence(seed: number, count = 20): LevelDefinition[] {
  const rng = createSeededRandom(seed);
  const levels: LevelDefinition[] = [];

  for (let i = 0; i < count; i++) {
    const puzzleType = pick(rng, ALL_PUZZLE_TYPES);
    const difficulty = Math.min(1 + Math.floor(i / 4), 5) as Difficulty;
    const meta = PUZZLE_REGISTRY[puzzleType];

    levels.push({
      id: `rush-${seed}-${i}`,
      puzzleType,
      chapter: -1,
      indexInChapter: i,
      title: 'Rush',
      difficulty,
      parTimeSeconds: 15 + difficulty * 6,
      parMoves: 3 + difficulty * 2,
      config: meta.generate(difficulty, seed + i * 131 + 7),
      rewardCoins: 10 + difficulty * 4,
      rewardXP: 8 + difficulty * 3,
      source: 'generated'
    });
  }

  return levels;
}

export function rushScoreFromCompletedCount(completedCount: number): number {
  return completedCount;
}
