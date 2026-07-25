import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import type { LevelDefinition } from '@/types';
import { useGameStore } from '@/store/gameStore';
import { usePlayerStore } from '@/store/playerStore';
import { audioManager } from '@/game/audio/AudioManager';
import { getDailyChallengeLevel } from '@/game/puzzles/levels/dailyChallenge';
import { getLevelById, getNextLevel } from '@/game/puzzles/levels/manifest';
import { generateEndlessLevel } from '@/game/systems/EndlessModeSystem';
import { RUSH_MODE_DURATION_SECONDS, generateRushSequence } from '@/game/systems/RushModeSystem';
import { MainMenuScreen } from '@/components/ui/screens/MainMenuScreen';
import { WorldMapScreen } from '@/components/ui/screens/WorldMapScreen';
import { PuzzleScreen } from '@/components/ui/screens/PuzzleScreen';
import { SettingsScreen } from '@/components/ui/screens/SettingsScreen';
import { AchievementsScreen } from '@/components/ui/screens/AchievementsScreen';
import { DailyRewardModal, LoseModal } from '@/components/ui/modals/GameModals';

/** Wraps PuzzleScreen for Rush Mode: pre-builds the puzzle sequence,
 *  tracks the global countdown locally, and hands off to a LoseModal
 *  once time runs out. Kept local to App.tsx since it's pure screen
 *  orchestration, not reusable game logic (that part lives in
 *  RushModeSystem). */
function RushRunner({ seed, onExit }: { seed: number; onExit: () => void }) {
  const [sequence, setSequence] = useState(() => generateRushSequence(seed));
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(RUSH_MODE_DURATION_SECONDS);
  const [ended, setEnded] = useState(false);
  const recordRushScore = usePlayerStore((s) => s.recordRushScore);

  useEffect(() => {
    if (ended) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 0.1) {
          setEnded(true);
          return 0;
        }
        return t - 0.1;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [ended]);

  useEffect(() => {
    if (ended) recordRushScore(index);
  }, [ended, index, recordRushScore]);

  if (ended) {
    return (
      <LoseModal
        message={`You solved ${index} puzzle${index === 1 ? '' : 's'} before time ran out.`}
        score={index}
        onRetry={() => {
          setSequence(generateRushSequence(Date.now()));
          setIndex(0);
          setTimeLeft(RUSH_MODE_DURATION_SECONDS);
          setEnded(false);
        }}
        onExit={onExit}
      />
    );
  }

  const level = sequence[Math.min(index, sequence.length - 1)];
  return (
    <PuzzleScreen
      level={level}
      onExit={onExit}
      onNext={index < sequence.length - 1 ? () => setIndex((i) => i + 1) : undefined}
      globalTimeRemaining={timeLeft}
    />
  );
}

/** Wraps PuzzleScreen for Endless Mode: no fail state, no timer — the
 *  streak just keeps growing until the player chooses to leave, at which
 *  point the best-streak achievement stat is updated. */
function EndlessRunner({ seed, onExit }: { seed: number; onExit: () => void }) {
  const [streak, setStreak] = useState(0);
  const recordEndlessStreak = usePlayerStore((s) => s.recordEndlessStreak);
  const level = useMemo(() => generateEndlessLevel(streak, seed), [streak, seed]);

  const handleExit = useCallback(() => {
    recordEndlessStreak(streak);
    onExit();
  }, [streak, recordEndlessStreak, onExit]);

  return <PuzzleScreen level={level} onExit={handleExit} onNext={() => setStreak((s) => s + 1)} />;
}

