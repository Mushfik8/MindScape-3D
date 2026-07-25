import type { Difficulty } from '@/types';
import { createSeededRandom, randInt } from '@/utils/random';
import { ALL_DIRS, Dir, coordKey, inBounds, oppositeDir, step } from '../utils/grid';
import { BeamCell, orientationForTurn, perpendicular, simulateBeams } from '../utils/beamSimulation';

/**
 * Mirror — unlike Laser Reflection (rotate mirrors that are already on the
 * grid), here the grid starts empty and the player *places* a limited
 * number of mirrors from a tray onto open cells, then taps a placed mirror
 * to flip its orientation. At higher difficulty a fixed splitter forks the
 * beam so two receivers must be lit with the same limited mirror budget —
 * a resource-constraint puzzle rather than a pure rotate-to-fix one.
 */

export interface MirrorPuzzleConfig {
  width: number;
  height: number;
  cells: BeamCell[][];
  /** How many mirrors the tray starts with — exactly enough at high
   *  difficulty, a spare or two at low difficulty. */
  mirrorBudget: number;
  /** Correct orientation for every empty slot that needs a mirror, keyed
   *  "x,y" — Hint System only; the win-check never reads this. */
  solution: Record<string, 0 | 1>;
}

export function generateMirrorConfig(difficulty: Difficulty, seed: number): MirrorPuzzleConfig {
  const rng = createSeededRandom(seed);
  const size = Math.min(5 + Math.floor(difficulty / 2), 7);
  const width = size;
  const height = size;

  const cells: BeamCell[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => ({ type: 'empty' as const }))
  );

  const sourceY = randInt(rng, 1, height - 2);
  cells[sourceY][0] = { type: 'source', emitDir: 'E' };

  const visited = new Set<string>([coordKey(0, sourceY)]);
  const solution: Record<string, 0 | 1> = {};
  const slotKeys: string[] = [];

  let pos = { x: 0, y: sourceY };
  let dir: Dir = 'E';
  const turnBudget = Math.min(2 + difficulty, 5);
  let turnsPlaced = 0;
  let splitterPos: { x: number; y: number } | null = null;
  let splitterInDir: Dir | null = null;
  const splitterTurnIndex = difficulty >= 3 ? 1 + Math.floor(rng() * (turnBudget - 1)) : -1;

  const maxSteps = width * height;
  for (let i = 0; i < maxSteps && turnsPlaced < turnBudget; i++) {
    const forward = step(pos, dir);
    const canForward = inBounds(forward.x, forward.y, width, height) && !visited.has(coordKey(forward.x, forward.y));
    const wantTurn = !canForward || rng() < 0.4;

    if (wantTurn) {
      const options = ALL_DIRS.filter((d) => {
        if (d === dir || d === oppositeDir(dir)) return false;
        const p = step(pos, d);
        return inBounds(p.x, p.y, width, height) && !visited.has(coordKey(p.x, p.y));
      });

      if (options.length === 0 && !canForward) break;

      if (options.length > 0) {
        const newDir = options[Math.floor(rng() * options.length)];

        if (turnsPlaced === splitterTurnIndex) {
          splitterPos = { ...pos };
          splitterInDir = dir;
          cells[pos.y][pos.x] = { type: 'splitter' };
        } else {
          const key = coordKey(pos.x, pos.y);
          solution[key] = orientationForTurn(dir, newDir);
          slotKeys.push(key);
        }

        dir = newDir;
        turnsPlaced++;
        pos = step(pos, dir);
        visited.add(coordKey(pos.x, pos.y));
        continue;
      }
    }

    if (!canForward) break;
    pos = forward;
    visited.add(coordKey(pos.x, pos.y));
  }

  let receiverPos = pos;
  for (let i = 0; i < width + height; i++) {
    const next = step(receiverPos, dir);
    if (!inBounds(next.x, next.y, width, height) || visited.has(coordKey(next.x, next.y))) break;
    receiverPos = next;
    visited.add(coordKey(receiverPos.x, receiverPos.y));
  }
  cells[receiverPos.y][receiverPos.x] = { type: 'receiver' };

  if (splitterPos && splitterInDir) {
    const [d1, d2] = perpendicular(splitterInDir);
    let bDir = d1 === dir ? d2 : d1;
    let branchPos = splitterPos;
    let turned = false;
    const wantBranchTurn = rng() < 0.5;

    for (let i = 0; i < width + height; i++) {
      const next = step(branchPos, bDir);
      if (!inBounds(next.x, next.y, width, height) || visited.has(coordKey(next.x, next.y))) break;
      branchPos = next;
      visited.add(coordKey(branchPos.x, branchPos.y));

      if (!turned && wantBranchTurn && i >= 1) {
        const options = ALL_DIRS.filter((d) => {
          if (d === bDir || d === oppositeDir(bDir)) return false;
          const p = step(branchPos, d);
          return inBounds(p.x, p.y, width, height) && !visited.has(coordKey(p.x, p.y));
        });
        if (options.length > 0 && rng() < 0.6) {
          const newDir = options[Math.floor(rng() * options.length)];
          const key = coordKey(branchPos.x, branchPos.y);
          solution[key] = orientationForTurn(bDir, newDir);
          slotKeys.push(key);
          bDir = newDir;
          turned = true;
        }
      }
    }
    cells[branchPos.y][branchPos.x] = { type: 'receiver' };
  }

  const mirrorBudget = difficulty <= 2 ? slotKeys.length + 1 : slotKeys.length;

  return { width, height, cells, mirrorBudget, solution };
}

export function isMirrorSolved(config: MirrorPuzzleConfig): boolean {
  const { litReceiverKeys } = simulateBeams(config.cells, config.width, config.height);
  let receiverCount = 0;
  for (let y = 0; y < config.height; y++) {
    for (let x = 0; x < config.width; x++) {
      if (config.cells[y][x].type === 'receiver') {
        receiverCount++;
        if (!litReceiverKeys.has(coordKey(x, y))) return false;
      }
    }
  }
  return receiverCount > 0;
}
