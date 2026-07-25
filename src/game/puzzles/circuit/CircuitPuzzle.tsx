import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import { contentColors } from '@/theme/theme';
import { ParticleBurst, SoftShadow } from '@/components/canvas/Primitives3D';
import { Dir, gridToWorld, rotateDirSet } from '../utils/grid';
import { FlowCell, simulateFlow } from '../utils/flowSimulation';
import { FlowCellVisual } from '../utils/FlowCellVisual';
import type { PuzzleComponentProps } from '../types';
import { CircuitConfig, isCircuitSolved } from './logic';

const CELL_SIZE = 0.82;

function cloneCells(cells: FlowCell[][]): FlowCell[][] {
  return cells.map((row) => row.map((cell) => ({ ...cell, connections: [...cell.connections] })));
}

function sameDirSet(a: Dir[], b: Dir[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((d, i) => d === sb[i]);
}

export default function CircuitPuzzle({ config, onMoves, onSolved, hintToken }: PuzzleComponentProps<CircuitConfig>) {
  const [cells, setCells] = useState(() => cloneCells(config.cells));
  const solvedRef = useRef(false);
  const movesRef = useRef(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [hintCell, setHintCell] = useState<string | null>(null);

  const sim = useMemo(() => simulateFlow(cells, config.width, config.height), [cells, config.width, config.height]);

  const handleTapCell = useCallback(
    (x: number, y: number) => {
      if (solvedRef.current) return;
      setCells((prev) => {
        const next = cloneCells(prev);
        const cell = next[y][x];
        if (cell.type === 'pipe' && !cell.locked) {
          cell.connections = rotateDirSet(cell.connections, 1);
        } else if (cell.type === 'switch') {
          cell.switchOn = !cell.switchOn;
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
    if (isCircuitSolved({ ...config, cells })) {
      solvedRef.current = true;
      setBurstTrigger((t) => t + 1);
      const id = window.setTimeout(() => onSolved(), 300);
      return () => window.clearTimeout(id);
    }
  }, [cells, config, onSolved]);

  useEffect(() => {
    if (hintToken === 0) return;
    const offSwitch = config.switchKeys.find((key) => {
      const [x, y] = key.split(',').map(Number);
      return !cells[y][x].switchOn;
    });
    const wrongWire = Object.keys(config.solution).find((key) => {
      const [x, y] = key.split(',').map(Number);
      return !sameDirSet(cells[y][x].connections, config.solution[key]);
    });
    const target = offSwitch ?? wrongWire;
    if (!target) return;
    setHintCell(target);
    const id = window.setTimeout(() => setHintCell(null), 1600);
    return () => window.clearTimeout(id);
  }, [hintToken, cells, config.solution, config.switchKeys]);

  return (
    <group position={[0, -0.2, 0]}>
      <SoftShadow position={[0, -0.44, 0]} radius={Math.max(config.width, config.height) * CELL_SIZE * 0.6} opacity={0.16} />
      <RoundedBox
        args={[config.width * CELL_SIZE + 0.3, 0.22, config.height * CELL_SIZE + 0.3]}
        radius={0.1}
        smoothness={3}
        position={[0, -0.32, 0]}
      >
        <meshStandardMaterial color="#2A2A45" roughness={0.75} />
      </RoundedBox>

      {cells.map((row, y) =>
        row.map((cell, x) => {
          if (cell.type === 'empty') return null;
          const [wx, wz] = gridToWorld(x, y, config.width, config.height, CELL_SIZE);
          const key = `${x},${y}`;
          const powered = sim.poweredCells.has(key);
          const isHinted = hintCell === key;

          let color = '#5B5A78';
          if (cell.type === 'source') color = contentColors.coral;
          else if (cell.type === 'sink') color = powered ? contentColors.sun : '#5B5A78';
          else if (cell.type === 'pipe') color = isHinted ? contentColors.sun : powered ? contentColors.sun : contentColors.periwinkle;
          else if (cell.type === 'switch') color = isHinted ? contentColors.sun : powered ? contentColors.mint : '#8B89AA';

          return (
            <group
              key={key}
              position={[wx, -0.14, wz]}
              onClick={
                cell.type === 'pipe' || cell.type === 'switch'
                  ? (e) => {
                      e.stopPropagation();
                      handleTapCell(x, y);
                    }
                  : undefined
              }
            >
              <FlowCellVisual
                connections={cell.connections}
                cellSize={CELL_SIZE}
                color={color}
                emissiveIntensity={powered || cell.type === 'source' || isHinted ? 0.65 : 0.08}
              />
              {cell.type === 'switch' && (
                <mesh position={[0, CELL_SIZE * 0.2, 0]} rotation={[0, 0, cell.switchOn ? 0.5 : -0.5]}>
                  <boxGeometry args={[CELL_SIZE * 0.07, CELL_SIZE * 0.32, CELL_SIZE * 0.07]} />
                  <meshStandardMaterial color={cell.switchOn ? contentColors.mint : '#3A3960'} />
                </mesh>
              )}
            </group>
          );
        })
      )}

      <ParticleBurst trigger={burstTrigger} position={[0, 0.3, 0]} color={contentColors.sun} />
    </group>
  );
}
