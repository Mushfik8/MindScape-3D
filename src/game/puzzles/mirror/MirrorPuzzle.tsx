import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html, RoundedBox } from '@react-three/drei';
import { contentColors } from '@/theme/theme';
import { ParticleBurst, SoftShadow } from '@/components/canvas/Primitives3D';
import { gridToWorld } from '../utils/grid';
import { BeamCell, simulateBeams } from '../utils/beamSimulation';
import { BeamPathVisual } from '../utils/BeamPathVisual';
import type { PuzzleComponentProps } from '../types';
import { MirrorPuzzleConfig, isMirrorSolved } from './logic';

const CELL_SIZE = 0.85;

function cloneCells(cells: BeamCell[][]): BeamCell[][] {
  return cells.map((row) => row.map((cell) => ({ ...cell })));
}

export default function MirrorPuzzle({ config, onMoves, onSolved, hintToken }: PuzzleComponentProps<MirrorPuzzleConfig>) {
  const [cells, setCells] = useState(() => cloneCells(config.cells));
  const [mirrorsRemaining, setMirrorsRemaining] = useState(config.mirrorBudget);
  const solvedRef = useRef(false);
  const movesRef = useRef(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [hintCell, setHintCell] = useState<string | null>(null);

  const sim = useMemo(() => simulateBeams(cells, config.width, config.height), [cells, config.width, config.height]);

  const handleTapCell = useCallback(
    (x: number, y: number) => {
      if (solvedRef.current) return;
      const cell = cells[y][x];
      if (cell.type === 'empty') {
        if (mirrorsRemaining <= 0) return;
        const next = cloneCells(cells);
        next[y][x] = { type: 'mirror', orientation: 0, locked: false };
        setCells(next);
        setMirrorsRemaining((m) => m - 1);
        movesRef.current += 1;
        onMoves(movesRef.current);
      } else if (cell.type === 'mirror') {
        const next = cloneCells(cells);
        const c = next[y][x];
        c.orientation = c.orientation === 0 ? 1 : 0;
        setCells(next);
        movesRef.current += 1;
        onMoves(movesRef.current);
      }
    },
    [cells, mirrorsRemaining, onMoves]
  );

  const handleResetMirrors = useCallback(() => {
    if (solvedRef.current) return;
    setCells(cloneCells(config.cells));
    setMirrorsRemaining(config.mirrorBudget);
  }, [config]);

  useEffect(() => {
    if (solvedRef.current) return;
    if (isMirrorSolved({ ...config, cells })) {
      solvedRef.current = true;
      setBurstTrigger((t) => t + 1);
      const id = window.setTimeout(() => onSolved(), 300);
      return () => window.clearTimeout(id);
    }
  }, [cells, config, onSolved]);

  useEffect(() => {
    if (hintToken === 0) return;
    const target = Object.keys(config.solution).find((key) => {
      const [x, y] = key.split(',').map(Number);
      const cell = cells[y][x];
      if (cell.type === 'empty') return true;
      if (cell.type === 'mirror') return cell.orientation !== config.solution[key];
      return false;
    });
    if (!target) return;
    setHintCell(target);
    const id = window.setTimeout(() => setHintCell(null), 1600);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintToken]);

  return (
    <group position={[0, -0.2, 0]}>
      <SoftShadow position={[0, -0.44, 0]} radius={Math.max(config.width, config.height) * CELL_SIZE * 0.6} opacity={0.16} />
      <RoundedBox
        args={[config.width * CELL_SIZE + 0.3, 0.22, config.height * CELL_SIZE + 0.3]}
        radius={0.1}
        smoothness={3}
        position={[0, -0.32, 0]}
      >
        <meshStandardMaterial color="#F6EEF9" roughness={0.85} />
      </RoundedBox>

      {cells.map((row, y) =>
        row.map((cell, x) => {
          const [wx, wz] = gridToWorld(x, y, config.width, config.height, CELL_SIZE);
          const key = `${x},${y}`;
          const isHinted = hintCell === key;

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
          if (cell.type === 'splitter') {
            return (
              <mesh key={key} position={[wx, -0.05, wz]} rotation={[0, Math.PI / 4, 0]}>
                <octahedronGeometry args={[0.24, 0]} />
                <meshStandardMaterial color={contentColors.lavender} emissive={contentColors.lavender} emissiveIntensity={0.4} />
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
            const rotY = cell.orientation === 0 ? Math.PI / 4 : -Math.PI / 4;
            return (
              <mesh
                key={key}
                position={[wx, 0, wz]}
                rotation={[0, rotY, 0]}
                onClick={(e) => {
                  e.stopPropagation();
                  handleTapCell(x, y);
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
          // empty — a tappable slot the player can fill from their mirror tray.
          return (
            <mesh
              key={key}
              position={[wx, -0.16, wz]}
              onClick={(e) => {
                e.stopPropagation();
                handleTapCell(x, y);
              }}
            >
              <cylinderGeometry args={[CELL_SIZE * 0.36, CELL_SIZE * 0.36, 0.04, 16]} />
              <meshStandardMaterial
                color={isHinted ? contentColors.sun : '#DCD5EE'}
                emissive={isHinted ? contentColors.sun : '#000000'}
                emissiveIntensity={isHinted ? 0.5 : 0}
                transparent
                opacity={isHinted ? 0.9 : 0.5}
              />
            </mesh>
          );
        })
      )}

      {sim.beams.map((beam, i) => (
        <BeamPathVisual
          key={i}
          points={beam.cells.map((c) => gridToWorld(c.x, c.y, config.width, config.height, CELL_SIZE))}
          color={beam.hitReceiver ? contentColors.mint : contentColors.coral}
        />
      ))}

      <Html position={[0, 1.1, 0]} center>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'Nunito, sans-serif' }}>
          <div
            style={{
              background: 'rgba(255,255,255,0.92)',
              borderRadius: 999,
              padding: '6px 12px',
              fontWeight: 800,
              fontSize: 13,
              color: '#2A2A45',
              boxShadow: '0 4px 14px rgba(42,42,69,0.18)',
              whiteSpace: 'nowrap'
            }}
          >
            🪞 Mirrors left: {mirrorsRemaining}
          </div>
          <button
            onClick={handleResetMirrors}
            style={{
              background: 'rgba(255,255,255,0.92)',
              border: 'none',
              borderRadius: 999,
              padding: '6px 12px',
              fontWeight: 800,
              fontSize: 13,
              color: contentColors.coralDark,
              boxShadow: '0 4px 14px rgba(42,42,69,0.18)'
            }}
          >
            ↺ Reset
          </button>
        </div>
      </Html>

      <ParticleBurst trigger={burstTrigger} position={[0, 0.3, 0]} color={contentColors.mint} />
    </group>
  );
}
