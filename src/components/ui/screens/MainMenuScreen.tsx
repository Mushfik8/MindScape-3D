import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SceneCanvas } from '@/components/canvas/SceneCanvas';
import { SceneEnvironment } from '@/components/canvas/SceneEnvironment';
import { FloatingIsland } from '@/components/canvas/FloatingIsland';
import { contentColors } from '@/theme/theme';
import { useSettingsStore } from '@/store/settingsStore';
import { usePlayerStore } from '@/store/playerStore';
import { Button, CoinDisplay, IconButton } from '../common/UIPrimitives';
import { palette, typography } from '@/theme/theme';

function MenuBackdrop() {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.035;
  });
  return (
    <group ref={groupRef} position={[0, -0.4, -1]}>
      <FloatingIsland radius={1.7} position={[-2.3, -0.5, -0.6]} />
      <FloatingIsland radius={1.05} position={[2.1, -1.5, -1.8]} accentColor={contentColors.mint} shardCount={2} />
      <FloatingIsland radius={0.85} position={[0.3, 0.6, -3.2]} accentColor={contentColors.sun} shardCount={2} />
      <FloatingIsland radius={0.65} position={[-1.5, 1.5, -3.8]} accentColor={contentColors.blush} shardCount={2} />
    </group>
  );
}

interface MainMenuScreenProps {
  onPlay: () => void;
  onDaily: () => void;
  onEndless: () => void;
  onRush: () => void;
  onAchievements: () => void;
  onSettings: () => void;
}

export function MainMenuScreen({ onPlay, onDaily, onEndless, onRush, onAchievements, onSettings }: MainMenuScreenProps) {
  const quality = useSettingsStore((s) => s.graphicsQuality);
  const coins = usePlayerStore((s) => s.coins);

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <SceneCanvas quality={quality}>
        <SceneEnvironment quality={quality} />
        <MenuBackdrop />
      </SceneCanvas>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          padding: '18px 20px',
          pointerEvents: 'none'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end', pointerEvents: 'auto' }}>
          <CoinDisplay coins={coins} />
        </div>

        <div style={{ flex: 1 }} />

        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <h1
            style={{
              fontFamily: typography.display,
              fontWeight: 700,
              fontSize: 40,
              color: palette.ink,
              textShadow: '0 4px 18px rgba(255,255,255,0.7)',
              letterSpacing: '-0.01em'
            }}
          >
            MindScape 3D
          </h1>
          <p style={{ fontFamily: typography.body, fontWeight: 600, color: palette.inkSoft, fontSize: 14, marginTop: 4 }}>
            Small puzzles. Soft worlds. Big calm.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, pointerEvents: 'auto', marginBottom: 8 }}>
          <Button variant="primary" size="lg" fullWidth onClick={onPlay}>
            Play
          </Button>
          <div style={{ display: 'flex', gap: 10 }}>
            <Button variant="accent" fullWidth onClick={onDaily}>
              📅 Daily
            </Button>
            <Button variant="success" fullWidth onClick={onEndless}>
              ♾️ Endless
            </Button>
          </div>
          <Button variant="ghost" fullWidth onClick={onRush}>
            ⚡ Rush Mode
          </Button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 14, pointerEvents: 'auto', marginTop: 4 }}>
          <IconButton icon="🏆" label="Achievements" onClick={onAchievements} />
          <IconButton icon="⚙️" label="Settings" onClick={onSettings} />
        </div>
      </div>
    </div>
  );
}
