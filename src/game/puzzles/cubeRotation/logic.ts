import * as THREE from 'three';
import type { ColorId, Difficulty } from '@/types';
import { ALL_COLOR_IDS } from '@/types';
import { createSeededRandom, pick, shuffle } from '@/utils/random';

/**
 * Cube Rotation — swipe to spin a small cube in 90° snaps until the color
 * the level asks for is the one facing the camera. Simple to learn (one
 * gesture, one goal color), with depth coming from `maxMoves` shrinking as
 * difficulty rises (fewer wasted turns allowed for 3 stars).
 */

export type CubeFace = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';
export const CUBE_FACES: CubeFace[] = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];

export const FACE_NORMALS: Record<CubeFace, THREE.Vector3> = {
  px: new THREE.Vector3(1, 0, 0),
  nx: new THREE.Vector3(-1, 0, 0),
  py: new THREE.Vector3(0, 1, 0),
  ny: new THREE.Vector3(0, -1, 0),
  pz: new THREE.Vector3(0, 0, 1),
  nz: new THREE.Vector3(0, 0, -1)
};

export interface CubeRotationConfig {
  /** One (distinct) color per face — six colors, six faces, no repeats. */
  faceColors: Record<CubeFace, ColorId>;
  /** The color that must end up facing the camera (+Z) to solve. */
  targetColor: ColorId;
  maxMoves: number;
}

export function generateCubeRotationConfig(difficulty: Difficulty, seed: number): CubeRotationConfig {
  const rng = createSeededRandom(seed);
  const colors = shuffle(rng, ALL_COLOR_IDS);
  const faceColors = {} as Record<CubeFace, ColorId>;
  CUBE_FACES.forEach((face, i) => {
    faceColors[face] = colors[i];
  });
  const targetFace = pick(rng, CUBE_FACES);
  // Harder levels start the cube further (in rotation-graph terms) from
  // solved by simply demanding a tighter move budget — the *scramble* is
  // always "any of the 24 orientations", but par tightens with difficulty.
  const maxMoves = Math.max(3, 8 - difficulty);
  return { faceColors, targetColor: faceColors[targetFace], maxMoves };
}

/** Which original face is currently pointing toward the camera (+Z world axis). */
export function getFrontFaceColor(config: CubeRotationConfig, orientation: THREE.Quaternion): ColorId {
  let bestFace: CubeFace = 'pz';
  let bestDot = -Infinity;
  const cameraAxis = new THREE.Vector3(0, 0, 1);
  for (const face of CUBE_FACES) {
    const worldNormal = FACE_NORMALS[face].clone().applyQuaternion(orientation);
    const dot = worldNormal.dot(cameraAxis);
    if (dot > bestDot) {
      bestDot = dot;
      bestFace = face;
    }
  }
  return config.faceColors[bestFace];
}

export function isCubeSolved(config: CubeRotationConfig, orientation: THREE.Quaternion): boolean {
  return getFrontFaceColor(config, orientation) === config.targetColor;
}

/** A random-but-legal starting spin so the puzzle doesn't always begin
 *  "solved" — composed of whole 90° turns so it lands on a valid cube
 *  orientation (one of the 24 in the rotation group). */
export function randomStartOrientation(seed: number): THREE.Quaternion {
  const rng = createSeededRandom(seed + 1);
  const q = new THREE.Quaternion();
  const axes = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)];
  const turns = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < turns; i++) {
    const axis = axes[Math.floor(rng() * axes.length)];
    const turn = new THREE.Quaternion().setFromAxisAngle(axis, (Math.PI / 2) * (rng() < 0.5 ? 1 : -1));
    q.premultiply(turn);
  }
  return q;
}
