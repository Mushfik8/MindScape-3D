import { create } from 'zustand';
import type { GameMode, Screen } from '@/types';

/**
 * Session-only navigation state (never persisted — a fresh app launch
 * always starts at the menu). Uses a screen *stack* rather than a single
 * current-screen field specifically so the Android hardware/gesture back
 * button (wired up in `App.tsx` via Capacitor's App plugin) can pop one
 * level instead of exiting the app.
 */
interface GameState {
  screenStack: Screen[];
  mode: GameMode;
  activeLevelId: string | null;
  rushSequenceSeed: number | null;
  endlessRunSeed: number | null;

  currentScreen: () => Screen;
  pushScreen: (screen: Screen) => void;
  /** Returns false (and does nothing) if already at the root screen. */
  popScreen: () => boolean;
  replaceScreen: (screen: Screen) => void;
  startCampaignLevel: (levelId: string) => void;
  startDailyChallenge: () => void;
  startEndless: (seed: number) => void;
  startRush: (seed: number) => void;
  /** Swaps the active campaign level without touching the screen stack —
   *  used by "Next Puzzle" (already on the puzzle screen), as opposed to
   *  `startCampaignLevel` (entering gameplay fresh from the map). Without
   *  this distinction, tapping "Next" repeatedly would push a new 'puzzle'
   *  entry onto the stack every time, and the Android back button would
   *  need one press per level played instead of one press to leave gameplay. */
  advanceLevel: (levelId: string) => void;
}

export const useGameStore = create<GameState>()((set, get) => ({
  screenStack: ['menu'],
  mode: 'campaign',
  activeLevelId: null,
  rushSequenceSeed: null,
  endlessRunSeed: null,

  currentScreen: () => {
    const stack = get().screenStack;
    return stack[stack.length - 1];
  },

  pushScreen: (screen) => set((state) => ({ screenStack: [...state.screenStack, screen] })),

  popScreen: () => {
    const stack = get().screenStack;
    if (stack.length <= 1) return false;
    set({ screenStack: stack.slice(0, -1) });
    return true;
  },

  replaceScreen: (screen) => set((state) => ({ screenStack: [...state.screenStack.slice(0, -1), screen] })),

  startCampaignLevel: (levelId) =>
    set((state) => ({ mode: 'campaign', activeLevelId: levelId, screenStack: [...state.screenStack, 'puzzle'] })),

  startDailyChallenge: () =>
    set((state) => ({ mode: 'daily', activeLevelId: null, screenStack: [...state.screenStack, 'puzzle'] })),

  startEndless: (seed) =>
    set((state) => ({ mode: 'endless', endlessRunSeed: seed, activeLevelId: null, screenStack: [...state.screenStack, 'puzzle'] })),

  startRush: (seed) =>
    set((state) => ({ mode: 'rush', rushSequenceSeed: seed, activeLevelId: null, screenStack: [...state.screenStack, 'puzzle'] })),

  advanceLevel: (levelId) => set({ activeLevelId: levelId })
}));
