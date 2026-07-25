import type { Difficulty } from '@/types';
import { createSeededRandom, randInt } from '@/utils/random';
import { ALL_DIRS, Dir, coordKey, inBounds, oppositeDir, step } from '../utils/grid';
import { BeamCell, orientationForTurn, simulateBeams } from '../utils/beamSimulation';

/**
 * Laser Reflection — tap fixed-position mirrors to cycle their orientation
 * ('/' <-> '\') and route a single beam from source to receiver.
 *
 * Generation strategy ("build the solution, then scramble it"): carve a
 * random walk from the source to a receiver, drop a correctly-oriented
 * mirror at every turn, remember that correct orientation as the puzzle's
 * hidden solution, then flip some/all of those mirrors to the wrong
 * orientation. Because the walk is self-avoiding and every turn is a real
 * mirror, the puzzle is solvable by construction — no BFS validation pass
 * needed here (unlike Pipe/Circuit's freer layouts).
 */

export interface LaserReflectionConfig {
  width: number;
  height: number;
  cells: BeamCell[][];
  /** Correct orientation for every rotatable mirror, keyed by "x,y". Used
   *  only by the Hint System — never read by the win-check itself. */
  solution: Record<string, 0 | 1>;
}

export function generateLaserReflectionConfig(difficulty: Difficulty, seed: number): LaserReflectionConfig {
  const rng = createSeededRandom(seed);
  const size = Math.min(4 + Math.floor(difficulty / 2), 6);
  const width = size;
  const height = size;

  const cells: BeamCell[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => ({ type: 'empty' as const }))
  );

  // Source on the left edge, pointing East.
  const sourceY = randInt(rng, 1, height - 2);
  const sourcePos = { x: 0, y: sourceY };
  cells[sourceY][0] = { type: 'source', emitDir: 'E' };

  const solution: Record<string, 0 | 1> = {};
  const visited = new Set<string>([coordKey(0, sourceY)]);

  let pos = sourcePos;
  let dir: Dir = 'E';
  const turnCount = Math.min(2 + difficulty, 6);
  let turnsPlaced = 0;
  let stepsSinceTurn = 0;
  const maxSteps = width + height + turnCount * 2;

  for (let i = 0; i < maxSteps && turnsPlaced < turnCount; i++) {
    const next = step(pos, dir);
    if (!inBounds(next.x, next.y, width, height) || visited.has(coordKey(next.x, next.y)) || (next.x === width - 1 && next.y !== sourceY)) {
      // Force a turn before running off the edge or colliding with self.
      const candidates = ALL_DIRS.filter((d) => {
        if (d === dir || d === oppositeDir(dir)) return false;
        const p = step(pos, d);
        return inBounds(p.x, p.y, width, height) && !visited.has(coordKey(p.x, p.y));
      });
      if (candidates.length === 0) break;
      const newDir = candidates[Math.floor(rng() * candidates.length)];
      cells[pos.y][pos.x] = { type: 'mirror', orientation: orientationForTurn(dir, newDir), locked: false };
      solution[coordKey(pos.x, pos.y)] = orientationForTurn(dir, newDir);
      dir = newDir;
      turnsPlaced++;
      stepsSinceTurn = 0;
      continue;
    }

    pos = next;
    visited.add(coordKey(pos.x, pos.y));
    stepsSinceTurn++;

    // Occasionally turn mid-walk once we've gone straight a couple of cells,
    // so paths aren't always a single dogleg.
    if (stepsSinceTurn >= 2 && turnsPlaced < turnCount - 1 && rng() < 0.45) {
      const candidates = ALL_DIRS.filter((d) => {
        if (d === dir || d === oppositeDir(dir)) return false;
        const p = step(pos, d);
        return inBounds(p.x, p.y, width, height) && !visited.has(coordKey(p.x, p.y));
      });
      if (candidates.length > 0) {
        const newDir = candidates[Math.floor(rng() * candidates.length)];
        cells[pos.y][pos.x] = { type: 'mirror', orientation: orientationForTurn(dir, newDir), locked: false };
        solution[coordKey(pos.x, pos.y)] = orientationForTurn(dir, newDir);
        dir = newDir;
        turnsPlaced++;
        stepsSinceTurn = 0;
      }
    }
  }

  // Walk to the receiver: keep going in the current direction until we hit
  // the edge (or as close as we can get), then place the receiver there.
  let receiverPos = pos;
  for (let i = 0; i < width + height; i++) {
    const next = step(receiverPos, dir);
    if (!inBounds(next.x, next.y, width, height) || visited.has(coordKey(next.x, next.y))) break;
    receiverPos = next;
    visited.add(coordKey(receiverPos.x, receiverPos.y));
  }
  cells[receiverPos.y][receiverPos.x] = { type: 'receiver' };

  // A couple of decorative fixed walls at higher difficulty — visual noise
  // that never blocks the true path since they only ever land on unvisited cells.
  if (difficulty >= 3) {
    let placed = 0;
    let guard = 0;
    while (placed < difficulty - 2 && guard++ < 40) {
      const x = randInt(rng, 0, width - 1);
      const y = randInt(rng, 0, height - 1);
      if (!visited.has(coordKey(x, y)) && cells[y][x].type === 'empty') {
        cells[y][x] = { type: 'wall' };
        placed++;
      }
    }
  }

  // Scramble: flip mirrors away from their solved orientation. Easy levels
  // leave a couple already-correct as a freebie.
  const mirrorKeys = Object.keys(solution);
  const flipCount = difficulty <= 2 ? Math.ceil(mirrorKeys.length * 0.6) : mirrorKeys.length;
  const toFlip = [...mirrorKeys].sort(() => rng() - 0.5).slice(0, flipCount);
  for (const key of toFlip) {
    const [x, y] = key.split(',').map(Number);
    const cell = cells[y][x];
    if (cell.type === 'mirror' && cell.orientation !== undefined) {
      cell.orientation = cell.orientation === 0 ? 1 : 0;
    }
  }

  return { width, height, cells, solution };
}

export function isLaserSolved(config: LaserReflectionConfig): boolean {
  const { litReceiverKeys } = simulateBeams(config.cells, config.width, config.height);
  for (let y = 0; y < config.height; y++) {
    for (let x = 0; x < config.width; x++) {
      if (config.cells[y][x].type === 'receiver' && !litReceiverKeys.has(coordKey(x, y))) return false;
    }
  }
  return true;
}
