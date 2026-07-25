import { useCallback, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { CameraRig } from '@/components/canvas/CameraRig';
import { FloatingBob, ParticleBurst } from '@/components/canvas/Primitives3D';
import { contentColors } from '@/theme/theme';
import type { PuzzleComponentProps } from '../types';
import { HiddenPathConfig, alignmentAmount, isAligned } from './logic';

/**
 * The only puzzle type that owns its own camera: `PuzzleScreen` skips its
 * usual fixed `CameraRig` for this puzzle type specifically and lets this
 * component mount its own in 'orbit' mode instead — camera control *is*
 * the mechanic here, so it doesn't belong at the screen level like the
 * other nine puzzles' static view.
 */
export default function HiddenPathPuzzle({ config, onMoves, onSolved }: PuzzleComponentProps<HiddenPathConfig>) {
  const [azimuth, setAzimuth] = useState(0);
  const [polar, setPolar] = useState(80);
  const solvedRef = useRef(false);
  const [burstTrigger, setBurstTrigger] = useState(0);

  const handleOrbitChange = useCallback((az: number, pol: number) => {
    setAzimuth(az);
    setPolar(pol);
  }, []);

  const aligned = isAligned(config, azimuth, polar);
  const glow = alignmentAmount(config, azimuth, polar);

  const handleCross = useCallback(() => {
    if (solvedRef.current || !aligned) return;
    solvedRef.current = true;
    onMoves(1);
    setBurstTrigger((t) => t + 1);
    window.setTimeout(() => onSolved(), 500);
  }, [aligned, onMoves, onSolved]);

  return (
    <group>
      <CameraRig mode="orbit" orbitTarget={[0, 0, 0]} orbitRadius={config.orbitRadius} onOrbitChange={handleOrbitChange} />

      {config.platforms.map((p, i) => (
        <FloatingBob key={p.id} position={p.position} speed={0.35 + i * 0.04} amplitude={0.05}>
          <mesh>
            <cylinderGeometry args={[0.42, 0.46, 0.18, 20]} />
            <meshStandardMaterial
              color={aligned ? contentColors.mint : '#D8D3EE'}
              emissive={aligned ? contentColors.mint : contentColors.periwinkle}
              emissiveIntensity={aligned ? 0.4 : glow * 0.35}
              roughness={0.7}
            />
          </mesh>
        </FloatingBob>
      ))}

      {aligned && (
        <Html center position={[0, -1.3, 0]}>
          <button
            onClick={handleCross}
            style={{
              background: contentColors.mint,
              border: 'none',
              borderRadius: 999,
              padding: '10px 22px',
              fontFamily: 'Nunito, sans-serif',
              fontWeight: 800,
              fontSize: 15,
              color: '#16342C',
              boxShadow: '0 6px 18px rgba(42,42,69,0.25)'
            }}
          >
            Cross the path →
          </button>
        </Html>
      )}

      <ParticleBurst trigger={burstTrigger} position={[0, 0, 0]} color={contentColors.mint} />
    </group>
  );
}
