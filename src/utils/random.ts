/**
 * Deterministic, seedable randomness.
 *
 * Every procedural puzzle generator in the game takes a numeric seed and
 * must produce the exact same puzzle for that seed, forever. This is what
 * lets Daily Challenge give every player on Earth the same puzzle on the
 * same date, and what lets Endless Mode be resumed/replayed deterministically
 * without storing the full puzzle state.
 */

export type RNG = () => number;

/** mulberry32 — tiny, fast, good-enough distribution for gameplay content
 *  (not cryptographic; that's not a goal here). */
export function createSeededRandom(seed: number): RNG {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Turns any string (a level id, a date string like "2026-07-24") into a
 *  well-distributed 32-bit seed. cyrb hash — small and dependency-free. */
export function hashStringToSeed(str: string): number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

/** Integer in [min, max], inclusive. */
export function randInt(rng: RNG, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

/** Pick one element. Throws on an empty array — callers should never hand
 *  this an empty pool, and failing loudly beats silently returning undefined. */
export function pick<T>(rng: RNG, arr: readonly T[]): T {
  if (arr.length === 0) throw new Error('pick() called with an empty array');
  return arr[Math.floor(rng() * arr.length)];
}

/** Fisher-Yates shuffle, seeded, non-mutating. */
export function shuffle<T>(rng: RNG, arr: readonly T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Weighted pick from `[value, weight][]` pairs. */
export function pickWeighted<T>(rng: RNG, entries: Array<[T, number]>): T {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [value, weight] of entries) {
    r -= weight;
    if (r <= 0) return value;
  }
  return entries[entries.length - 1][0];
}

export function todaySeedString(date = new Date()): string {
  return `${date.getUTCFullYear()}-${date.getUTCMonth() + 1}-${date.getUTCDate()}`;
}
