/**
 * Hint economy — how many hints a player has and what the next one costs.
 * The actual hint *content* (which cell to highlight, which direction to
 * swipe) is puzzle-specific and lives inside each puzzle component, driven
 * by the `hintToken` prop from `PuzzleComponentProps`. This module only
 * answers "can they afford one, and what happens to their balance."
 */

export const HINT_COST_COINS = 15;
export const FREE_HINTS_PER_LEVEL = 1;

export function canAffordHint(coinBalance: number, freeHintsRemaining: number): boolean {
  return freeHintsRemaining > 0 || coinBalance >= HINT_COST_COINS;
}

export function hintCost(freeHintsRemaining: number): number {
  return freeHintsRemaining > 0 ? 0 : HINT_COST_COINS;
}
