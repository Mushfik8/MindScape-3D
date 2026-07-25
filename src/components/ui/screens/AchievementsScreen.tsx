import { usePlayerStore } from '@/store/playerStore';
import { ACHIEVEMENTS } from '@/game/systems/AchievementSystem';
import { IconButton, ProgressBar } from '../common/UIPrimitives';
import { palette, radius, shadow, typography } from '@/theme/theme';

interface AchievementsScreenProps {
  onBack: () => void;
}

export function AchievementsScreen({ onBack }: AchievementsScreenProps) {
  const achievementProgress = usePlayerStore((s) => s.achievementProgress);
  const unlockedCount = ACHIEVEMENTS.filter((a) => achievementProgress[a.id]?.unlocked).length;

  return (
    <div style={{ position: 'absolute', inset: 0, background: palette.cloudlight, display: 'flex', flexDirection: 'column', padding: '18px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
        <IconButton icon="←" label="Back" onClick={onBack} />
        <h2 style={{ fontFamily: typography.display, fontSize: 22, color: palette.ink }}>Achievements</h2>
      </div>
      <p style={{ fontFamily: typography.body, color: palette.inkSoft, fontSize: 13, marginBottom: 16, marginLeft: 4 }}>
        {unlockedCount} / {ACHIEVEMENTS.length} unlocked
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto', paddingBottom: 20 }}>
        {ACHIEVEMENTS.map((a) => {
          const progress = achievementProgress[a.id];
          const unlocked = progress?.unlocked ?? false;
          const current = Math.min(progress?.progress ?? 0, a.target);

          return (
            <div
              key={a.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                background: unlocked ? 'linear-gradient(90deg, #FFF4DC, #FFE8B8)' : palette.surface,
                borderRadius: radius.md,
                padding: 14,
                boxShadow: shadow.soft
              }}
            >
              <div style={{ fontSize: 28, filter: unlocked ? 'none' : 'grayscale(0.6) opacity(0.6)' }}>{a.icon}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: typography.body, fontWeight: 800, fontSize: 14, color: palette.ink }}>{a.title}</div>
                <div style={{ fontFamily: typography.body, fontSize: 12, color: palette.inkSoft, marginBottom: 6 }}>{a.description}</div>
                {!unlocked && (
                  <>
                    <ProgressBar progress={current / a.target} height={6} />
                    <div style={{ fontFamily: typography.body, fontSize: 11, color: palette.inkFaint, marginTop: 4 }}>
                      {current} / {a.target}
                    </div>
                  </>
                )}
              </div>
              {unlocked && <div style={{ fontSize: 20, flexShrink: 0 }}>✅</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
