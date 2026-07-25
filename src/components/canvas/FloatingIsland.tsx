import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { sceneColors } from '@/theme/theme';
import { FloatingBob } from './Primitives3D';

/**
 * The game's signature visual element (see docs/ARCHITECTURE.md design
 * notes): every puzzle sits on one of these, and the level-select map is
 * built from a field of them. Deliberately low poly / texture-free —
 * rounded cylinder + cone + a few crystal shards — so dozens can be on
 * screen at once (the world map) without denting frame rate.
 */
interface FloatingIslandProps {
  radius?: number;
  position?: [number, number, number];
  accentColor?: string;
  shardCount?: number;
}

export function FloatingIsland({
  radius = 2.4,
  position = [0, -1.2, 0],
  accentColor = sceneColors.islandUnderglow,
  shardCount = 3
}: FloatingIslandProps) {
  const shardsRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (shardsRef.current) shardsRef.current.rotation.y += delta * 0.08;
  });

  const shardPositions = useMemo(() => {
    const list: [number, number, number][] = [];
    for (let i = 0; i < shardCount; i++) {
      const angle = (i / shardCount) * Math.PI * 2;
      list.push([Math.cos(angle) * (radius + 0.55), -0.35 + Math.sin(i * 2) * 0.25, Math.sin(angle) * (radius + 0.55)]);
    }
    return list;
  }, [radius, shardCount]);

  return (
    <FloatingBob speed={0.45} amplitude={0.09} position={position}>
      <group>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[radius, radius * 1.05, 0.36, 32]} />
          <meshStandardMaterial color={sceneColors.islandTop} roughness={0.85} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[radius * 1.06, radius * 1.06, 0.08, 32]} />
          <meshStandardMaterial color={sceneColors.islandSide} roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.95, 0]}>
          <coneGeometry args={[radius * 0.82, 1.65, 28]} />
          <meshStandardMaterial color={sceneColors.islandSide} roughness={0.9} />
        </mesh>
        <pointLight position={[0, -1.5, 0]} color={accentColor} intensity={1.1} distance={3.2} />

        <group ref={shardsRef}>
          {shardPositions.map((p, i) => (
            <FloatingBob key={i} speed={0.7 + i * 0.2} amplitude={0.12} position={p}>
              <mesh rotation={[i, i * 1.3, 0]}>
                <icosahedronGeometry args={[0.15, 0]} />
                <meshStandardMaterial color={accentColor} roughness={0.4} metalness={0.1} />
              </mesh>
            </FloatingBob>
          ))}
        </group>
      </group>
    </FloatingBob>
  );
}
