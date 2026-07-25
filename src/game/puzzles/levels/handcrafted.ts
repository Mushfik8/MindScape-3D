import type { LevelDefinition } from '@/types';
import { generateLaserReflectionConfig } from '../laserReflection/logic';
import { generatePipeConnectionConfig } from '../pipeConnection/logic';
import { generateCircuitConfig } from '../circuit/logic';
import { generateMirrorConfig } from '../mirror/logic';
import { generateGearMechanismConfig } from '../gearMechanism/logic';
import { generateHiddenPathConfig } from '../hiddenPath/logic';
import { generateSlidingBlockConfig } from '../slidingBlock/logic';

/**
 * The MVP's 20 hand-picked campaign levels — two chapters that walk through
 * all ten mechanics twice: Chapter 1 teaches each one gently, Chapter 2
 * revisits every mechanic with a tighter par and a bit more board.
 *
 * A note on "handcrafted": for the five simplest data shapes (Cube
 * Rotation, Color Match, Gravity — plus the Sliding Block tutorial) the
 * cell/grid data below is authored by hand and hand-verified (solution
 * paths worked out and left in comments). For the denser grid puzzles
 * (Laser, Pipe, Circuit, Mirror, Gear, Hidden Path, and the Sliding Block
 * challenge level) writing out a full valid grid by hand is needlessly
 * error-prone when the puzzle already has a solvability-checked generator
 * — so those levels are produced by calling that generator once, at module
 * load, with a specific curated seed chosen for a good layout. Either way
 * the result is a fixed, permanent config baked into this file: unlike
 * Endless Mode, replaying campaign level `c1-05` always gives the same
 * board. See `docs/ADDING_CONTENT.md` for how to add more.
 */

