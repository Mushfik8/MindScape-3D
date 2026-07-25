import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useDrag } from '@use-gesture/react';
import { Html } from '@react-three/drei';
import { contentColors } from '@/theme/theme';
import { ParticleBurst, SoftShadow } from '@/components/canvas/Primitives3D';
import { angleDiffDeg, normalizeAngleDeg } from '@/utils/mathUtils';
import type { PuzzleComponentProps } from '../types';
import { GearMechanismConfig, GearNode, computeGearRotations, isGearSolved } from './logic';

function GearMesh({ gear, angleDeg, color, glow }: { gear: GearNode; angleDeg: number; color: string; glow: number }) {
  const teethAngles = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < gear.teeth; i++) arr.push((i / gear.teeth) * Math.PI * 2);
    return arr;
  }, [gear.teeth]);

  return (
    <group position={[gear.x, 0, gear.y]} rotation={[0, THREE.MathUtils.degToRad(angleDeg), 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[gear.radius * 0.82, gear.radius * 0.82, 0.16, 24]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.4} metalness={0.15} />
      </mesh>
      {teethAngles.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * gear.radius * 0.94, 0, Math.sin(a) * gear.radius * 0.94]} rotation={[0, -a, 0]}>
          <boxGeometry args={[0.09, 0.16, gear.radius * 0.24]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.4} metalness={0.15} />
        </mesh>
      ))}
      <mesh position={[gear.radius * 0.48, 0.1, 0]}>
        <sphereGeometry args={[0.055, 10, 10]} />
        <meshStandardMaterial color="#2A2A45" />
      </mesh>
    </group>
  );
}

export default function GearMechanismPuzzle({ config, onMoves, onSolved, hintToken }: PuzzleComponentProps<GearMechanismConfig>) {
  const [driverAngle, setDriverAngle] = useState(0);
  const solvedRef = useRef(false);
  const movesRef = useRef(0);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [hintArrow, setHintArrow] = useState<'cw' | 'ccw' | null>(null);

  const angles = useMemo(() => computeGearRotations(config, driverAngle), [config, driverAngle]);

  useEffect(() => {
    if (solvedRef.current) return;
    if (isGearSolved(config, driverAngle)) {
      solvedRef.current = true;
      setBurstTrigger((t) => t + 1);
      window.setTimeout(() => onSolved(), 320);
    }
  }, [driverAngle, config, onSolved]);

  const handleDrag = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (state: any) => {
      if (solvedRef.current) return;
      if (state.first) {
        movesRef.current += 1;
        onMoves(movesRef.current);
      }
      if (state.active) {
        const [dx] = state.delta as [number, number];
        setDriverAngle((prev) => prev + dx * 0.7);
      }
    },
    [onMoves]
  );

  const bind = useDrag(handleDrag, { filterTaps: true });

  useEffect(() => {
    if (hintToken === 0) return;
    const diffAt = (da: number) => {
      const a = computeGearRotations(config, da);
      return Math.abs(angleDiffDeg(normalizeAngleDeg(a[config.targetGearId] ?? 0), config.targetAngleDeg));
    };
    const step = 6;
    setHintArrow(diffAt(driverAngle + step) < diffAt(driverAngle - step) ? 'cw' : 'ccw');
    const id = window.setTimeout(() => setHintArrow(null), 1600);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintToken]);

  const driverGear = config.gears.find((g) => g.id === config.driverGearId)!;
  const lastGear = config.gears[config.gears.length - 1];

  return (
    <group position={[0, -0.05, 0]}>
      <SoftShadow position={[0, -0.24, 0]} radius={config.gears.length * 0.5} opacity={0.15} />

      {config.gears.map((gear) => {
        const isDriver = gear.id === config.driverGearId;
        const isTarget = gear.id === config.targetGearId;
        const color = isTarget ? contentColors.sun : isDriver ? contentColors.coral : contentColors.periwinkle;
        return <GearMesh key={gear.id} gear={gear} angleDeg={angles[gear.id] ?? 0} color={color} glow={isDriver || isTarget ? 0.35 : 0.05} />;
      })}

      {/* Larger invisible grab handle over the driver gear for a comfortable touch target. */}
      <mesh {...(bind() as unknown as Record<string, unknown>)} position={[driverGear.x, 0.2, driverGear.y]}>
        <cylinderGeometry args={[driverGear.radius * 1.4, driverGear.radius * 1.4, 0.5, 16]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {hintArrow && (
        <Html position={[driverGear.x, 0.9, driverGear.y]} center>
          <div
            style={{
              background: 'rgba(255,255,255,0.92)',
              borderRadius: 999,
              padding: '6px 14px',
              boxShadow: '0 4px 14px rgba(42,42,69,0.18)',
              fontFamily: 'Nunito, sans-serif',
              fontWeight: 800,
              fontSize: 18,
              color: contentColors.sun
            }}
          >
            {hintArrow === 'cw' ? '⟳ turn this way' : '⟲ turn this way'}
          </div>
        </Html>
      )}

      <ParticleBurst trigger={burstTrigger} position={[lastGear.x, 0.4, lastGear.y]} color={contentColors.mint} />
    </group>
  );
}
