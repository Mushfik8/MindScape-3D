import type { ReactNode } from 'react';
import { palette, radius, shadow } from '@/theme/theme';

interface ModalProps {
  children: ReactNode;
  onBackdropClick?: () => void;
}

export function Modal({ children, onBackdropClick }: ModalProps) {
  return (
    <div
      onClick={onBackdropClick}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(42, 42, 69, 0.45)',
        backdropFilter: 'blur(2px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: 24
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: palette.cloudlight,
          borderRadius: radius.lg,
          boxShadow: shadow.lifted,
          padding: 28,
          maxWidth: 380,
          width: '100%',
          maxHeight: '85dvh',
          overflowY: 'auto'
        }}
      >
        {children}
      </div>
    </div>
  );
}
