import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, RoundedBox } from '@react-three/drei';
import { animated, useSpring } from '@react-spring/web';
import { useSwipeGesture } from '@/hooks/useGestures';
import { contentColors } from '@/theme/theme';
import { ParticleBurst, SoftShadow } from '@/components/canvas/Primitives3D';
import type { PuzzleComponentProps } from '../types';
import { CUBE_FACES, CubeFace, CubeRotationConfig, getFrontFaceColor, isCubeSolved, randomStartOrientation } from './logic';

const FACE_TRANSFORMS: Record<CubeFace, { position: [number, number, number]; rotation: [number, number, number] }> = {
  px: { position: [0.51, 0, 0], rotation: [0, Math.PI / 2, 0] },
  nx: { position: [-0.51, 0, 0], rotation: [0, -Math.PI / 2, 0] },
  py: { position: [0, 0.51, 0], rotation: [-Math.PI / 2, 0, 0] },
  ny: { position: [0, -0.51, 0], rotation: [Math.PI / 2, 0, 0] },
  pz: { position: [0, 0, 0.51], rotation: [0, 0, 0] },
  nz: { position: [0, 0, -0.51], rotation: [0, Math.PI, 0] }
};

export default function CubeRotationPuzzle({ config, onMoves, onSolved, hintToken }: PuzzleComponentProps<CubeRotationConfig>) {
  const groupRef = useRef<THREE.Group>(null);
  const targetQuat = useRef(randomStartOrientation(Math.floor(Math.random() * 10000)));
  const solvedRef = useRef(false);
  const movesRef = useRef(0);
  const timeoutRef = useRef<number | null>(null);
  const [burstTrigger, setBurstTrigger] = useState(0);

  useEffect(() => {
    if (groupRef.current) groupRef.current.quaternion.copy(targetQuat.current);
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const applyTurn = useCallback(
    (axis: THREE.Vector3, angle: number) => {
      if (solvedRef.current) return;
      const q = new THREE.Quaternion().setFromAxisAngle(axis, angle);
      targetQuat.current.premultiply(q);
      movesRef.current += 1;
      onMoves(movesRef.current);
      if (isCubeSolved(config, targetQuat.current)) {
        solvedRef.current = true;
        setBurstTrigger((t) => t + 1);
        timeoutRef.current = window.setTimeout(() => onSolved(), 260);
      }
    },
    [config, onMoves, onSolved]
  );

  const bind = useSwipeGesture((dir) => {
    if (dir === 'E') applyTurn(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
    else if (dir === 'W') applyTurn(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    else if (dir === 'N') applyTurn(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    else if (dir === 'S') applyTurn(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  });

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.quaternion.slerp(targetQuat.current, Math.min(1, delta * 9));
    }
  });

  const [hintSpring, hintApi] = useSpring(() => ({ scale: 1, config: { tension: 300, friction: 10 } }));
  useEffect(() => {
    if (hintToken === 0) return;
    hintApi.start({ to: [{ scale: 1.3 }, { scale: 1 }] });
  }, [hintToken, hintApi]);

  return (
    <group>
      {/* Full-bleed invisible plane: swipe anywhere on screen, not just on the cube. */}
      <mesh {...bind()} position={[0, 0, 1.4]} visible={false}>
        <planeGeometry args={[24, 24]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      <SoftShadow position={[0, -0.86, 0]} radius={0.85} />
      <ParticleBurst trigger={burstTrigger} position={[0, 0.3, 0]} color={contentColors[config.targetColor]} />

      <group ref={groupRef}>
        <RoundedBox args={[1, 1, 1]} radius={0.14} smoothness={4}>
          <meshStandardMaterial color="#F6F3FC" roughness={0.6} />
        </RoundedBox>
        {CUBE_FACES.map((face) => {
          const t = FACE_TRANSFORMS[face];
          return (
            <mesh key={face} position={t.position} rotation={t.rotation}>
              <planeGeometry args={[0.7, 0.7]} />
              <meshStandardMaterial color={contentColors[config.faceColors[face]]} roughness={0.5} />
            </mesh>
          );
        })}
      </group>

      <Html position={[0, 1.3, 0]} center>
        <animated.div style={{ transform: hintSpring.scale.to((s) => `scale(${s})`) }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'rgba(255,255,255,0.92)',
              borderRadius: 999,
              padding: '6px 12px',
              boxShadow: '0 4px 14px rgba(42,42,69,0.18)',
              fontFamily: 'Nunito, sans-serif',
              fontSize: 13,
              fontWeight: 700,
              color: '#2A2A45',
              whiteSpace: 'nowrap'
            }}
          >
            <span style={{ width: 14, height: 14, borderRadius: '50%', background: contentColors[config.targetColor], display: 'inline-block' }} />
            Match this face
          </div>
        </animated.div>
      </Html>
    </group>
  );
}

// Re-exported for completeness/testability even though the component above
// only needs the solved-check — keeps `getFrontFaceColor` reachable from
// tests without reaching into `logic.ts` directly.
export { getFrontFaceColor };
