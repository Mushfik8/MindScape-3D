import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { useSwipeGesture } from '@/hooks/useGestures';
import { contentColors } from '@/theme/theme';
import { ParticleBurst, SoftShadow } from '@/components/canvas/Primitives3D';
import { Dir, GridCoord, gridToWorld } from '../utils/grid';
import type { PuzzleComponentProps } from '../types';
import { GravityConfig, isGravitySolved, slideBall, solveGravityFrom } from './logic';

const CELL_SIZE = 0.8;

const DIR_ARROW_ROTATION: Record<Dir, [number, number, number]> = {
  E: [0, 0, -Math.PI / 2],
  W: [0, 0, Math.PI / 2],
  S: [Math.PI / 2, 0, 0],
  N: [-Math.PI / 2, 0, 0]
};

export default function GravityPuzzle({ config, onMoves, onSolved, hintToken }: PuzzleComponentProps<GravityConfig>) {
  const ballRef = useRef<THREE.Mesh>(null);
  const logicalPos = useRef<GridCoord>(config.start);
  const targetWorld = useRef(new THREE.Vector3());
  const solvedRef = useRef(false);
  const movesRef = useRef(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [hintDir, setHintDir] = useState<Dir | null>(null);

  const toWorld = useCallback(
    (pos: GridCoord): [number, number, number] => {
      const [x, z] = gridToWorld(pos.x, pos.y, config.width, config.height, CELL_SIZE);
      return [x, 0.22, z];
    },
    [config.width, config.height]
  );

  useEffect(() => {
    const start = toWorld(config.start);
    targetWorld.current.set(...start);
    if (ballRef.current) ballRef.current.position.set(...start);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSwipe = useCallback(
    (dir: Dir) => {
      if (solvedRef.current) return;
      const next = slideBall(logicalPos.current, dir, config.walls, config.width, config.height);
      if (next.x === logicalPos.current.x && next.y === logicalPos.current.y) return;
      logicalPos.current = next;
      targetWorld.current.set(...toWorld(next));
      movesRef.current += 1;
      onMoves(movesRef.current);
      if (isGravitySolved(config, next)) {
        solvedRef.current = true;
        setBurstTrigger((t) => t + 1);
        window.setTimeout(() => onSolved(), 320);
      }
    },
    [config, onMoves, onSolved, toWorld]
  );

  const bind = useSwipeGesture(handleSwipe);

  useFrame((_, delta) => {
    if (ballRef.current) {
      ballRef.current.position.lerp(targetWorld.current, Math.min(1, delta * 10));
    }
  });

  useEffect(() => {
    if (hintToken === 0) return;
    const result = solveGravityFrom(config, logicalPos.current);
    if (result.solvable && result.path.length > 0) {
      setHintDir(result.path[0]);
      const id = window.setTimeout(() => setHintDir(null), 1400);
      return () => window.clearTimeout(id);
    }
  }, [hintToken, config]);

  const [goalX, goalZ] = gridToWorld(config.goal.x, config.goal.y, config.width, config.height, CELL_SIZE);

  return (
    <group position={[0, -0.2, 0]}>
      <mesh {...bind()} position={[0, 0, 1.4]} visible={false}>
        <planeGeometry args={[24, 24]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      <SoftShadow position={[0, -0.44, 0]} radius={Math.max(config.width, config.height) * CELL_SIZE * 0.62} opacity={0.16} />
      <RoundedBox
        args={[config.width * CELL_SIZE + 0.3, 0.22, config.height * CELL_SIZE + 0.3]}
        radius={0.1}
        smoothness={3}
        position={[0, -0.32, 0]}
      >
        <meshStandardMaterial color="#EFEAFA" roughness={0.85} />
      </RoundedBox>

      {config.walls.map((row, y) =>
        row.map((isWall, x) => {
          if (!isWall) return null;
          const [wx, wz] = gridToWorld(x, y, config.width, config.height, CELL_SIZE);
          return (
            <mesh key={`${x},${y}`} position={[wx, -0.06, wz]}>
              <boxGeometry args={[CELL_SIZE * 0.86, 0.32, CELL_SIZE * 0.86]} />
              <meshStandardMaterial color="#B7B3D6" roughness={0.6} />
            </mesh>
          );
        })
      )}

      <mesh position={[goalX, -0.09, goalZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.32, 24]} />
        <meshStandardMaterial color={contentColors.mint} emissive={contentColors.mint} emissiveIntensity={0.6} />
      </mesh>

      <mesh ref={ballRef}>
        <sphereGeometry args={[0.24, 20, 20]} />
        <meshStandardMaterial color={contentColors.coral} roughness={0.3} metalness={0.15} />
      </mesh>

      {hintDir && (
        <mesh position={toWorld(logicalPos.current).map((v, i) => (i === 1 ? 0.35 : v)) as [number, number, number]} rotation={DIR_ARROW_ROTATION[hintDir]}>
          <coneGeometry args={[0.14, 0.32, 12]} />
          <meshStandardMaterial color={contentColors.sun} emissive={contentColors.sun} emissiveIntensity={0.6} />
        </mesh>
      )}

      <ParticleBurst trigger={burstTrigger} position={[goalX, 0.3, goalZ]} color={contentColors.mint} />
    </group>
  );
}
