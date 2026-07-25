import type { AchievementDefinition, AchievementProgress } from '@/types';

/**
 * All achievements reduce to one shape — "this stat reached this target" —
 * which keeps `evaluateAchievements` a single, simple, uniform loop instead
 * of one-off special cases per achievement.
 */
export const ACHIEVEMENTS: AchievementDefinition[] = [
  { id: 'first-steps', title: 'First Steps', description: 'Complete your first puzzle.', icon: '🌱', target: 1, statKey: 'levelsCompleted', rewardCoins: 25 },
  { id: 'dozen-down', title: 'Dozen Down', description: 'Complete 12 puzzles.', icon: '📦', target: 12, statKey: 'levelsCompleted', rewardCoins: 50 },
  { id: 'century-club', title: 'Century Club', description: 'Complete 100 puzzles.', icon: '💯', target: 100, statKey: 'levelsCompleted', rewardCoins: 200 },
  { id: 'star-collector', title: 'Star Collector', description: 'Earn 30 total stars.', icon: '⭐', target: 30, statKey: 'totalStars', rewardCoins: 75 },
  { id: 'star-hoarder', title: 'Star Hoarder', description: 'Earn 150 total stars.', icon: '🌟', target: 150, statKey: 'totalStars', rewardCoins: 250 },
  { id: 'perfectionist', title: 'Perfectionist', description: 'Earn 3 stars on 10 levels.', icon: '💎', target: 10, statKey: 'perfectClears', rewardCoins: 100 },
  { id: 'coin-purse', title: 'Coin Purse', description: 'Earn 500 coins in total.', icon: '👛', target: 500, statKey: 'coinsEarned', rewardCoins: 50 },
  { id: 'treasure-hoard', title: 'Treasure Hoard', description: 'Earn 2,500 coins in total.', icon: '💰', target: 2500, statKey: 'coinsEarned', rewardCoins: 150 },
  { id: 'week-streak', title: 'Steady Habit', description: 'Log in 7 days in a row.', icon: '🔥', target: 7, statKey: 'dailyStreak', rewardCoins: 100 },
  { id: 'month-streak', title: 'Devoted', description: 'Log in 30 days in a row.', icon: '🏆', target: 30, statKey: 'dailyStreak', rewardCoins: 400 },
  { id: 'endless-runner', title: 'Endless Runner', description: 'Reach a streak of 10 in Endless Mode.', icon: '♾️', target: 10, statKey: 'endlessBestStreak', rewardCoins: 100 },
  { id: 'endless-master', title: 'Endless Master', description: 'Reach a streak of 25 in Endless Mode.', icon: '🌀', target: 25, statKey: 'endlessBestStreak', rewardCoins: 300 },
  { id: 'rush-hour', title: 'Rush Hour', description: 'Score 5 in Rush Mode.', icon: '⚡', target: 5, statKey: 'rushBestScore', rewardCoins: 100 },
  { id: 'rush-legend', title: 'Rush Legend', description: 'Score 15 in Rush Mode.', icon: '🚀', target: 15, statKey: 'rushBestScore', rewardCoins: 300 },
  { id: 'curious-mind', title: 'Curious Mind', description: 'Use 10 hints — no shame in a nudge.', icon: '🔍', target: 10, statKey: 'hintsUsed', rewardCoins: 60 }
];

export type PlayerStatsSnapshot = Record<AchievementDefinition['statKey'], number>;

export interface AchievementEvaluation {
  progress: Record<string, AchievementProgress>;
  newlyUnlocked: AchievementDefinition[];
}

export function evaluateAchievements(
  stats: PlayerStatsSnapshot,
  previousProgress: Record<string, AchievementProgress>
): AchievementEvaluation {
  const progress: Record<string, AchievementProgress> = { ...previousProgress };
  const newlyUnlocked: AchievementDefinition[] = [];

  for (const def of ACHIEVEMENTS) {
    const value = stats[def.statKey] ?? 0;
    const wasUnlocked = previousProgress[def.id]?.unlocked ?? false;
    const isUnlocked = wasUnlocked || value >= def.target;

    progress[def.id] = {
      id: def.id,
      progress: value,
      unlocked: isUnlocked,
      unlockedAt: wasUnlocked ? previousProgress[def.id]?.unlockedAt : isUnlocked ? Date.now() : undefined
    };

    if (!wasUnlocked && isUnlocked) newlyUnlocked.push(def);
  }

  return { progress, newlyUnlocked };
}
