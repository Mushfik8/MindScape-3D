import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AchievementDefinition, AchievementProgress, LevelDefinition, PuzzleAttemptResult, StarCount } from '@/types';
import { calculateStars, coinsForStars, xpForStars } from '@/game/systems/ProgressionSystem';
import { evaluateAchievements, type PlayerStatsSnapshot } from '@/game/systems/AchievementSystem';
import { claimDailyLogin, INITIAL_DAILY_LOGIN_STATE, type DailyLoginResult, type DailyLoginState } from '@/game/systems/DailyLoginSystem';
import { localSaveAdapter } from '@/game/systems/SaveSystem';

export interface LevelRecord {
  stars: StarCount;
  bestTimeSeconds: number;
  bestMoves: number;
  timesPlayed: number;
}

interface PlayerData {
  coins: number;
  totalXp: number;
  /** Lifetime coins earned (never decreases on spend) — the stat
   *  achievements like "Treasure Hoard" track, distinct from `coins`
   *  which is a spendable balance. */
  lifetimeCoinsEarned: number;
  totalHintsUsed: number;
  endlessBestStreak: number;
  rushBestScore: number;
  levelRecords: Record<string, LevelRecord>;
  achievementProgress: Record<string, AchievementProgress>;
  dailyLogin: DailyLoginState;
}

interface PlayerActions {
  recordLevelCompletion: (
    level: LevelDefinition,
    result: PuzzleAttemptResult
  ) => { stars: StarCount; coinsEarned: number; xpEarned: number; newlyUnlockedAchievements: AchievementDefinition[] };
  spendCoins: (amount: number) => boolean;
  addCoins: (amount: number) => void;
  claimDailyLoginReward: () => DailyLoginResult;
  recordEndlessStreak: (streak: number) => void;
  recordRushScore: (score: number) => void;
  recordHintUsed: () => void;
  resetProgress: () => void;
}

type PlayerState = PlayerData & PlayerActions;

const INITIAL_DATA: PlayerData = {
  coins: 100,
  totalXp: 0,
  lifetimeCoinsEarned: 100,
  totalHintsUsed: 0,
  endlessBestStreak: 0,
  rushBestScore: 0,
  levelRecords: {},
  achievementProgress: {},
  dailyLogin: INITIAL_DAILY_LOGIN_STATE
};

function buildStatsSnapshot(data: PlayerData): PlayerStatsSnapshot {
  const records = Object.values(data.levelRecords);
  return {
    levelsCompleted: records.length,
    totalStars: records.reduce((sum, r) => sum + r.stars, 0),
    perfectClears: records.filter((r) => r.stars === 3).length,
    coinsEarned: data.lifetimeCoinsEarned,
    dailyStreak: data.dailyLogin.currentStreak,
    endlessBestStreak: data.endlessBestStreak,
    rushBestScore: data.rushBestScore,
    hintsUsed: data.totalHintsUsed
  };
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      ...INITIAL_DATA,

      recordLevelCompletion: (level, result) => {
        const stars = calculateStars(level, result);
        const coinsEarned = coinsForStars(level, stars);
        const xpEarned = xpForStars(level, stars);
        let newlyUnlockedAchievements: AchievementDefinition[] = [];

        // Campaign (chapter >= 1) and Daily Challenge (chapter 0) are
        // stable, finite level ids worth remembering forever. Rush
        // (chapter -1) and Endless (chapter -2) mint a fresh procedural id
        // every single puzzle, so persisting a `levelRecords` entry for
        // each one would grow the save file unboundedly over a long
        // session for no player-facing benefit — those modes still earn
        // coins/XP and feed their own dedicated achievements
        // (rushBestScore/endlessBestStreak), just not per-puzzle records.
        const isPersistentLevel = level.chapter >= 0;

        set((state) => {
          let levelRecords = state.levelRecords;
          if (isPersistentLevel) {
            const prevRecord = state.levelRecords[level.id];
            const nextRecord: LevelRecord = {
              stars: Math.max(prevRecord?.stars ?? 0, stars) as StarCount,
              bestTimeSeconds: prevRecord ? Math.min(prevRecord.bestTimeSeconds, result.timeSeconds) : result.timeSeconds,
              bestMoves: prevRecord ? Math.min(prevRecord.bestMoves, result.moves) : result.moves,
              timesPlayed: (prevRecord?.timesPlayed ?? 0) + 1
            };
            levelRecords = { ...state.levelRecords, [level.id]: nextRecord };
          }
          const lifetimeCoinsEarned = state.lifetimeCoinsEarned + coinsEarned;

          const snapshot = buildStatsSnapshot({ ...state, levelRecords, lifetimeCoinsEarned });
          const { progress, newlyUnlocked } = evaluateAchievements(snapshot, state.achievementProgress);
          newlyUnlockedAchievements = newlyUnlocked;

          return {
            levelRecords,
            lifetimeCoinsEarned,
            coins: state.coins + coinsEarned,
            totalXp: state.totalXp + xpEarned,
            achievementProgress: progress
          };
        });

        return { stars, coinsEarned, xpEarned, newlyUnlockedAchievements };
      },

      spendCoins: (amount) => {
        if (get().coins < amount) return false;
        set((state) => ({ coins: state.coins - amount }));
        return true;
      },

      addCoins: (amount) =>
        set((state) => ({
          coins: state.coins + amount,
          lifetimeCoinsEarned: state.lifetimeCoinsEarned + amount
        })),

      claimDailyLoginReward: () => {
        const state = get();
        const result = claimDailyLogin(state.dailyLogin);
        if (result.claimed) {
          const lifetimeCoinsEarned = state.lifetimeCoinsEarned + result.rewardCoins;
          const snapshot = buildStatsSnapshot({ ...state, dailyLogin: result.state, lifetimeCoinsEarned });
          const { progress } = evaluateAchievements(snapshot, state.achievementProgress);
          set({
            dailyLogin: result.state,
            coins: state.coins + result.rewardCoins,
            lifetimeCoinsEarned,
            achievementProgress: progress
          });
        }
        return result;
      },

      recordEndlessStreak: (streak) =>
        set((state) => {
          if (streak <= state.endlessBestStreak) return {};
          const endlessBestStreak = streak;
          const snapshot = buildStatsSnapshot({ ...state, endlessBestStreak });
          const { progress } = evaluateAchievements(snapshot, state.achievementProgress);
          return { endlessBestStreak, achievementProgress: progress };
        }),

      recordRushScore: (score) =>
        set((state) => {
          if (score <= state.rushBestScore) return {};
          const rushBestScore = score;
          const snapshot = buildStatsSnapshot({ ...state, rushBestScore });
          const { progress } = evaluateAchievements(snapshot, state.achievementProgress);
          return { rushBestScore, achievementProgress: progress };
        }),

      recordHintUsed: () =>
        set((state) => {
          const totalHintsUsed = state.totalHintsUsed + 1;
          const snapshot = buildStatsSnapshot({ ...state, totalHintsUsed });
          const { progress } = evaluateAchievements(snapshot, state.achievementProgress);
          return { totalHintsUsed, achievementProgress: progress };
        }),

      resetProgress: () => set(INITIAL_DATA)
    }),
    {
      name: 'mindscape-player-save-v1',
      storage: createJSONStorage(() => localSaveAdapter)
    }
  )
);
