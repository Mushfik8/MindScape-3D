import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import { contentColors } from '@/theme/theme';
import { ParticleBurst, SoftShadow } from '@/components/canvas/Primitives3D';
import { gridToWorld } from '../utils/grid';
import { BeamCell, simulateBeams } from '../utils/beamSimulation';
import { BeamPathVisual } from '../utils/BeamPathVisual';
import type { PuzzleComponentProps } from '../types';
import { LaserReflectionConfig, isLaserSolved } from './logic';

const CELL_SIZE = 0.85;

function cloneCells(cells: BeamCell[][]): BeamCell[][] {
  return cells.map((row) => row.map((cell) => ({ ...cell })));
}

export default function LaserReflectionPuzzle({ config, onMoves, onSolved, hintToken }: PuzzleComponentProps<LaserReflectionConfig>) {
  const [cells, setCells] = useState(() => cloneCells(config.cells));
  const solvedRef = useRef(false);
  const movesRef = useRef(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [hintCell, setHintCell] = useState<string | null>(null);

  const sim = useMemo(() => simulateBeams(cells, config.width, config.height), [cells, config.width, config.height]);

  const handleTapMirror = useCallback(
    (x: number, y: number) => {
      if (solvedRef.current) return;
      setCells((prev) => {
        const next = cloneCells(prev);
        const cell = next[y][x];
        if (cell.type === 'mirror' && cell.orientation !== undefined) {
          cell.orientation = cell.orientation === 0 ? 1 : 0;
        }
        return next;
      });
      movesRef.current += 1;
      onMoves(movesRef.current);
    },
    [onMoves]
  );

  useEffect(() => {
    if (solvedRef.current) return;
    if (isLaserSolved({ ...config, cells })) {
      solvedRef.current = true;
      setBurstTrigger((t) => t + 1);
      const id = window.setTimeout(() => onSolved(), 300);
      return () => window.clearTimeout(id);
    }
  }, [cells, config, onSolved]);

  useEffect(() => {
    if (hintToken === 0) return;
    const wrongKey = Object.keys(config.solution).find((key) => {
      const [x, y] = key.split(',').map(Number);
      return cells[y][x].orientation !== config.solution[key];
    });
    if (!wrongKey) return;
    setHintCell(wrongKey);
    const id = window.setTimeout(() => setHintCell(null), 1600);
    return () => window.clearTimeout(id);
  }, [hintToken, cells, config.solution]);

  return (
    <group position={[0, -0.2, 0]}>
      <SoftShadow position={[0, -0.44, 0]} radius={Math.max(config.width, config.height) * CELL_SIZE * 0.6} opacity={0.16} />
      <RoundedBox
        args={[config.width * CELL_SIZE + 0.3, 0.22, config.height * CELL_SIZE + 0.3]}
        radius={0.1}
        smoothness={3}
        position={[0, -0.32, 0]}
      >
        <meshStandardMaterial color="#EFEAFA" roughness={0.85} />
      </RoundedBox>

      {cells.map((row, y) =>
        row.map((cell, x) => {
          const [wx, wz] = gridToWorld(x, y, config.width, config.height, CELL_SIZE);
          const key = `${x},${y}`;

          if (cell.type === 'wall') {
            return (
              <mesh key={key} position={[wx, -0.05, wz]}>
                <boxGeometry args={[CELL_SIZE * 0.78, 0.3, CELL_SIZE * 0.78]} />
                <meshStandardMaterial color="#B7B3D6" roughness={0.6} />
              </mesh>
            );
          }
          if (cell.type === 'source') {
            return (
              <mesh key={key} position={[wx, -0.12, wz]}>
                <cylinderGeometry args={[0.2, 0.22, 0.2, 16]} />
                <meshStandardMaterial color={contentColors.coral} emissive={contentColors.coral} emissiveIntensity={0.55} />
              </mesh>
            );
          }
          if (cell.type === 'receiver') {
            const lit = sim.litReceiverKeys.has(key);
            return (
              <mesh key={key} position={[wx, -0.08, wz]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.17, 0.27, 24]} />
                <meshStandardMaterial
                  color={lit ? contentColors.mint : '#C9C4DE'}
                  emissive={lit ? contentColors.mint : '#000000'}
                  emissiveIntensity={lit ? 0.75 : 0}
                />
              </mesh>
            );
          }
          if (cell.type === 'mirror') {
            const isHinted = hintCell === key;
            const rotY = cell.orientation === 0 ? Math.PI / 4 : -Math.PI / 4;
            return (
              <mesh
                key={key}
                position={[wx, 0, wz]}
                rotation={[0, rotY, 0]}
                onClick={(e) => {
                  e.stopPropagation();
                  handleTapMirror(x, y);
                }}
              >
                <boxGeometry args={[CELL_SIZE * 0.76, 0.26, 0.06]} />
                <meshStandardMaterial
                  color={isHinted ? contentColors.sun : '#8DA0E8'}
                  emissive={isHinted ? contentColors.sun : '#3A4C8A'}
                  emissiveIntensity={isHinted ? 0.7 : 0.15}
                  metalness={0.3}
                  roughness={0.25}
                />
              </mesh>
            );
          }
          return null;
        })
      )}

      {sim.beams.map((beam, i) => (
        <BeamPathVisual
          key={i}
          points={beam.cells.map((c) => gridToWorld(c.x, c.y, config.width, config.height, CELL_SIZE))}
          color={beam.hitReceiver ? contentColors.mint : contentColors.coral}
        />
      ))}

      <ParticleBurst trigger={burstTrigger} position={[0, 0.3, 0]} color={contentColors.mint} />
    </group>
  );
}
