import type { ComponentType, LazyExoticComponent } from 'react';
import type { Difficulty, GraphicsQuality, PuzzleType } from '@/types';

/**
 * Every puzzle component — regardless of mechanic — implements this exact
 * contract. `PuzzleScreen` doesn't know or care whether it's rendering a
 * cube or a gear train; it just hands over config + callbacks. This is what
 * makes the puzzle library "plug in a new mechanic without touching the
 * rest of the app" extensible.
 */
export interface PuzzleComponentProps<TConfig = unknown> {
  config: TConfig;
  /** Fired whenever the move/tap counter changes, so the HUD stays live. */
  onMoves: (moves: number) => void;
  /** Fired exactly once, the instant the win condition is satisfied. */
  onSolved: () => void;
  /** Increments by 1 each time the player taps the Hint button. */
  hintToken: number;
  /** Lets a puzzle skip expensive extras (trails, instancing counts) on 'low'. */
  quality: GraphicsQuality;
}

/**
 * A registry entry deliberately types its config generic as `unknown` at
 * this boundary — the registry is a heterogeneous map (ten different config
 * shapes), and `PuzzleScreen` only ever passes a level's own `config`
 * straight to its own `Component`, so the type is re-narrowed correctly at
 * the call site without ever needing an unsafe cast inside a puzzle module
 * itself. Each puzzle's `logic.ts` stays fully strict internally.
 */
export interface PuzzleRegistryEntry {
  type: PuzzleType;
  label: string;
  shortDescription: string;
  /** Small totem glyph shown on the level-select island and in the HUD title. */
  icon: string;
  Component: LazyExoticComponent<ComponentType<PuzzleComponentProps<unknown>>>;
  generate: (difficulty: Difficulty, seed: number) => unknown;
}
