import { Suspense, useCallback, useEffect, useState } from 'react';
import type { AchievementDefinition, GraphicsQuality, LevelDefinition, PuzzleAttemptResult, StarCount } from '@/types';
import { SceneCanvas } from '@/components/canvas/SceneCanvas';
import { SceneEnvironment } from '@/components/canvas/SceneEnvironment';
import { CameraRig } from '@/components/canvas/CameraRig';
import { FloatingIsland } from '@/components/canvas/FloatingIsland';
import { PUZZLE_REGISTRY } from '@/game/puzzles/registry';
import { usePuzzleRuntimeStore } from '@/store/puzzleRuntimeStore';
import { usePlayerStore } from '@/store/playerStore';
import { useSettingsStore } from '@/store/settingsStore';
import { usePuzzleTimer, useAudio } from '@/hooks/useGameHooks';
import { canAffordHint, hintCost } from '@/game/systems/HintSystem';
import { audioManager } from '@/game/audio/AudioManager';
import { PuzzleHUD } from '../hud/PuzzleHUD';
import { PauseMenu, WinModal } from '../modals/GameModals';
import { formatTime } from '@/utils/mathUtils';
import { palette, radius, shadow, typography } from '@/theme/theme';

interface SolvedRewards {
  stars: StarCount;
  coinsEarned: number;
  xpEarned: number;
  newlyUnlockedAchievements: AchievementDefinition[];
}

interface PuzzleScreenProps {
  level: LevelDefinition;
  onExit: () => void;
  /** Present => "Next Puzzle" is offered in the win modal and this fires
   *  instead of navigating away. Absent => only Replay/Back to Map show. */
  onNext?: () => void;
  onOpenSettings?: () => void;
  /** Rush Mode's global countdown, shown as an extra HUD chip when set. */
  globalTimeRemaining?: number;
}

export function PuzzleScreen({ level, onExit, onNext, onOpenSettings, globalTimeRemaining }: PuzzleScreenProps) {
  const [quality, setQuality] = useState<GraphicsQuality>(() => useSettingsStore.getState().graphicsQuality);
  const [paused, setPaused] = useState(false);
  const [attemptKey, setAttemptKey] = useState(0);
  const [rewards, setRewards] = useState<SolvedRewards | null>(null);

  const audio = useAudio();
  const coins = usePlayerStore((s) => s.coins);
  const recordLevelCompletion = usePlayerStore((s) => s.recordLevelCompletion);
  const recordHintUsed = usePlayerStore((s) => s.recordHintUsed);
  const spendCoins = usePlayerStore((s) => s.spendCoins);

  const status = usePuzzleRuntimeStore((s) => s.status);
  const elapsedSeconds = usePuzzleRuntimeStore((s) => s.elapsedSeconds);
  const moves = usePuzzleRuntimeStore((s) => s.moves);
  const hintsUsed = usePuzzleRuntimeStore((s) => s.hintsUsed);
  const hintToken = usePuzzleRuntimeStore((s) => s.hintToken);
  const startPuzzle = usePuzzleRuntimeStore((s) => s.startPuzzle);
  const setMoves = usePuzzleRuntimeStore((s) => s.setMoves);
  const requestHint = usePuzzleRuntimeStore((s) => s.requestHint);
  const markSolved = usePuzzleRuntimeStore((s) => s.markSolved);

  usePuzzleTimer();

  const meta = PUZZLE_REGISTRY[level.puzzleType];
  const PuzzleComponent = meta.Component;

  useEffect(() => {
    startPuzzle();
    setRewards(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.id, attemptKey]);

  useEffect(() => {
    audioManager.startAmbient();
    return () => audioManager.stopAmbient();
  }, []);

  const handleMoves = useCallback(
    (m: number) => {
      setMoves(m);
      audio.tap();
    },
    [setMoves, audio]
  );

  const handleSolved = useCallback(() => {
    if (status !== 'playing') return;
    markSolved();
    audio.win();
    audio.haptics.success();

    const result: PuzzleAttemptResult = {
      levelId: level.id,
      puzzleType: level.puzzleType,
      timeSeconds: elapsedSeconds,
      moves,
      hintsUsed,
      solved: true
    };
    const outcome = recordLevelCompletion(level, result);
    setRewards({
      stars: outcome.stars,
      coinsEarned: outcome.coinsEarned,
      xpEarned: outcome.xpEarned,
      newlyUnlockedAchievements: outcome.newlyUnlockedAchievements
    });
  }, [status, markSolved, audio, level, elapsedSeconds, moves, hintsUsed, recordLevelCompletion]);

  const handleHint = useCallback(() => {
    const freeHintsRemaining = hintsUsed === 0 ? 1 : 0;
    if (!canAffordHint(coins, freeHintsRemaining)) {
      audio.error();
      return;
    }
    const cost = hintCost(freeHintsRemaining);
    if (cost > 0 && !spendCoins(cost)) {
      audio.error();
      return;
    }
    requestHint();
    recordHintUsed();
    audio.buttonTap();
  }, [coins, hintsUsed, spendCoins, requestHint, recordHintUsed, audio]);

  const handleRestart = useCallback(() => {
    setPaused(false);
    setAttemptKey((k) => k + 1);
  }, []);

  const isHiddenPath = level.puzzleType === 'hidden-path';

  return (
    <div style={{ position: 'absolute', inset: 0, background: palette.cloudlight }}>
      <SceneCanvas quality={quality} onQualityDowngrade={setQuality}>
        <SceneEnvironment quality={quality} />
        {!isHiddenPath && <CameraRig mode="fixed" />}
        <FloatingIsland radius={2.6} position={[0, -1.3, 0]} />
        <Suspense fallback={null}>
          <PuzzleComponent
            key={`${level.id}-${attemptKey}`}
            config={level.config}
            onMoves={handleMoves}
            onSolved={handleSolved}
            hintToken={hintToken}
            quality={quality}
          />
        </Suspense>
      </SceneCanvas>

      <PuzzleHUD
        level={level}
        elapsedSeconds={elapsedSeconds}
        moves={moves}
        onHint={handleHint}
        onPause={() => setPaused(true)}
        hintDisabled={status !== 'playing'}
      />

      {globalTimeRemaining !== undefined && (
        <div
          style={{
            position: 'absolute',
            top: 68,
            left: '50%',
            transform: 'translateX(-50%)',
            background: globalTimeRemaining < 15 ? palette.danger : 'rgba(255,255,255,0.9)',
            color: globalTimeRemaining < 15 ? '#fff' : palette.ink,
            fontFamily: typography.body,
            fontWeight: 800,
            fontSize: 13,
            borderRadius: radius.pill,
            padding: '6px 14px',
            boxShadow: shadow.soft
          }}
        >
          ⚡ {formatTime(globalTimeRemaining)}
        </div>
      )}

      {paused && (
        <PauseMenu onResume={() => setPaused(false)} onRestart={handleRestart} onSettings={() => onOpenSettings?.()} onExit={onExit} />
      )}

      {rewards && (
        <WinModal
          title={level.chapter < 0 ? 'Nice!' : 'Solved!'}
          stars={rewards.stars}
          coinsEarned={rewards.coinsEarned}
          xpEarned={rewards.xpEarned}
          newlyUnlockedAchievements={rewards.newlyUnlockedAchievements}
          hasNext={Boolean(onNext)}
          onNext={() => onNext?.()}
          onReplay={handleRestart}
          onExit={onExit}
        />
      )}
    </div>
  );
}
