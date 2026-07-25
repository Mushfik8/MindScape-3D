import type { Difficulty } from '@/types';
import { createSeededRandom } from '@/utils/random';
import { Dir } from '../utils/grid';
import { FlowCell, simulateFlow } from '../utils/flowSimulation';
import { buildFlowPath } from '../utils/pathBuilder';

/**
 * Pipe Connection — tap a pipe piece to rotate it 90°; connect the source
 * to the sink. Built on the shared `buildFlowPath` generator (see
 * `utils/pathBuilder.ts`): a real path is carved first, then every piece
 * is rotated 1-3 steps away from its solved orientation, so every puzzle
 * is guaranteed fixable by construction.
 */

export interface PipeConnectionConfig {
  width: number;
  height: number;
  cells: FlowCell[][];
  /** Correct (solved) connection set per rotatable cell, keyed "x,y". Used
   *  only by the Hint System. */
  solution: Record<string, Dir[]>;
}

export function generatePipeConnectionConfig(difficulty: Difficulty, seed: number): PipeConnectionConfig {
  const rng = createSeededRandom(seed);
  const { width, height, cells, solution } = buildFlowPath(difficulty, rng);
  return { width, height, cells, solution };
}

export function isPipeSolved(config: PipeConnectionConfig): boolean {
  return simulateFlow(config.cells, config.width, config.height).allSinksPowered;
}
