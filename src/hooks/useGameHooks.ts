import { useCallback, useEffect, useState } from 'react';
import { usePuzzleRuntimeStore } from '@/store/puzzleRuntimeStore';
import { useSettingsStore } from '@/store/settingsStore';
import { audioManager } from '@/game/audio/AudioManager';
import { hapticsManager } from '@/game/haptics/HapticsManager';

/** Drives `puzzleRuntimeStore.elapsedSeconds` at 10Hz while a puzzle is
 *  active. 10Hz (not per-frame) is plenty smooth for a HUD timer readout
 *  and avoids coupling the timer to the R3F render loop. */
export function usePuzzleTimer(): void {
  const status = usePuzzleRuntimeStore((s) => s.status);
  const tick = usePuzzleRuntimeStore((s) => s.tick);

  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => tick(0.1), 100);
    return () => window.clearInterval(id);
  }, [status, tick]);
}

export function useViewportSize(): { width: number; height: number; isLandscape: boolean } {
  const [size, setSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight : 844
  }));

  useEffect(() => {
    const handleResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  return { ...size, isLandscape: size.width > size.height };
}

/**
 * Settings-aware wrapper around `audioManager`/`hapticsManager` — every
 * call here already respects the player's mute/haptics toggles, so puzzle
 * components and UI never have to check `useSettingsStore` themselves.
 */
export function useAudio() {
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);

  useEffect(() => {
    hapticsManager.setEnabled(hapticsEnabled);
  }, [hapticsEnabled]);

  const guard = useCallback((fn: () => void) => (sfxEnabled ? fn() : undefined), [sfxEnabled]);

  return {
    tap: () => guard(() => audioManager.playTap()),
    swipe: () => guard(() => audioManager.playSwipe()),
    rotate: () => guard(() => audioManager.playRotate()),
    error: () => guard(() => audioManager.playError()),
    success: () => guard(() => audioManager.playSuccess()),
    coin: () => guard(() => audioManager.playCoin()),
    starPop: () => guard(() => audioManager.playStarPop()),
    win: () => guard(() => audioManager.playWin()),
    buttonTap: () => guard(() => audioManager.playButtonTap()),
    haptics: hapticsManager
  };
}
