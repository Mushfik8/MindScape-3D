import type { Difficulty, LevelDefinition } from '@/types';
import { ALL_PUZZLE_TYPES } from '@/types';
import { hashStringToSeed, todaySeedString } from '@/utils/random';
import { PUZZLE_REGISTRY } from '../registry';

const DAILY_DIFFICULTY: Difficulty = 3;

/**
 * Every player gets the same puzzle on the same calendar date — the seed
 * is derived purely from the UTC date string, so there's no server round
 * trip involved (fits the offline-first requirement) and it's naturally
 * shareable/comparable ("today's puzzle was a nightmare Circuit one").
 * The mechanic itself also rotates deterministically by date.
 */
export function getDailyChallengeLevel(date: Date = new Date()): LevelDefinition {
  const dateStr = todaySeedString(date);
  const seed = hashStringToSeed(`daily-${dateStr}`);
  const puzzleType = ALL_PUZZLE_TYPES[seed % ALL_PUZZLE_TYPES.length];
  const meta = PUZZLE_REGISTRY[puzzleType];

  return {
    id: `daily-${dateStr}`,
    puzzleType,
    chapter: 0,
    indexInChapter: 0,
    title: 'Daily Challenge',
    difficulty: DAILY_DIFFICULTY,
    parTimeSeconds: 15 + DAILY_DIFFICULTY * 8,
    parMoves: 3 + DAILY_DIFFICULTY * 2,
    config: meta.generate(DAILY_DIFFICULTY, seed),
    rewardCoins: 75,
    rewardXP: 50,
    source: 'generated'
  };
}
