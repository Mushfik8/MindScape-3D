import { todaySeedString } from '@/utils/random';

/**
 * Calendar-day login streak. Deliberately keyed off calendar dates (UTC)
 * rather than "hours since last open" — a streak should survive playing at
 * 11pm one day and 6am the next, which an elapsed-time check would break.
 */
export interface DailyLoginState {
  lastClaimedDate: string | null;
  currentStreak: number;
  longestStreak: number;
}

export const INITIAL_DAILY_LOGIN_STATE: DailyLoginState = {
  lastClaimedDate: null,
  currentStreak: 0,
  longestStreak: 0
};

const REWARD_BY_STREAK_DAY = [20, 25, 30, 40, 50, 65, 100]; // day 1..7, then holds at day-7's value

export function dailyRewardForStreakDay(day: number): number {
  const idx = Math.min(Math.max(day, 1), REWARD_BY_STREAK_DAY.length) - 1;
  return REWARD_BY_STREAK_DAY[idx];
}

export interface DailyLoginResult {
  state: DailyLoginState;
  rewardCoins: number;
  /** False if today's reward was already claimed this session/date. */
  claimed: boolean;
  streakDay: number;
}

export function claimDailyLogin(state: DailyLoginState, today: Date = new Date()): DailyLoginResult {
  const todayStr = todaySeedString(today);
  if (state.lastClaimedDate === todayStr) {
    return { state, rewardCoins: 0, claimed: false, streakDay: state.currentStreak };
  }

  const yesterday = new Date(today);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const wasConsecutive = state.lastClaimedDate === todaySeedString(yesterday);

  const streakDay = wasConsecutive ? state.currentStreak + 1 : 1;
  const nextState: DailyLoginState = {
    lastClaimedDate: todayStr,
    currentStreak: streakDay,
    longestStreak: Math.max(state.longestStreak, streakDay)
  };

  return { state: nextState, rewardCoins: dailyRewardForStreakDay(streakDay), claimed: true, streakDay };
}
