import { useCallback, useEffect, useRef, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useSwipeGesture } from '@/hooks/useGestures';
import { contentColors } from '@/theme/theme';
import { ParticleBurst, SoftShadow } from '@/components/canvas/Primitives3D';
import { Dir, gridToWorld } from '../utils/grid';
import type { PuzzleComponentProps } from '../types';
import { SlidingBlockConfig, SlidingBlockPiece, isSlidingBlockSolved, slideBlockFull, solveSlidingBlockFrom } from './logic';

const CELL_SIZE = 0.82;

export default function SlidingBlockPuzzle({ config, onMoves, onSolved, hintToken }: PuzzleComponentProps<SlidingBlockConfig>) {
  const [blocks, setBlocks] = useState<SlidingBlockPiece[]>(() => config.blocks.map((b) => ({ ...b })));
  const solvedRef = useRef(false);
  const movesRef = useRef(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [hintBlockId, setHintBlockId] = useState<string | null>(null);

  const handleBlockSwipe = useCallback(
    (dir: Dir, blockId: string) => {
      if (solvedRef.current) return;
      const next = slideBlockFull(blocks, blockId, dir, config.width, config.height);
      if (!next) return;
      setBlocks(next);
      movesRef.current += 1;
      onMoves(movesRef.current);
      if (isSlidingBlockSolved(config, next)) {
        solvedRef.current = true;
        setBurstTrigger((t) => t + 1);
        window.setTimeout(() => onSolved(), 300);
      }
    },
    [blocks, config, onMoves, onSolved]
  );

  const bind = useSwipeGesture<[string]>(handleBlockSwipe);

  useEffect(() => {
    if (hintToken === 0) return;
    const result = solveSlidingBlockFrom(config, blocks);
    if (result.solvable && result.path.length > 0) {
      setHintBlockId(result.path[0].blockId);
      const id = window.setTimeout(() => setHintBlockId(null), 1600);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintToken]);

  const exitMarker = gridToWorld(
    config.exitDir === 'W' ? -0.5 : config.exitDir === 'E' ? config.width - 0.5 : blocks.find((b) => b.isTarget)?.x ?? 0,
    config.exitDir === 'N' ? -0.5 : config.exitDir === 'S' ? config.height - 0.5 : blocks.find((b) => b.isTarget)?.y ?? 0,
    config.width,
    config.height,
    CELL_SIZE
  );

  return (
    <group position={[0, -0.2, 0]}>
      <SoftShadow position={[0, -0.44, 0]} radius={Math.max(config.width, config.height) * CELL_SIZE * 0.62} opacity={0.16} />
      <RoundedBox
        args={[config.width * CELL_SIZE + 0.3, 0.22, config.height * CELL_SIZE + 0.3]}
        radius={0.1}
        smoothness={3}
        position={[0, -0.32, 0]}
      >
        <meshStandardMaterial color="#F3EEFC" roughness={0.85} />
      </RoundedBox>

      <mesh position={[exitMarker[0], -0.19, exitMarker[1]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.22, 0.34, 24]} />
        <meshStandardMaterial color={contentColors.mint} emissive={contentColors.mint} emissiveIntensity={0.5} />
      </mesh>

      {blocks.map((block) => {
        const width = block.orientation === 'h' ? block.length : 1;
        const depth = block.orientation === 'v' ? block.length : 1;
        const centerX = block.orientation === 'h' ? block.x + (block.length - 1) / 2 : block.x;
        const centerY = block.orientation === 'v' ? block.y + (block.length - 1) / 2 : block.y;
        const [wx, wz] = gridToWorld(centerX, centerY, config.width, config.height, CELL_SIZE);
        const isHinted = hintBlockId === block.id;

        return (
          <group key={block.id} {...bind(block.id)} position={[wx, -0.1, wz]}>
            <RoundedBox args={[width * CELL_SIZE - 0.08, 0.34, depth * CELL_SIZE - 0.08]} radius={0.08} smoothness={2}>
              <meshStandardMaterial
                color={block.isTarget ? contentColors.coral : isHinted ? contentColors.sun : contentColors.periwinkle}
                emissive={isHinted ? contentColors.sun : '#000000'}
                emissiveIntensity={isHinted ? 0.4 : 0}
                roughness={0.5}
              />
            </RoundedBox>
          </group>
        );
      })}

      <ParticleBurst trigger={burstTrigger} position={[exitMarker[0], 0.3, exitMarker[1]]} color={contentColors.mint} />
    </group>
  );
}
