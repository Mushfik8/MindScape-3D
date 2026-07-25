import type { LevelDefinition, PuzzleAttemptResult, StarCount } from '@/types';

/**
 * Pure scoring/progression math — no state, no side effects, so it's
 * trivially testable and safe to call from campaign play, Rush Mode, and
 * Endless Mode alike.
 *
 * Design choice: finishing a puzzle is *always* worth at least 1 star.
 * MindScape is meant to feel relaxing rather than punishing — the star
 * system rewards efficiency without ever making a completed puzzle feel
 * like a failure.
 */

export function calculateStars(level: LevelDefinition, result: PuzzleAttemptResult): StarCount {
  if (!result.solved) return 0;

  const withinTime = result.timeSeconds <= level.parTimeSeconds;
  const withinMoves = level.parMoves <= 0 || result.moves <= level.parMoves;

  let stars: StarCount = 1;
  if (withinTime && withinMoves) stars = 3;
  else if (withinTime || withinMoves) stars = 2;

  // Hints keep the puzzle a genuine win, but cap the ceiling — 3-star runs
  // stay reserved for solving it yourself.
  if (result.hintsUsed > 0 && stars > 2) stars = 2;

  return stars;
}

export function coinsForStars(level: LevelDefinition, stars: StarCount): number {
  if (stars === 0) return 0;
  return Math.round(level.rewardCoins * (stars / 3));
}

export function xpForStars(level: LevelDefinition, stars: StarCount): number {
  if (stars === 0) return 0;
  return Math.round(level.rewardXP * (stars / 3));
}

/** XP required to advance FROM `playerLevel` to the next one. */
export function xpForPlayerLevel(playerLevel: number): number {
  return Math.round(80 * Math.pow(Math.max(1, playerLevel), 1.35));
}

export interface PlayerLevelInfo {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
}

export function playerLevelForTotalXp(totalXp: number): PlayerLevelInfo {
  let level = 1;
  let remaining = totalXp;
  // Capped iteration count is just a sanity bound — no realistic totalXp
  // gets anywhere near it.
  for (let i = 0; i < 2000; i++) {
    const need = xpForPlayerLevel(level);
    if (remaining < need) break;
    remaining -= need;
    level++;
  }
  return { level, xpIntoLevel: remaining, xpForNextLevel: xpForPlayerLevel(level) };
}
