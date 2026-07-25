import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

/**
 * Every puzzle except Hidden Path uses a fixed, slightly-elevated 3/4 camera
 * — no player camera control needed, which keeps the world calm and
 * legible (a deliberate contrast to Hidden Path, where camera control *is*
 * the puzzle). Centralizing both modes here means `PuzzleScreen` never has
 * to know which puzzle it's showing to set up the right camera.
 */

interface CameraRigProps {
  mode: 'fixed' | 'orbit';
  orbitTarget?: [number, number, number];
  orbitRadius?: number;
  /** Live azimuth/polar in degrees, fired every frame while orbiting. */
  onOrbitChange?: (azimuthDeg: number, polarDeg: number) => void;
}

export function CameraRig({ mode, orbitTarget = [0, 0, 0], orbitRadius = 9, onOrbitChange }: CameraRigProps) {
  const { camera } = useThree();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    if (mode === 'fixed') {
      camera.position.set(0, 4.4, 6.6);
      camera.lookAt(0, 0.2, 0);
    }
  }, [mode, camera]);

  useFrame(() => {
    if (mode === 'orbit' && controlsRef.current && onOrbitChange) {
      const az = THREE.MathUtils.radToDeg(controlsRef.current.getAzimuthalAngle());
      const pol = THREE.MathUtils.radToDeg(controlsRef.current.getPolarAngle());
      onOrbitChange(az, pol);
    }
  });

  if (mode !== 'orbit') return null;

  return (
    <OrbitControls
      ref={controlsRef}
      target={orbitTarget}
      enablePan={false}
      enableZoom={false}
      enableDamping
      dampingFactor={0.12}
      rotateSpeed={0.6}
      minDistance={orbitRadius}
      maxDistance={orbitRadius}
      minPolarAngle={THREE.MathUtils.degToRad(25)}
      maxPolarAngle={THREE.MathUtils.degToRad(150)}
      makeDefault
    />
  );
}
