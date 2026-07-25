import type { AchievementDefinition, StarCount } from '@/types';
import { palette, radius, typography } from '@/theme/theme';
import { Modal } from '../common/Modal';
import { Button, StarRow } from '../common/UIPrimitives';

function RewardPill({ icon, value }: { icon: string; value: string }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        background: palette.cloudlightDeep,
        borderRadius: radius.pill,
        padding: '8px 16px',
        fontFamily: typography.body,
        fontWeight: 800,
        fontSize: 15,
        color: palette.ink
      }}
    >
      <span style={{ fontSize: 18 }}>{icon}</span>
      {value}
    </div>
  );
}

interface WinModalProps {
  title?: string;
  stars: StarCount;
  coinsEarned: number;
  xpEarned: number;
  newlyUnlockedAchievements: AchievementDefinition[];
  hasNext: boolean;
  onNext: () => void;
  onReplay: () => void;
  onExit: () => void;
}

export function WinModal({ title = 'Solved!', stars, coinsEarned, xpEarned, newlyUnlockedAchievements, hasNext, onNext, onReplay, onExit }: WinModalProps) {
  return (
    <Modal>
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 24, color: palette.ink }}>{title} 🎉</h2>
        <div style={{ display: 'flex', justifyContent: 'center', margin: '18px 0' }}>
          <StarRow stars={stars} size={38} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 20 }}>
          <RewardPill icon="🪙" value={`+${coinsEarned}`} />
          <RewardPill icon="✨" value={`+${xpEarned} XP`} />
        </div>

        {newlyUnlockedAchievements.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 20 }}>
            {newlyUnlockedAchievements.map((a) => (
              <div
                key={a.id}
                style={{
                  background: 'linear-gradient(90deg, #FFE8B8, #FFD27A)',
                  borderRadius: radius.md,
                  padding: '8px 14px',
                  fontFamily: typography.body,
                  fontWeight: 800,
                  fontSize: 13,
                  color: '#5A430E'
                }}
              >
                {a.icon} Achievement unlocked: {a.title}
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {hasNext && (
            <Button variant="primary" size="lg" fullWidth onClick={onNext}>
              Next Puzzle →
            </Button>
          )}
          <Button variant="ghost" fullWidth onClick={onReplay}>
            Replay
          </Button>
          <Button variant="ghost" fullWidth onClick={onExit}>
            Back to Map
          </Button>
        </div>
      </div>
    </Modal>
  );
}

interface LoseModalProps {
  message: string;
  score?: number;
  onRetry: () => void;
  onExit: () => void;
}

export function LoseModal({ message, score, onRetry, onExit }: LoseModalProps) {
  return (
    <Modal>
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 22, color: palette.ink }}>Time's Up!</h2>
        <p style={{ color: palette.inkSoft, fontFamily: typography.body, marginTop: 8 }}>{message}</p>
        {score !== undefined && (
          <div style={{ display: 'flex', justifyContent: 'center', margin: '14px 0' }}>
            <RewardPill icon="⚡" value={`Score: ${score}`} />
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
          <Button variant="primary" size="lg" fullWidth onClick={onRetry}>
            Try Again
          </Button>
          <Button variant="ghost" fullWidth onClick={onExit}>
            Back to Menu
          </Button>
        </div>
      </div>
    </Modal>
  );
}

interface PauseMenuProps {
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onExit: () => void;
}

export function PauseMenu({ onResume, onRestart, onSettings, onExit }: PauseMenuProps) {
  return (
    <Modal onBackdropClick={onResume}>
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 22, color: palette.ink }}>Paused</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 20 }}>
          <Button variant="primary" size="lg" fullWidth onClick={onResume}>
            Resume
          </Button>
          <Button variant="ghost" fullWidth onClick={onRestart}>
            Restart Puzzle
          </Button>
          <Button variant="ghost" fullWidth onClick={onSettings}>
            Settings
          </Button>
          <Button variant="ghost" fullWidth onClick={onExit}>
            Exit to Map
          </Button>
        </div>
      </div>
    </Modal>
  );
}

interface DailyRewardModalProps {
  streakDay: number;
  rewardCoins: number;
  onClaim: () => void;
}

export function DailyRewardModal({ streakDay, rewardCoins, onClaim }: DailyRewardModalProps) {
  return (
    <Modal>
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 22, color: palette.ink }}>Day {streakDay} Reward!</h2>
        <div style={{ fontSize: 44, margin: '14px 0' }}>🎁</div>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <RewardPill icon="🪙" value={`+${rewardCoins}`} />
        </div>
        <p style={{ color: palette.inkSoft, fontFamily: typography.body, fontSize: 13, marginTop: 12 }}>
          Come back tomorrow to keep your streak going.
        </p>
        <div style={{ marginTop: 18 }}>
          <Button variant="primary" size="lg" fullWidth onClick={onClaim}>
            Claim
          </Button>
        </div>
      </div>
    </Modal>
  );
}
