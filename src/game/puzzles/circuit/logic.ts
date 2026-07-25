import type { Difficulty } from '@/types';
import { createSeededRandom } from '@/utils/random';
import { Dir, coordKey } from '../utils/grid';
import { FlowCell, simulateFlow } from '../utils/flowSimulation';
import { buildFlowPath } from '../utils/pathBuilder';

/**
 * Circuit — same flow-network engine as Pipe Connection (see
 * `utils/pathBuilder.ts` and `utils/flowSimulation.ts`), but a few path
 * cells become toggle switches instead of rotatable wire: tap to flip
 * on/off. All bulbs must be lit — current must flow *and* every switch
 * along the way must be closed. This single added interaction (toggle vs.
 * rotate) is enough to make Circuit feel meaningfully different from Pipe
 * Connection while reusing all the same validated plumbing underneath.
 */

export interface CircuitConfig {
  width: number;
  height: number;
  cells: FlowCell[][];
  solution: Record<string, Dir[]>;
  switchKeys: string[];
}

export function generateCircuitConfig(difficulty: Difficulty, seed: number): CircuitConfig {
  const rng = createSeededRandom(seed);
  const { width, height, cells, solution, pathCoords } = buildFlowPath(difficulty, rng);

  const interiorCoords = pathCoords.slice(1, -1);
  const switchCount = Math.min(1 + Math.floor(difficulty / 2), interiorCoords.length, 3);
  const switchKeys: string[] = [];

  const chosenIndices = new Set<number>();
  for (let i = 0; i < switchCount; i++) {
    const idx = Math.min(Math.floor(((i + 1) / (switchCount + 1)) * interiorCoords.length), interiorCoords.length - 1);
    chosenIndices.add(idx);
  }

  for (const idx of chosenIndices) {
    const coord = interiorCoords[idx];
    const key = coordKey(coord.x, coord.y);
    const correctConnections = solution[key];
    if (!correctConnections) continue;
    cells[coord.y][coord.x] = { type: 'switch', connections: correctConnections, locked: true, switchOn: false };
    delete solution[key];
    switchKeys.push(key);
  }

  return { width, height, cells, solution, switchKeys };
}

export function isCircuitSolved(config: CircuitConfig): boolean {
  return simulateFlow(config.cells, config.width, config.height).allSinksPowered;
}
