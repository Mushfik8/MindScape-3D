import type { ReactNode } from 'react';
import type { LevelDefinition } from '@/types';
import { formatTime } from '@/utils/mathUtils';
import { palette, radius, shadow, typography } from '@/theme/theme';
import { IconButton } from '../common/UIPrimitives';

interface PuzzleHUDProps {
  level: LevelDefinition;
  elapsedSeconds: number;
  moves: number;
  onHint: () => void;
  onPause: () => void;
  hintDisabled?: boolean;
}

/** Deliberately parked in the corners, out of the way of the 3D scene —
 *  the puzzle itself should be the visual focus, per the "modern
 *  minimalist" brief; the HUD is chrome, not content. */
export function PuzzleHUD({ level, elapsedSeconds, moves, onHint, onPause, hintDisabled }: PuzzleHUDProps) {
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        padding: '14px 16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        pointerEvents: 'none'
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, pointerEvents: 'auto' }}>
        <Chip>{formatTime(elapsedSeconds)}</Chip>
        <Chip>{moves} moves</Chip>
      </div>

      <div
        style={{
          fontFamily: typography.display,
          fontWeight: 600,
          fontSize: 15,
          color: palette.ink,
          background: 'rgba(255,255,255,0.85)',
          borderRadius: radius.pill,
          padding: '8px 18px',
          boxShadow: shadow.soft,
          pointerEvents: 'auto',
          marginTop: 2,
          whiteSpace: 'nowrap'
        }}
      >
        {level.title}
      </div>

      <div style={{ display: 'flex', gap: 8, pointerEvents: 'auto' }}>
        <IconButton icon="💡" onClick={onHint} label="Hint" style={{ opacity: hintDisabled ? 0.45 : 1 }} />
        <IconButton icon="⏸" onClick={onPause} label="Pause" />
      </div>
    </div>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        background: 'rgba(255,255,255,0.88)',
        borderRadius: radius.pill,
        padding: '7px 13px',
        fontFamily: typography.body,
        fontWeight: 800,
        fontSize: 13,
        color: palette.ink,
        boxShadow: shadow.soft,
        minWidth: 60,
        textAlign: 'center'
      }}
    >
      {children}
    </div>
  );
}
