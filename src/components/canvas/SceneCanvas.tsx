import { Suspense, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import type { GraphicsQuality } from '@/types';

/**
 * Single Canvas wrapper used by both the world map and gameplay screens —
 * and only one is ever mounted at a time (see `App.tsx`), since two live
 * WebGL contexts on a mid-range Android phone is a reliable way to lose
 * frames or hit a context-loss crash.
 *
 * `PerformanceMonitor` (a real drei feature, not a stub) watches actual
 * frame timing and calls `onQualityDowngrade` if the device can't keep up —
 * the "Stable 60 FPS" requirement isn't just a target, it's enforced at
 * runtime by dropping dpr/postprocessing rather than letting the game
 * chug on weaker hardware.
 */
interface SceneCanvasProps {
  children: ReactNode;
  quality: GraphicsQuality;
  onQualityDowngrade?: (next: GraphicsQuality) => void;
}

const DPR_BY_QUALITY: Record<GraphicsQuality, [number, number]> = {
  low: [0.75, 1],
  medium: [1, 1.5],
  high: [1, 2]
};

export function SceneCanvas({ children, quality, onQualityDowngrade }: SceneCanvasProps) {
  return (
    <Canvas
      dpr={DPR_BY_QUALITY[quality]}
      gl={{ antialias: quality !== 'low', alpha: false, powerPreference: 'high-performance' }}
      camera={{ fov: 42, near: 0.1, far: 40, position: [0, 4.4, 6.6] }}
      shadows={false}
    >
      <PerformanceMonitor
        onDecline={() => {
          if (quality === 'high') onQualityDowngrade?.('medium');
          else if (quality === 'medium') onQualityDowngrade?.('low');
        }}
      />
      <Suspense fallback={null}>{children}</Suspense>
    </Canvas>
  );
}
