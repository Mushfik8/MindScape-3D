import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { PuzzleType } from '@/types';
import type { PuzzleComponentProps, PuzzleRegistryEntry } from './types';
import { generateCubeRotationConfig } from './cubeRotation/logic';
import { generateLaserReflectionConfig } from './laserReflection/logic';
import { generatePipeConnectionConfig } from './pipeConnection/logic';
import { generateGravityConfig } from './gravity/logic';
import { generateHiddenPathConfig } from './hiddenPath/logic';
import { generateSlidingBlockConfig } from './slidingBlock/logic';
import { generateColorMatchConfig } from './colorMatch/logic';
import { generateGearMechanismConfig } from './gearMechanism/logic';
import { generateCircuitConfig } from './circuit/logic';
import { generateMirrorConfig } from './mirror/logic';

/**
 * TypeScript's function-parameter contravariance means a component typed
 * for one specific config (e.g. `PuzzleComponentProps<CubeRotationConfig>`)
 * is correctly *not* assignable to the registry's necessarily-heterogeneous
 * `PuzzleComponentProps<unknown>` slot — the compiler can't know that
 * `PuzzleScreen` will only ever hand a cube-rotation config to the
 * cube-rotation component. That guarantee is enforced elsewhere (the
 * generator's return type and the level data), not by this storage type,
 * so this single, well-contained bridge replaces what would otherwise be
 * a repeated `as unknown as ...` on every entry below.
 */
function registryComponent<TConfig>(
  loader: () => Promise<{ default: ComponentType<PuzzleComponentProps<TConfig>> }>
): LazyExoticComponent<ComponentType<PuzzleComponentProps<unknown>>> {
  return lazy(loader) as unknown as LazyExoticComponent<ComponentType<PuzzleComponentProps<unknown>>>;
}

/**
 * The single source of truth mapping a puzzle type id to everything the
 * rest of the app needs: its lazily-loaded 3D component (code-split so a
 * player who's only ever played Pipe puzzles never downloads the Gear
 * Mechanism bundle), its procedural generator, and small display metadata.
 *
 * Adding an 11th puzzle mechanic is a two-step process: build
 * `game/puzzles/<name>/{logic.ts,<Name>Puzzle.tsx}` following any existing
 * puzzle as a template, then add one entry here. Nothing else in the app —
 * not the level manifest, not the HUD, not Endless Mode — needs to change.
 */
export const PUZZLE_REGISTRY: Record<PuzzleType, PuzzleRegistryEntry> = {
  'cube-rotation': {
    type: 'cube-rotation',
    label: 'Cube Rotation',
    shortDescription: 'Swipe to spin the cube until the right color faces you.',
    icon: '🧊',
    Component: registryComponent(() => import('./cubeRotation/CubeRotationPuzzle')),
    generate: generateCubeRotationConfig
  },
  'laser-reflection': {
    type: 'laser-reflection',
    label: 'Laser Reflection',
    shortDescription: 'Rotate mirrors to route the beam into the receiver.',
    icon: '🔺',
    Component: registryComponent(() => import('./laserReflection/LaserReflectionPuzzle')),
    generate: generateLaserReflectionConfig
  },
  'pipe-connection': {
    type: 'pipe-connection',
    label: 'Pipe Connection',
    shortDescription: 'Rotate pipes to connect the source to the sink.',
    icon: '🔧',
    Component: registryComponent(() => import('./pipeConnection/PipeConnectionPuzzle')),
    generate: generatePipeConnectionConfig
  },
  gravity: {
    type: 'gravity',
    label: 'Gravity Slide',
    shortDescription: 'Swipe to slide the ball until it lands on the goal.',
    icon: '🪩',
    Component: registryComponent(() => import('./gravity/GravityPuzzle')),
    generate: generateGravityConfig
  },
  'hidden-path': {
    type: 'hidden-path',
    label: 'Hidden Path',
    shortDescription: 'Orbit the camera to find the angle that reveals the bridge.',
    icon: '🌉',
    Component: registryComponent(() => import('./hiddenPath/HiddenPathPuzzle')),
    generate: generateHiddenPathConfig
  },
  'sliding-block': {
    type: 'sliding-block',
    label: 'Sliding Blocks',
    shortDescription: 'Slide blocks out of the way to free the target piece.',
    icon: '🧩',
    Component: registryComponent(() => import('./slidingBlock/SlidingBlockPuzzle')),
    generate: generateSlidingBlockConfig
  },
  'color-match': {
    type: 'color-match',
    label: 'Color Match',
    shortDescription: 'Flood the whole board into a single color.',
    icon: '🎨',
    Component: registryComponent(() => import('./colorMatch/ColorMatchPuzzle')),
    generate: generateColorMatchConfig
  },
  'gear-mechanism': {
    type: 'gear-mechanism',
    label: 'Gear Mechanism',
    shortDescription: 'Turn the driver gear to bring the target gear to its mark.',
    icon: '⚙️',
    Component: registryComponent(() => import('./gearMechanism/GearMechanismPuzzle')),
    generate: generateGearMechanismConfig
  },
  circuit: {
    type: 'circuit',
    label: 'Circuit',
    shortDescription: 'Rotate wires and flip switches to light every bulb.',
    icon: '💡',
    Component: registryComponent(() => import('./circuit/CircuitPuzzle')),
    generate: generateCircuitConfig
  },
  mirror: {
    type: 'mirror',
    label: 'Mirror',
    shortDescription: 'Place your limited mirrors to light every receiver.',
    icon: '🪞',
    Component: registryComponent(() => import('./mirror/MirrorPuzzle')),
    generate: generateMirrorConfig
  }
};

export function getPuzzleMeta(type: PuzzleType): PuzzleRegistryEntry {
  return PUZZLE_REGISTRY[type];
}
