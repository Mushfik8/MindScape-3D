import { useCallback, useEffect, useRef, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import type { ColorId } from '@/types';
import { contentColors } from '@/theme/theme';
import { ParticleBurst, SoftShadow } from '@/components/canvas/Primitives3D';
import { gridToWorld } from '../utils/grid';
import type { PuzzleComponentProps } from '../types';
import { ColorMatchConfig, applyFloodMove, isColorMatchSolved, suggestNextColor } from './logic';

const CELL_SIZE = 0.62;

export default function ColorMatchPuzzle({ config, onMoves, onSolved, hintToken }: PuzzleComponentProps<ColorMatchConfig>) {
  const [grid, setGrid] = useState(() => config.grid.map((row) => [...row]));
  const solvedRef = useRef(false);
  const movesRef = useRef(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [hintColor, setHintColor] = useState<ColorId | null>(null);

  const handleTapColor = useCallback(
    (color: ColorId) => {
      if (solvedRef.current) return;
      if (color === grid[0][0]) return;
      const next = applyFloodMove(grid, config.size, color);
      setGrid(next);
      movesRef.current += 1;
      onMoves(movesRef.current);
      if (isColorMatchSolved(next, config.size)) {
        solvedRef.current = true;
        setBurstTrigger((t) => t + 1);
        window.setTimeout(() => onSolved(), 300);
      }
    },
    [grid, config.size, onMoves, onSolved]
  );

  useEffect(() => {
    if (hintToken === 0) return;
    const suggestion = suggestNextColor(grid, config.size, config.palette);
    setHintColor(suggestion);
    const id = window.setTimeout(() => setHintColor(null), 1600);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintToken]);

  const paletteZ = (config.size * CELL_SIZE) / 2 + 0.85;
  const paletteSpacing = 0.6;
  const paletteStartX = -((config.palette.length - 1) * paletteSpacing) / 2;

  return (
    <group position={[0, -0.2, 0]}>
      <SoftShadow position={[0, -0.34, 0]} radius={config.size * CELL_SIZE * 0.62} opacity={0.16} />
      <RoundedBox
        args={[config.size * CELL_SIZE + 0.22, 0.14, config.size * CELL_SIZE + 0.22]}
        radius={0.08}
        smoothness={3}
        position={[0, -0.22, 0]}
      >
        <meshStandardMaterial color="#EFEAFA" roughness={0.85} />
      </RoundedBox>

      {grid.map((row, y) =>
        row.map((color, x) => {
          const [wx, wz] = gridToWorld(x, y, config.size, config.size, CELL_SIZE);
          return (
            <mesh key={`${x},${y}`} position={[wx, -0.1, wz]}>
              <boxGeometry args={[CELL_SIZE * 0.9, 0.18, CELL_SIZE * 0.9]} />
              <meshStandardMaterial color={contentColors[color]} roughness={0.55} />
            </mesh>
          );
        })
      )}

      {config.palette.map((color, i) => (
        <mesh
          key={color}
          position={[paletteStartX + i * paletteSpacing, 0, paletteZ]}
          onClick={(e) => {
            e.stopPropagation();
            handleTapColor(color);
          }}
        >
          <sphereGeometry args={[0.24, 18, 18]} />
          <meshStandardMaterial
            color={contentColors[color]}
            emissive={hintColor === color ? contentColors[color] : '#000000'}
            emissiveIntensity={hintColor === color ? 0.7 : 0}
            roughness={0.35}
          />
        </mesh>
      ))}

      <ParticleBurst trigger={burstTrigger} position={[0, 0.3, 0]} color={contentColors[grid[0][0]]} />
    </group>
  );
}
