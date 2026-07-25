import type { Difficulty, LevelDefinition } from '@/types';
import { ALL_PUZZLE_TYPES } from '@/types';
import { createSeededRandom, pick } from '@/utils/random';
import { PUZZLE_REGISTRY } from '../puzzles/registry';

/**
 * Endless Mode — one puzzle at a time, generated on demand as the streak
 * grows (unbounded, so pre-building a sequence like Rush Mode does isn't
 * viable). Same `runSeed` always reproduces the same run for a given
 * streak length, which is what makes "resume where I left off" possible
 * without persisting every puzzle's full config.
 */

export function difficultyForStreak(streak: number): Difficulty {
  return Math.min(1 + Math.floor(streak / 3), 5) as Difficulty;
}

export function generateEndlessLevel(streak: number, runSeed: number): LevelDefinition {
  const rng = createSeededRandom(runSeed + streak * 977);
  const puzzleType = pick(rng, ALL_PUZZLE_TYPES);
  const difficulty = difficultyForStreak(streak);
  const meta = PUZZLE_REGISTRY[puzzleType];
  const configSeed = runSeed + streak * 977 + 1;

  return {
    id: `endless-${runSeed}-${streak}`,
    puzzleType,
    chapter: -2,
    indexInChapter: streak,
    title: 'Endless',
    difficulty,
    parTimeSeconds: 15 + difficulty * 8,
    parMoves: 3 + difficulty * 2,
    config: meta.generate(difficulty, configSeed),
    rewardCoins: 12 + difficulty * 5,
    rewardXP: 10 + difficulty * 4,
    source: 'generated'
  };
}
