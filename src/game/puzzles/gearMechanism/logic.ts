import type { Difficulty } from '@/types';
import { createSeededRandom, pick, randInt } from '@/utils/random';
import { angleDiffDeg, normalizeAngleDeg } from '@/utils/mathUtils';

/**
 * Gear Mechanism — drag the driver gear like a dial; every meshed gear
 * downstream turns with it (opposite direction each mesh, speed scaled by
 * the tooth-count ratio — real gear-train physics). Get the marked target
 * gear's tooth to the goal angle.
 */

export interface GearNode {
  id: string;
  x: number;
  y: number;
  teeth: number;
  radius: number;
}

export interface GearMechanismConfig {
  gears: GearNode[];
  connections: [string, string][];
  driverGearId: string;
  targetGearId: string;
  targetAngleDeg: number;
  toleranceDeg: number;
}

export function generateGearMechanismConfig(difficulty: Difficulty, seed: number): GearMechanismConfig {
  const rng = createSeededRandom(seed);
  const gearCount = Math.min(3 + Math.floor(difficulty / 1.5), 6);
  const teethOptions = [8, 10, 12, 16];
  const unit = 0.05;

  const gears: GearNode[] = [];
  const connections: [string, string][] = [];
  let prevX = 0;
  let prevRadius = 0;

  for (let i = 0; i < gearCount; i++) {
    const teeth = pick(rng, teethOptions);
    const radius = teeth * unit;
    const x = i === 0 ? 0 : prevX + prevRadius + radius;
    const y = i % 2 === 1 ? 0.22 : 0;
    gears.push({ id: `g${i}`, x, y, radius, teeth });
    if (i > 0) connections.push([`g${i - 1}`, `g${i}`]);
    prevX = x;
    prevRadius = radius;
  }

  const targetAngleDeg = randInt(rng, 0, 359);
  const toleranceDeg = Math.max(6, 16 - difficulty * 2);

  return {
    gears,
    connections,
    driverGearId: 'g0',
    targetGearId: `g${gearCount - 1}`,
    targetAngleDeg,
    toleranceDeg
  };
}

/** Propagates a driver rotation through the meshed chain. Each mesh flips
 *  rotation direction and scales speed by the driving gear's tooth ratio —
 *  intermediate tooth counts cancel out over a chain, exactly like real
 *  gear trains. */
export function computeGearRotations(config: GearMechanismConfig, driverAngleDeg: number): Record<string, number> {
  const gearById: Record<string, GearNode> = {};
  const adjacency: Record<string, string[]> = {};
  for (const g of config.gears) {
    gearById[g.id] = g;
    adjacency[g.id] = [];
  }
  for (const [a, b] of config.connections) {
    adjacency[a].push(b);
    adjacency[b].push(a);
  }

  const angles: Record<string, number> = { [config.driverGearId]: driverAngleDeg };
  const visited = new Set([config.driverGearId]);
  const queue = [config.driverGearId];
  let head = 0;
  while (head < queue.length) {
    const id = queue[head++];
    for (const neighborId of adjacency[id]) {
      if (visited.has(neighborId)) continue;
      visited.add(neighborId);
      const ratio = gearById[id].teeth / gearById[neighborId].teeth;
      angles[neighborId] = -angles[id] * ratio;
      queue.push(neighborId);
    }
  }
  return angles;
}

export function isGearSolved(config: GearMechanismConfig, driverAngleDeg: number): boolean {
  const angles = computeGearRotations(config, driverAngleDeg);
  const targetAngle = normalizeAngleDeg(angles[config.targetGearId] ?? 0);
  return Math.abs(angleDiffDeg(targetAngle, config.targetAngleDeg)) <= config.toleranceDeg;
}
