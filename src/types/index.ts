/**
 * Cross-cutting types shared across stores, systems, and UI.
 * Puzzle-specific types live next to their puzzle (see `game/puzzles/<type>/logic.ts`)
 * to keep each puzzle module self-contained and easy to extend in isolation.
 */

/** The ten core puzzle mechanics. Adding an 11th means adding one id here
 *  and registering it in `game/puzzles/registry.tsx` — nothing else in the
 *  app needs to change. */
export type PuzzleType =
  | 'cube-rotation'
  | 'laser-reflection'
  | 'pipe-connection'
  | 'gravity'
  | 'hidden-path'
  | 'sliding-block'
  | 'color-match'
  | 'gear-mechanism'
  | 'circuit'
  | 'mirror';

export const ALL_PUZZLE_TYPES: PuzzleType[] = [
  'cube-rotation',
  'laser-reflection',
  'pipe-connection',
  'gravity',
  'hidden-path',
  'sliding-block',
  'color-match',
  'gear-mechanism',
  'circuit',
  'mirror'
];

/** Named palette colors used by puzzle content (grid tiles, cube faces, gems). */
export type ColorId = 'coral' | 'mint' | 'sun' | 'periwinkle' | 'lavender' | 'blush';

export const ALL_COLOR_IDS: ColorId[] = ['coral', 'mint', 'sun', 'periwinkle', 'lavender', 'blush'];

/** 1 = gentle introduction, 5 = expert. Drives generator parameters and
 *  star-rating thresholds uniformly across every puzzle type. */
export type Difficulty = 1 | 2 | 3 | 4 | 5;

export type StarCount = 0 | 1 | 2 | 3;

/** Where a level definition came from — surfaced in the level-select map so
 *  "generated" chapters can be styled/labelled distinctly from handcrafted ones. */
export type LevelSource = 'handcrafted' | 'generated';

export interface LevelDefinition<TConfig = unknown> {
  id: string;
  puzzleType: PuzzleType;
  chapter: number;
  indexInChapter: number;
  title: string;
  difficulty: Difficulty;
  /** Seconds elapsed at/under this = 3-star pace. */
  parTimeSeconds: number;
  /** Moves/taps at/under this = 3-star efficiency (puzzle types that don't
   *  use discrete moves just reuse this loosely for pacing). */
  parMoves: number;
  config: TConfig;
  rewardCoins: number;
  rewardXP: number;
  source: LevelSource;
}

/** Result of a single puzzle attempt, handed to the progression systems. */
export interface PuzzleAttemptResult {
  levelId: string;
  puzzleType: PuzzleType;
  timeSeconds: number;
  moves: number;
  hintsUsed: number;
  solved: boolean;
}

export type GameMode = 'campaign' | 'endless' | 'rush' | 'daily';

export type Screen =
  | 'boot'
  | 'menu'
  | 'map'
  | 'puzzle'
  | 'settings'
  | 'achievements';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  /** Target value the tracked stat must reach to unlock. */
  target: number;
  /** Which player stat this achievement watches (see AchievementSystem). */
  statKey:
    | 'levelsCompleted'
    | 'totalStars'
    | 'perfectClears'
    | 'coinsEarned'
    | 'dailyStreak'
    | 'endlessBestStreak'
    | 'rushBestScore'
    | 'hintsUsed';
  rewardCoins: number;
}

export interface AchievementProgress {
  id: string;
  progress: number;
  unlocked: boolean;
  unlockedAt?: number;
}
