import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { GraphicsQuality } from '@/types';
import { localSaveAdapter } from '@/game/systems/SaveSystem';

interface SettingsState {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  hapticsEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  graphicsQuality: GraphicsQuality;

  setMusicEnabled: (value: boolean) => void;
  setSfxEnabled: (value: boolean) => void;
  setHapticsEnabled: (value: boolean) => void;
  setMusicVolume: (value: number) => void;
  setSfxVolume: (value: number) => void;
  setGraphicsQuality: (value: GraphicsQuality) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      musicEnabled: true,
      sfxEnabled: true,
      hapticsEnabled: true,
      musicVolume: 0.35,
      sfxVolume: 0.7,
      graphicsQuality: 'high',

      setMusicEnabled: (value) => set({ musicEnabled: value }),
      setSfxEnabled: (value) => set({ sfxEnabled: value }),
      setHapticsEnabled: (value) => set({ hapticsEnabled: value }),
      setMusicVolume: (value) => set({ musicVolume: value }),
      setSfxVolume: (value) => set({ sfxVolume: value }),
      setGraphicsQuality: (value) => set({ graphicsQuality: value })
    }),
    {
      name: 'mindscape-settings-v1',
      storage: createJSONStorage(() => localSaveAdapter)
    }
  )
);
