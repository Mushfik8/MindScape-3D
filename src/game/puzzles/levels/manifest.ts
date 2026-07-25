import type { Difficulty, LevelDefinition } from '@/types';
import { ALL_PUZZLE_TYPES } from '@/types';
import { hashStringToSeed } from '@/utils/random';
import { PUZZLE_REGISTRY } from '../registry';
import { HANDCRAFTED_LEVELS } from './handcrafted';

/**
 * The "500 puzzle framework" made real: the campaign starts with the 20
 * curated levels from `handcrafted.ts` (chapters 1-2), then fills every
 * remaining slot, up to `targetCount`, by cycling through all ten
 * mechanics and calling that mechanic's own generator with a seed derived
 * from its chapter/position — deterministically, so chapter 47 looks the
 * same today as it will next month. Difficulty ramps gently across
 * generated chapters and caps at 5.
 *
 * This is genuinely lazy and cached: nothing is generated until something
 * calls `buildLevelManifest`, and the result for a given `targetCount` is
 * computed once per session, not once per screen render.
 */

const LEVELS_PER_CHAPTER = ALL_PUZZLE_TYPES.length; // one of each mechanic per chapter, mirroring chapters 1-2

let cache: { targetCount: number; levels: LevelDefinition[] } | null = null;

function difficultyForChapter(chapter: number): Difficulty {
  const raw = 2 + Math.floor((chapter - 3) / 3);
  return Math.max(1, Math.min(5, raw)) as Difficulty;
}

export function buildLevelManifest(targetCount = 500): LevelDefinition[] {
  if (cache && cache.targetCount === targetCount) return cache.levels;

  const levels: LevelDefinition[] = [...HANDCRAFTED_LEVELS];
  const startChapter = Math.max(...HANDCRAFTED_LEVELS.map((l) => l.chapter)) + 1;

  let chapter = startChapter;
  let indexInChapter = 1;
  let typeCursor = 0;

  while (levels.length < targetCount) {
    const puzzleType = ALL_PUZZLE_TYPES[typeCursor % ALL_PUZZLE_TYPES.length];
    const difficulty = difficultyForChapter(chapter);
    const meta = PUZZLE_REGISTRY[puzzleType];
    const seed = hashStringToSeed(`gen-${puzzleType}-${chapter}-${indexInChapter}`);

    levels.push({
      id: `gen-${chapter}-${indexInChapter}`,
      puzzleType,
      chapter,
      indexInChapter,
      title: `${meta.label} ${chapter}-${indexInChapter}`,
      difficulty,
      parTimeSeconds: 15 + difficulty * 8,
      parMoves: 3 + difficulty * 2,
      config: meta.generate(difficulty, seed),
      rewardCoins: 20 + difficulty * 10,
      rewardXP: 15 + difficulty * 8,
      source: 'generated'
    });

    typeCursor++;
    indexInChapter++;
    if (indexInChapter > LEVELS_PER_CHAPTER) {
      indexInChapter = 1;
      chapter++;
    }
  }

  cache = { targetCount, levels };
  return levels;
}

export function getLevelsByChapter(targetCount = 500): Map<number, LevelDefinition[]> {
  const manifest = buildLevelManifest(targetCount);
  const map = new Map<number, LevelDefinition[]>();
  for (const level of manifest) {
    const list = map.get(level.chapter) ?? [];
    list.push(level);
    map.set(level.chapter, list);
  }
  return map;
}

export function getLevelById(id: string, targetCount = 500): LevelDefinition | undefined {
  return buildLevelManifest(targetCount).find((l) => l.id === id);
}

export function getNextLevel(currentId: string, targetCount = 500): LevelDefinition | undefined {
  const manifest = buildLevelManifest(targetCount);
  const idx = manifest.findIndex((l) => l.id === currentId);
  if (idx === -1 || idx + 1 >= manifest.length) return undefined;
  return manifest[idx + 1];
}