export const HANDCRAFTED_LEVELS: LevelDefinition[] = [
  // ---------------------------------------------------------------------
  // Chapter 1 — First Steps (difficulty 1: teach the mechanic, no pressure)
  // ---------------------------------------------------------------------
  {
    id: 'c1-01',
    puzzleType: 'cube-rotation',
    chapter: 1,
    indexInChapter: 1,
    title: 'First Spin',
    difficulty: 1,
    parTimeSeconds: 18,
    parMoves: 3,
    rewardCoins: 20,
    rewardXP: 15,
    source: 'handcrafted',
    config: {
      faceColors: { px: 'coral', nx: 'mint', py: 'sun', ny: 'periwinkle', pz: 'lavender', nz: 'blush' },
      targetColor: 'sun',
      maxMoves: 4
    }
  },
  {
    id: 'c1-02',
    puzzleType: 'gravity',
    chapter: 1,
    indexInChapter: 2,
    title: 'Ice and Edges',
    difficulty: 1,
    parTimeSeconds: 18,
    parMoves: 2,
    rewardCoins: 20,
    rewardXP: 15,
    source: 'handcrafted',
    // Verified solution: swipe East (stops at grid edge x=3), then South
    // (stops at grid edge y=3) — lands exactly on the goal in 2 moves.
    config: {
      width: 4,
      height: 4,
      walls: [
        [false, false, false, false],
        [false, true, false, false],
        [false, false, false, false],
        [false, false, true, false]
      ],
      start: { x: 0, y: 0 },
      goal: { x: 3, y: 3 }
    }
  },
  {
    id: 'c1-03',
    puzzleType: 'color-match',
    chapter: 1,
    indexInChapter: 3,
    title: 'Paint the Board',
    difficulty: 1,
    parTimeSeconds: 20,
    parMoves: 4,
    rewardCoins: 20,
    rewardXP: 15,
    source: 'handcrafted',
    config: {
      size: 4,
      palette: ['coral', 'mint', 'sun'],
      grid: [
        ['coral', 'coral', 'mint', 'mint'],
        ['coral', 'sun', 'sun', 'mint'],
        ['sun', 'sun', 'coral', 'mint'],
        ['mint', 'coral', 'coral', 'sun']
      ]
    }
  },
  {
    id: 'c1-04',
    puzzleType: 'sliding-block',
    chapter: 1,
    indexInChapter: 4,
    title: 'Move It Aside',
    difficulty: 1,
    parTimeSeconds: 20,
    parMoves: 2,
    rewardCoins: 20,
    rewardXP: 15,
    source: 'handcrafted',
    // Verified solution: swipe the vertical blocker South to clear column
    // x=3, then swipe the target East all the way to the exit — 2 moves.
    config: {
      width: 5,
      height: 5,
      exitDir: 'E',
      blocks: [
        { id: 'target', x: 0, y: 2, length: 2, orientation: 'h', isTarget: true },
        { id: 'b0', x: 3, y: 2, length: 2, orientation: 'v' }
      ]
    }
  },
  {
    id: 'c1-05',
    puzzleType: 'laser-reflection',
    chapter: 1,
    indexInChapter: 5,
    title: 'Bend the Beam',
    difficulty: 1,
    parTimeSeconds: 20,
    parMoves: 2,
    rewardCoins: 20,
    rewardXP: 15,
    source: 'handcrafted',
    config: generateLaserReflectionConfig(1, 190001)
  },
  {
    id: 'c1-06',
    puzzleType: 'pipe-connection',
    chapter: 1,
    indexInChapter: 6,
    title: 'Turn the Tap',
    difficulty: 1,
    parTimeSeconds: 20,
    parMoves: 3,
    rewardCoins: 20,
    rewardXP: 15,
    source: 'handcrafted',
    config: generatePipeConnectionConfig(1, 190002)
  },
  {
    id: 'c1-07',
    puzzleType: 'gear-mechanism',
    chapter: 1,
    indexInChapter: 7,
    title: 'Meshed Together',
    difficulty: 1,
    parTimeSeconds: 20,
    parMoves: 2,
    rewardCoins: 20,
    rewardXP: 15,
    source: 'handcrafted',
    config: generateGearMechanismConfig(1, 190003)
  },
  {
    id: 'c1-08',
    puzzleType: 'circuit',
    chapter: 1,
    indexInChapter: 8,
    title: 'Flip the Switch',
    difficulty: 1,
    parTimeSeconds: 22,
    parMoves: 3,
    rewardCoins: 22,
    rewardXP: 16,
    source: 'handcrafted',
    config: generateCircuitConfig(1, 190004)
  },
  {
    id: 'c1-09',
    puzzleType: 'mirror',
    chapter: 1,
    indexInChapter: 9,
    title: 'Borrowed Light',
    difficulty: 1,
    parTimeSeconds: 22,
    parMoves: 3,
    rewardCoins: 22,
    rewardXP: 16,
    source: 'handcrafted',
    config: generateMirrorConfig(1, 190005)
  },
  {
    id: 'c1-10',
    puzzleType: 'hidden-path',
    chapter: 1,
    indexInChapter: 10,
    title: 'A Different Angle',
    difficulty: 1,
    parTimeSeconds: 25,
    parMoves: 1,
    rewardCoins: 25,
    rewardXP: 18,
    source: 'handcrafted',
    config: generateHiddenPathConfig(1, 190006)
  },

  // ---------------------------------------------------------------------
  // Chapter 2 — Rising Challenge (difficulty 2-3: same ten mechanics, more bite)
  // ---------------------------------------------------------------------
  {
    id: 'c2-01',
    puzzleType: 'cube-rotation',
    chapter: 2,
    indexInChapter: 1,
    title: 'Quick Turns',
    difficulty: 2,
    parTimeSeconds: 16,
    parMoves: 3,
    rewardCoins: 30,
    rewardXP: 22,
    source: 'handcrafted',
    config: {
      faceColors: { px: 'blush', nx: 'sun', py: 'coral', ny: 'lavender', pz: 'periwinkle', nz: 'mint' },
      targetColor: 'periwinkle',
      maxMoves: 3
    }
  },
  {
    id: 'c2-02',
    puzzleType: 'gravity',
    chapter: 2,
    indexInChapter: 2,
    title: 'Three Turns',
    difficulty: 3,
    parTimeSeconds: 24,
    parMoves: 3,
    rewardCoins: 34,
    rewardXP: 24,
    source: 'handcrafted',
    // Verified solution: South (stops at wall above (0,2)) -> East (stops
    // at wall before (3,1)) -> South (rides the column to the bottom edge,
    // landing exactly on the goal). 3 moves.
    config: {
      width: 5,
      height: 5,
      walls: [
        [false, false, false, false, false],
        [false, false, false, true, false],
        [true, false, false, false, false],
        [false, false, false, false, false],
        [false, false, false, false, false]
      ],
      start: { x: 0, y: 0 },
      goal: { x: 2, y: 4 }
    }
  },
  {
    id: 'c2-03',
    puzzleType: 'color-match',
    chapter: 2,
    indexInChapter: 3,
    title: 'Fuller Palette',
    difficulty: 3,
    parTimeSeconds: 28,
    parMoves: 6,
    rewardCoins: 34,
    rewardXP: 24,
    source: 'handcrafted',
    config: {
      size: 5,
      palette: ['coral', 'mint', 'sun', 'periwinkle'],
      grid: [
        ['coral', 'coral', 'mint', 'periwinkle', 'periwinkle'],
        ['sun', 'coral', 'mint', 'mint', 'periwinkle'],
        ['sun', 'sun', 'coral', 'mint', 'coral'],
        ['periwinkle', 'sun', 'coral', 'coral', 'mint'],
        ['periwinkle', 'periwinkle', 'sun', 'mint', 'sun']
      ]
    }
  },
  {
    id: 'c2-04',
    puzzleType: 'sliding-block',
    chapter: 2,
    indexInChapter: 4,
    title: 'Traffic Jam',
    difficulty: 3,
    parTimeSeconds: 30,
    parMoves: 4,
    rewardCoins: 34,
    rewardXP: 24,
    source: 'handcrafted',
    config: generateSlidingBlockConfig(3, 290001)
  },
  {
    id: 'c2-05',
    puzzleType: 'laser-reflection',
    chapter: 2,
    indexInChapter: 5,
    title: 'Double Bounce',
    difficulty: 3,
    parTimeSeconds: 28,
    parMoves: 4,
    rewardCoins: 34,
    rewardXP: 24,
    source: 'handcrafted',
    config: generateLaserReflectionConfig(3, 290002)
  },
  {
    id: 'c2-06',
    puzzleType: 'pipe-connection',
    chapter: 2,
    indexInChapter: 6,
    title: 'Longer Line',
    difficulty: 3,
    parTimeSeconds: 30,
    parMoves: 5,
    rewardCoins: 34,
    rewardXP: 24,
    source: 'handcrafted',
    config: generatePipeConnectionConfig(3, 290003)
  },
  {
    id: 'c2-07',
    puzzleType: 'gear-mechanism',
    chapter: 2,
    indexInChapter: 7,
    title: 'The Full Train',
    difficulty: 3,
    parTimeSeconds: 26,
    parMoves: 2,
    rewardCoins: 34,
    rewardXP: 24,
    source: 'handcrafted',
    config: generateGearMechanismConfig(3, 290004)
  },
  {
    id: 'c2-08',
    puzzleType: 'circuit',
    chapter: 2,
    indexInChapter: 8,
    title: 'Two Switches',
    difficulty: 3,
    parTimeSeconds: 32,
    parMoves: 6,
    rewardCoins: 36,
    rewardXP: 26,
    source: 'handcrafted',
    config: generateCircuitConfig(3, 290005)
  },
  {
    id: 'c2-09',
    puzzleType: 'mirror',
    chapter: 2,
    indexInChapter: 9,
    title: 'Split Decision',
    difficulty: 3,
    parTimeSeconds: 34,
    parMoves: 5,
    rewardCoins: 36,
    rewardXP: 26,
    source: 'handcrafted',
    config: generateMirrorConfig(3, 290006)
  },
  {
    id: 'c2-10',
    puzzleType: 'hidden-path',
    chapter: 2,
    indexInChapter: 10,
    title: 'Narrow Window',
    difficulty: 3,
    parTimeSeconds: 32,
    parMoves: 1,
    rewardCoins: 36,
    rewardXP: 26,
    source: 'handcrafted',
    config: generateHiddenPathConfig(3, 290007)
  }
];
