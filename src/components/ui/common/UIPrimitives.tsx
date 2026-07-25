import type { CSSProperties, ReactNode } from 'react';
import { palette, radius, shadow, typography } from '@/theme/theme';
import { useAudio } from '@/hooks/useGameHooks';
import type { StarCount } from '@/types';

/**
 * Small, dependency-free presentational primitives shared across every
 * screen and modal. Plain inline styles rather than a CSS-in-JS library —
 * the UI surface here is small enough that it doesn't earn another
 * dependency, and it keeps every component fully self-contained.
 */

interface ButtonProps {
  children: ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'accent' | 'ghost' | 'success';
  size?: 'md' | 'lg';
  disabled?: boolean;
  fullWidth?: boolean;
  style?: CSSProperties;
}

const VARIANT_COLORS: Record<NonNullable<ButtonProps['variant']>, { bg: string; fg: string }> = {
  primary: { bg: palette.periwinkle, fg: '#FFFFFF' },
  accent: { bg: palette.coral, fg: '#FFFFFF' },
  success: { bg: palette.mint, fg: palette.ink },
  ghost: { bg: palette.surface, fg: palette.ink }
};

export function Button({ children, onClick, variant = 'primary', size = 'md', disabled, fullWidth, style }: ButtonProps) {
  const audio = useAudio();
  const colors = VARIANT_COLORS[variant];
  return (
    <button
      onClick={() => {
        if (disabled) return;
        audio.buttonTap();
        onClick();
      }}
      disabled={disabled}
      style={{
        fontFamily: typography.body,
        fontWeight: 800,
        fontSize: size === 'lg' ? 17 : 14,
        padding: size === 'lg' ? '15px 30px' : '11px 20px',
        borderRadius: radius.pill,
        border: 'none',
        width: fullWidth ? '100%' : undefined,
        background: disabled ? palette.cloudlightDeep : colors.bg,
        color: disabled ? palette.inkFaint : colors.fg,
        boxShadow: disabled ? 'none' : shadow.soft,
        opacity: disabled ? 0.7 : 1,
        transition: 'transform 0.12s ease',
        ...style
      }}
      onPointerDown={(e) => {
        if (!disabled) e.currentTarget.style.transform = 'scale(0.96)';
      }}
      onPointerUp={(e) => {
        e.currentTarget.style.transform = 'scale(1)';
      }}
      onPointerLeave={(e) => {
        e.currentTarget.style.transform = 'scale(1)';
      }}
    >
      {children}
    </button>
  );
}

interface IconButtonProps {
  icon: ReactNode;
  onClick: () => void;
  size?: number;
  label?: string;
  style?: CSSProperties;
}

export function IconButton({ icon, onClick, size = 44, label, style }: IconButtonProps) {
  const audio = useAudio();
  return (
    <button
      onClick={() => {
        audio.buttonTap();
        onClick();
      }}
      aria-label={label}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        border: 'none',
        background: 'rgba(255,255,255,0.88)',
        boxShadow: shadow.soft,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.44,
        color: palette.ink,
        flexShrink: 0,
        ...style
      }}
    >
      {icon}
    </button>
  );
}

export function ProgressBar({ progress, color = palette.periwinkle, height = 10 }: { progress: number; color?: string; height?: number }) {
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <div style={{ width: '100%', height, borderRadius: radius.pill, background: palette.cloudlightDeep, overflow: 'hidden' }}>
      <div
        style={{
          width: `${clamped * 100}%`,
          height: '100%',
          background: color,
          borderRadius: radius.pill,
          transition: 'width 0.35s ease'
        }}
      />
    </div>
  );
}

export function StarRow({ stars, size = 22 }: { stars: StarCount; size?: number }) {
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ fontSize: size, filter: i < stars ? 'none' : 'grayscale(1) opacity(0.35)' }}>
          ⭐
        </span>
      ))}
    </div>
  );
}

export function CoinDisplay({ coins }: { coins: number }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        background: 'rgba(255,255,255,0.9)',
        borderRadius: radius.pill,
        padding: '6px 14px',
        boxShadow: shadow.soft,
        fontFamily: typography.body,
        fontWeight: 800,
        fontSize: 14,
        color: palette.ink
      }}
    >
      <span style={{ fontSize: 16 }}>🪙</span>
      {coins.toLocaleString()}
    </div>
  );
}
