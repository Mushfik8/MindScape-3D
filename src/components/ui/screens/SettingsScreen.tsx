import type { CSSProperties } from 'react';
import { useState } from 'react';
import type { GraphicsQuality } from '@/types';
import { useSettingsStore } from '@/store/settingsStore';
import { usePlayerStore } from '@/store/playerStore';
import { Button, IconButton } from '../common/UIPrimitives';
import { palette, radius, shadow, typography } from '@/theme/theme';

const cardStyle: CSSProperties = {
  background: palette.surface,
  borderRadius: radius.md,
  padding: 16,
  boxShadow: shadow.soft
};

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      style={{
        width: 48,
        height: 28,
        borderRadius: 999,
        border: 'none',
        position: 'relative',
        background: value ? palette.periwinkle : palette.cloudlightDeep,
        transition: 'background 0.2s',
        flexShrink: 0
      }}
    >
      <div
        style={{
          width: 22,
          height: 22,
          borderRadius: '50%',
          background: '#fff',
          position: 'absolute',
          top: 3,
          left: value ? 23 : 3,
          transition: 'left 0.2s',
          boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
        }}
      />
    </button>
  );
}

function SettingRow({ label, value, onChange, icon }: { label: string; value: boolean; onChange: (v: boolean) => void; icon: string }) {
  return (
    <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 20 }}>{icon}</span>
        <span style={{ fontFamily: typography.body, fontWeight: 800, color: palette.ink }}>{label}</span>
      </div>
      <Toggle value={value} onChange={onChange} />
    </div>
  );
}

interface SettingsScreenProps {
  onBack: () => void;
}

export function SettingsScreen({ onBack }: SettingsScreenProps) {
  const musicEnabled = useSettingsStore((s) => s.musicEnabled);
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
  const graphicsQuality = useSettingsStore((s) => s.graphicsQuality);
  const setMusicEnabled = useSettingsStore((s) => s.setMusicEnabled);
  const setSfxEnabled = useSettingsStore((s) => s.setSfxEnabled);
  const setHapticsEnabled = useSettingsStore((s) => s.setHapticsEnabled);
  const setGraphicsQuality = useSettingsStore((s) => s.setGraphicsQuality);
  const resetProgress = usePlayerStore((s) => s.resetProgress);
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <div style={{ position: 'absolute', inset: 0, background: palette.cloudlight, display: 'flex', flexDirection: 'column', padding: '18px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <IconButton icon="←" label="Back" onClick={onBack} />
        <h2 style={{ fontFamily: typography.display, fontSize: 22, color: palette.ink }}>Settings</h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto' }}>
        <SettingRow label="Music" value={musicEnabled} onChange={setMusicEnabled} icon="🎵" />
        <SettingRow label="Sound Effects" value={sfxEnabled} onChange={setSfxEnabled} icon="🔊" />
        <SettingRow label="Vibration" value={hapticsEnabled} onChange={setHapticsEnabled} icon="📳" />

        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <span style={{ fontSize: 20 }}>🖼️</span>
            <span style={{ fontFamily: typography.body, fontWeight: 800, color: palette.ink }}>Graphics Quality</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
              <button
                key={q}
                onClick={() => setGraphicsQuality(q)}
                style={{
                  flex: 1,
                  padding: '9px 0',
                  borderRadius: radius.pill,
                  border: 'none',
                  background: graphicsQuality === q ? palette.periwinkle : palette.cloudlightDeep,
                  color: graphicsQuality === q ? '#fff' : palette.ink,
                  fontWeight: 800,
                  fontFamily: typography.body,
                  fontSize: 13,
                  textTransform: 'capitalize'
                }}
              >
                {q}
              </button>
            ))}
          </div>
          <p style={{ fontFamily: typography.body, fontSize: 12, color: palette.inkFaint, marginTop: 10, marginBottom: 0 }}>
            Lower settings help older devices hold a steady 60 FPS.
          </p>
        </div>

        <div style={{ marginTop: 12 }}>
          {!confirmingReset ? (
            <Button variant="ghost" fullWidth onClick={() => setConfirmingReset(true)} style={{ color: palette.danger }}>
              Reset All Progress
            </Button>
          ) : (
            <div style={{ ...cardStyle, textAlign: 'center' }}>
              <p style={{ fontFamily: typography.body, color: palette.ink, marginTop: 0 }}>
                This erases all coins, stars, and achievements. Are you sure?
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button variant="ghost" fullWidth onClick={() => setConfirmingReset(false)}>
                  Cancel
                </Button>
                <Button
                  variant="accent"
                  fullWidth
                  onClick={() => {
                    resetProgress();
                    setConfirmingReset(false);
                  }}
                >
                  Reset
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