export default function App() {
  const screenStack = useGameStore((s) => s.screenStack);
  const currentScreen = screenStack[screenStack.length - 1];
  const mode = useGameStore((s) => s.mode);
  const activeLevelId = useGameStore((s) => s.activeLevelId);
  const rushSequenceSeed = useGameStore((s) => s.rushSequenceSeed);
  const endlessRunSeed = useGameStore((s) => s.endlessRunSeed);
  const pushScreen = useGameStore((s) => s.pushScreen);
  const popScreen = useGameStore((s) => s.popScreen);
  const startCampaignLevel = useGameStore((s) => s.startCampaignLevel);
  const startDailyChallenge = useGameStore((s) => s.startDailyChallenge);
  const startEndless = useGameStore((s) => s.startEndless);
  const startRush = useGameStore((s) => s.startRush);
  const advanceLevel = useGameStore((s) => s.advanceLevel);

  const claimDailyLoginReward = usePlayerStore((s) => s.claimDailyLoginReward);
  const [dailyReward, setDailyReward] = useState<{ streakDay: number; rewardCoins: number } | null>(null);
  const dailyClaimChecked = useRef(false);

  // Mobile browsers refuse to start an AudioContext until a user gesture —
  // the very first tap anywhere in the app boots the (fully synthesized,
  // asset-free) audio engine.
  useEffect(() => {
    const handler = () => {
      audioManager.init();
      audioManager.resume();
    };
    window.addEventListener('pointerdown', handler, { passive: true });
    return () => window.removeEventListener('pointerdown', handler);
  }, []);

  useEffect(() => {
    if (dailyClaimChecked.current) return;
    dailyClaimChecked.current = true;
    const result = claimDailyLoginReward();
    if (result.claimed) {
      setDailyReward({ streakDay: result.streakDay, rewardCoins: result.rewardCoins });
    }
  }, [claimDailyLoginReward]);

  // Android hardware/gesture back button pops the screen stack instead of
  // exiting the app, unless already at the root (menu).
  useEffect(() => {
    const listenerPromise = CapacitorApp.addListener('backButton', () => {
      const popped = popScreen();
      if (!popped) void CapacitorApp.exitApp();
    });
    return () => {
      void listenerPromise.then((handle) => handle.remove());
    };
  }, [popScreen]);

  const handleSelectLevel = useCallback((level: LevelDefinition) => startCampaignLevel(level.id), [startCampaignLevel]);

  const renderPuzzle = () => {
    if (mode === 'campaign' && activeLevelId) {
      const level = getLevelById(activeLevelId);
      if (!level) return null;
      const next = getNextLevel(level.id);
      return (
        <PuzzleScreen
          level={level}
          onExit={() => popScreen()}
          onNext={next ? () => advanceLevel(next.id) : undefined}
          onOpenSettings={() => pushScreen('settings')}
        />
      );
    }
    if (mode === 'daily') {
      const level = getDailyChallengeLevel();
      return <PuzzleScreen level={level} onExit={() => popScreen()} onOpenSettings={() => pushScreen('settings')} />;
    }
    if (mode === 'endless' && endlessRunSeed !== null) {
      return <EndlessRunner seed={endlessRunSeed} onExit={() => popScreen()} />;
    }
    if (mode === 'rush' && rushSequenceSeed !== null) {
      return <RushRunner seed={rushSequenceSeed} onExit={() => popScreen()} />;
    }
    return null;
  };

  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', fontFamily: 'Nunito, sans-serif' }}>
      {currentScreen === 'menu' && (
        <MainMenuScreen
          onPlay={() => pushScreen('map')}
          onDaily={() => startDailyChallenge()}
          onEndless={() => startEndless(Date.now())}
          onRush={() => startRush(Date.now())}
          onAchievements={() => pushScreen('achievements')}
          onSettings={() => pushScreen('settings')}
        />
      )}
      {currentScreen === 'map' && <WorldMapScreen onSelectLevel={handleSelectLevel} onBack={() => popScreen()} />}
      {currentScreen === 'settings' && <SettingsScreen onBack={() => popScreen()} />}
      {currentScreen === 'achievements' && <AchievementsScreen onBack={() => popScreen()} />}
      {currentScreen === 'puzzle' && renderPuzzle()}

      {dailyReward && (
        <DailyRewardModal
          streakDay={dailyReward.streakDay}
          rewardCoins={dailyReward.rewardCoins}
          onClaim={() => setDailyReward(null)}
        />
      )}
    </div>
  );
}
