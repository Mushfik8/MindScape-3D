import { create } from 'zustand';

/**
 * Reset at the start of every puzzle attempt — tracks the things the HUD
 * needs live (timer, move count) and the things scoring needs at the end
 * (hints used). Deliberately not persisted: an in-progress attempt is
 * abandoned, not saved, if the app closes mid-puzzle.
 */
interface PuzzleRuntimeState {
  elapsedSeconds: number;
  moves: number;
  hintsUsed: number;
  hintToken: number;
  status: 'idle' | 'playing' | 'solved';

  startPuzzle: () => void;
  tick: (deltaSeconds: number) => void;
  setMoves: (moves: number) => void;
  requestHint: () => void;
  markSolved: () => void;
  reset: () => void;
}

export const usePuzzleRuntimeStore = create<PuzzleRuntimeState>()((set) => ({
  elapsedSeconds: 0,
  moves: 0,
  hintsUsed: 0,
  hintToken: 0,
  status: 'idle',

  startPuzzle: () => set({ elapsedSeconds: 0, moves: 0, hintsUsed: 0, hintToken: 0, status: 'playing' }),

  tick: (deltaSeconds) =>
    set((state) => (state.status === 'playing' ? { elapsedSeconds: state.elapsedSeconds + deltaSeconds } : {})),

  setMoves: (moves) => set({ moves }),

  requestHint: () => set((state) => ({ hintToken: state.hintToken + 1, hintsUsed: state.hintsUsed + 1 })),

  markSolved: () => set((state) => (state.status === 'playing' ? { status: 'solved' } : {})),

  reset: () => set({ elapsedSeconds: 0, moves: 0, hintsUsed: 0, hintToken: 0, status: 'idle' })
}));
