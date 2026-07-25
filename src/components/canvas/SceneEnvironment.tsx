import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { sceneColors } from '@/theme/theme';
import type { GraphicsQuality } from '@/types';

/**
 * Ambient lighting + atmosphere + gated post-processing. No shadow-casting
 * lights here on purpose — see `Primitives3D.SoftShadow` for why: real-time
 * shadow maps are one of the most expensive things you can turn on for a
 * mid-range Android GPU, and a blurred blob underneath each object reads as
 * "soft ambient shadow" for a small fraction of the cost.
 *
 * Bloom/vignette are skipped entirely on 'low' quality (set by
 * PerformanceMonitor when a device can't hold 60fps) rather than just
 * turned down, since EffectComposer itself carries a fixed per-frame cost.
 */
interface SceneEnvironmentProps {
  quality: GraphicsQuality;
}

export function SceneEnvironment({ quality }: SceneEnvironmentProps) {
  return (
    <>
      <color attach="background" args={[sceneColors.ambientSky]} />
      <fog attach="fog" args={[sceneColors.fog, 9, 24]} />
      <ambientLight intensity={0.7} color="#FFFFFF" />
      <directionalLight position={[4, 6, 3]} intensity={0.85} color="#FFF6E8" />
      <directionalLight position={[-5, 3, -4]} intensity={0.25} color={sceneColors.water} />
      <hemisphereLight args={[sceneColors.ambientSky, sceneColors.islandSide, 0.4]} />

      {quality !== 'low' && (
        <EffectComposer multisampling={quality === 'high' ? 4 : 0}>
          <Bloom
            luminanceThreshold={0.55}
            luminanceSmoothing={0.3}
            intensity={quality === 'high' ? 0.65 : 0.4}
            mipmapBlur
          />
          <Vignette eskil={false} offset={0.15} darkness={0.35} />
        </EffectComposer>
      )}
    </>
  );
}
