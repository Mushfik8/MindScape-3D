import { useMemo, useState } from 'react';
import { Html } from '@react-three/drei';
import type { LevelDefinition } from '@/types';
import { SceneCanvas } from '@/components/canvas/SceneCanvas';
import { SceneEnvironment } from '@/components/canvas/SceneEnvironment';
import { FloatingIsland } from '@/components/canvas/FloatingIsland';
import { PUZZLE_REGISTRY } from '@/game/puzzles/registry';
import { getLevelsByChapter } from '@/game/puzzles/levels/manifest';
import { usePlayerStore } from '@/store/playerStore';
import { useSettingsStore } from '@/store/settingsStore';
import { IconButton, StarRow } from '../common/UIPrimitives';
import { contentColors, palette, radius, shadow, typography } from '@/theme/theme';

/** How much of the 500-puzzle framework to materialize up front. Cheap to
 *  raise (see `docs/ADDING_CONTENT.md`) — generation is pure data work,
 *  not rendering, so even the full 500 computes in well under a frame. */
const LOADED_LEVEL_COUNT = 60;

interface WorldMapScreenProps {
  onSelectLevel: (level: LevelDefinition) => void;
  onBack: () => void;
}

export function WorldMapScreen({ onSelectLevel, onBack }: WorldMapScreenProps) {
  const quality = useSettingsStore((s) => s.graphicsQuality);
  const levelRecords = usePlayerStore((s) => s.levelRecords);
  const chapters = useMemo(() => getLevelsByChapter(LOADED_LEVEL_COUNT), []);
  const chapterNumbers = useMemo(() => [...chapters.keys()].sort((a, b) => a - b), [chapters]);
  const [chapterIndex, setChapterIndex] = useState(0);

  const allLevelsFlat = useMemo(() => chapterNumbers.flatMap((c) => chapters.get(c) ?? []), [chapterNumbers, chapters]);

  const isUnlocked = (level: LevelDefinition): boolean => {
    const idx = allLevelsFlat.findIndex((l) => l.id === level.id);
    if (idx <= 0) return true;
    return Boolean(levelRecords[allLevelsFlat[idx - 1].id]);
  };

  const chapterNum = chapterNumbers[chapterIndex];
  const levels = chapters.get(chapterNum) ?? [];

  const positions = useMemo<[number, number, number][]>(
    () =>
      levels.map((_, i) => {
        const t = levels.length <= 1 ? 0.5 : i / (levels.length - 1);
        const x = (t - 0.5) * 9.5;
        const z = Math.sin(t * Math.PI * 2.2) * 1.3 - 1.6;
        const y = Math.sin(t * Math.PI) * 0.55;
        return [x, y, z];
      }),
    [levels]
  );

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <SceneCanvas quality={quality}>
        <SceneEnvironment quality={quality} />
        {levels.map((level, i) => {
          const unlocked = isUnlocked(level);
          const record = levelRecords[level.id];
          const meta = PUZZLE_REGISTRY[level.puzzleType];
          return (
            <group key={level.id} position={positions[i]}>
              <FloatingIsland
                radius={0.6}
                position={[0, -0.3, 0]}
                accentColor={unlocked ? contentColors.mint : '#B7B3D6'}
                shardCount={unlocked ? 2 : 0}
              />
              <Html center position={[0, 0.4, 0]} zIndexRange={[10, 0]}>
                <button
                  onClick={() => unlocked && onSelectLevel(level)}
                  disabled={!unlocked}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: unlocked ? 'pointer' : 'default',
                    opacity: unlocked ? 1 : 0.5
                  }}
                >
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: '50%',
                      background: palette.surface,
                      boxShadow: shadow.soft,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22
                    }}
                  >
                    {unlocked ? meta.icon : '🔒'}
                  </div>
                  {record && <StarRow stars={record.stars} size={11} />}
                </button>
              </Html>
            </group>
          );
        })}
      </SceneCanvas>

      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          padding: '14px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <IconButton icon="←" label="Back" onClick={onBack} />
        <div
          style={{
            fontFamily: typography.display,
            fontWeight: 600,
            fontSize: 16,
            color: palette.ink,
            background: 'rgba(255,255,255,0.85)',
            borderRadius: radius.pill,
            padding: '8px 18px',
            boxShadow: shadow.soft
          }}
        >
          {chapterNum === 0 ? 'Daily' : `Chapter ${chapterNum}`}
        </div>
        <div style={{ width: 44 }} />
      </div>

      <div style={{ position: 'absolute', bottom: 24, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 16 }}>
        <IconButton
          icon="‹"
          label="Previous chapter"
          onClick={() => setChapterIndex((i) => Math.max(0, i - 1))}
          style={{ opacity: chapterIndex === 0 ? 0.4 : 1 }}
        />
        <IconButton
          icon="›"
          label="Next chapter"
          onClick={() => setChapterIndex((i) => Math.min(chapterNumbers.length - 1, i + 1))}
          style={{ opacity: chapterIndex === chapterNumbers.length - 1 ? 0.4 : 1 }}
        />
      </div>
    </div>
  );
}
