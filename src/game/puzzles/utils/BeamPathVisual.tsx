import { useMemo } from 'react';

/**
 * Renders a traced beam path as a chain of thin glowing boxes rather than a
 * `<Line>` — WebGL's `lineWidth` is capped at 1px on most Android/ANGLE
 * drivers regardless of what you ask for, so a "line" would render as a
 * hairline. Real emissive geometry looks crisp at any width and catches
 * bloom properly. Segments are always grid-axis-aligned (beams only ever
 * travel N/E/S/W), so each one is just a rotated box — no tube geometry
 * needed.
 */
interface BeamPathVisualProps {
  points: [number, number][];
  color: string;
  y?: number;
}

export function BeamPathVisual({ points, color, y = 0.04 }: BeamPathVisualProps) {
  const segments = useMemo(() => {
    const segs: { mid: [number, number]; length: number; horizontal: boolean }[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, z1] = points[i];
      const [x2, z2] = points[i + 1];
      const horizontal = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
      const length = horizontal ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
      if (length < 0.001) continue;
      segs.push({ mid: [(x1 + x2) / 2, (z1 + z2) / 2], length, horizontal });
    }
    return segs;
  }, [points]);

  if (segments.length === 0) return null;

  return (
    <group>
      {segments.map((seg, i) => (
        <mesh key={i} position={[seg.mid[0], y, seg.mid[1]]} rotation={[0, seg.horizontal ? 0 : Math.PI / 2, 0]}>
          <boxGeometry args={[seg.length + 0.06, 0.05, 0.07]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.85} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}
