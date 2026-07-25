import { useMemo } from 'react';
import { Dir } from './grid';

/**
 * Renders any flow-network piece (straight, elbow, T, source, sink) as a
 * central hub plus one cylindrical "arm" per open connection direction.
 * Because every piece shape is really just "which sides are open", one
 * generic renderer covers all of them — Pipe Connection and Circuit both
 * use this with different color themes instead of each hand-authoring six
 * separate piece meshes.
 */

const DIR_ARM_TRANSFORM: Record<Dir, { rotation: [number, number, number]; axis: [number, number, number] }> = {
  E: { rotation: [0, 0, Math.PI / 2], axis: [1, 0, 0] },
  W: { rotation: [0, 0, Math.PI / 2], axis: [-1, 0, 0] },
  S: { rotation: [Math.PI / 2, 0, 0], axis: [0, 0, 1] },
  N: { rotation: [Math.PI / 2, 0, 0], axis: [0, 0, -1] }
};

interface FlowCellVisualProps {
  connections: Dir[];
  cellSize: number;
  color: string;
  emissiveIntensity?: number;
  hubScale?: number;
}

export function FlowCellVisual({ connections, cellSize, color, emissiveIntensity = 0, hubScale = 1 }: FlowCellVisualProps) {
  const armLength = cellSize * 0.46;
  const armRadius = cellSize * 0.13;
  const hubRadius = cellSize * 0.2 * hubScale;

  const arms = useMemo(
    () =>
      connections.map((dir) => {
        const t = DIR_ARM_TRANSFORM[dir];
        return {
          dir,
          rotation: t.rotation,
          position: [t.axis[0] * (armLength / 2), 0, t.axis[2] * (armLength / 2)] as [number, number, number]
        };
      }),
    [connections, armLength]
  );

  return (
    <group>
      <mesh>
        <sphereGeometry args={[hubRadius, 14, 14]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissiveIntensity} roughness={0.4} />
      </mesh>
      {arms.map((arm) => (
        <mesh key={arm.dir} position={arm.position} rotation={arm.rotation}>
          <cylinderGeometry args={[armRadius, armRadius, armLength, 10]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissiveIntensity} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}
