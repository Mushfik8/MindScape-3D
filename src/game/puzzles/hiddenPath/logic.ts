import * as THREE from 'three';
import type { Difficulty } from '@/types';
import { createSeededRandom, randInt } from '@/utils/random';
import { angleDiffDeg } from '@/utils/mathUtils';

/**
 * Hidden Perspective Path — orbit the camera (one-finger drag) to find the
 * single angle from which a scatter of floating platforms lines up into a
 * walkable bridge, Monument-Valley style.
 *
 * The trick is real forced-perspective, not a fake "highlight when close"
 * hack: every platform is placed exactly along the 3D ray from the target
 * camera position through the scene's center. Collinear points always
 * project to collinear points from *any* angle (that's basic projective
 * geometry) — but the *apparent spacing* between them is angle-dependent,
 * exactly like a picket fence: side-on, you see gaps and sky between every
 * picket; look straight down the fence line and they visually merge into a
 * solid wall. Here, "solid wall" = "the path is revealed".
 */

export interface HiddenPathPlatform {
  id: string;
  position: [number, number, number];
}

export interface HiddenPathConfig {
  platforms: HiddenPathPlatform[];
  targetAzimuthDeg: number;
  targetPolarDeg: number;
  toleranceDeg: number;
  orbitRadius: number;
}

function cameraPositionFor(azimuthDeg: number, polarDeg: number, radius: number): THREE.Vector3 {
  const spherical = new THREE.Spherical(radius, THREE.MathUtils.degToRad(polarDeg), THREE.MathUtils.degToRad(azimuthDeg));
  return new THREE.Vector3().setFromSpherical(spherical);
}

export function generateHiddenPathConfig(difficulty: Difficulty, seed: number): HiddenPathConfig {
  const rng = createSeededRandom(seed);
  const orbitRadius = 9;
  const platformCount = 3 + Math.min(difficulty, 4); // 4..7
  const spacing = 1.5;

  const targetAzimuthDeg = randInt(rng, -150, 150);
  const targetPolarDeg = randInt(rng, 55, 115);
  const toleranceDeg = Math.max(5, 14 - difficulty * 2);

  const camPos = cameraPositionFor(targetAzimuthDeg, targetPolarDeg, orbitRadius);
  const viewDir = camPos.clone().negate().normalize(); // ray from camera toward center (0,0,0)

  const platforms: HiddenPathPlatform[] = [];
  for (let i = 0; i < platformCount; i++) {
    const t = (i - (platformCount - 1) / 2) * spacing;
    const pos = viewDir.clone().multiplyScalar(t);
    platforms.push({ id: `p${i}`, position: [pos.x, pos.y, pos.z] });
  }

  return { platforms, targetAzimuthDeg, targetPolarDeg, toleranceDeg, orbitRadius };
}

/** 0 = facing exactly opposite the target angle, 1 = perfectly aligned. */
export function alignmentAmount(config: HiddenPathConfig, currentAzimuthDeg: number, currentPolarDeg: number): number {
  const azDiff = Math.abs(angleDiffDeg(currentAzimuthDeg, config.targetAzimuthDeg));
  const polDiff = Math.abs(angleDiffDeg(currentPolarDeg, config.targetPolarDeg));
  const totalDiff = Math.max(azDiff, polDiff);
  const window = config.toleranceDeg * 4; // start giving feedback well before the true tolerance
  return Math.max(0, 1 - totalDiff / window);
}

export function isAligned(config: HiddenPathConfig, currentAzimuthDeg: number, currentPolarDeg: number): boolean {
  const azDiff = Math.abs(angleDiffDeg(currentAzimuthDeg, config.targetAzimuthDeg));
  const polDiff = Math.abs(angleDiffDeg(currentPolarDeg, config.targetPolarDeg));
  return azDiff <= config.toleranceDeg && polDiff <= config.toleranceDeg;
}
