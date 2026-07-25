import { useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RingSlotAllocator } from '@/utils/objectPool';

/**
 * Small, dependency-light 3D building blocks shared by the scene chrome and
 * every puzzle type. Deliberately texture-free (procedural shaders / plain
 * vertex colors only) — this is a big part of how the game stays under the
 * APK size budget without looking flat: soft gradients come from math, not
 * image assets.
 */

// ---------------------------------------------------------------------------
// SoftShadow — a cheap stand-in for real-time shadow maps. Mobile GPUs pay a
// real cost for shadow-casting lights; a single blurred circle underneath
// each object reads as "soft ambient shadow" at a fraction of the cost and
// never flickers/peters on cheap Android GPUs the way small shadow maps do.
// ---------------------------------------------------------------------------

const SHADOW_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHADOW_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    float dist = distance(vUv, vec2(0.5));
    float alpha = smoothstep(0.5, 0.05, dist) * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

interface SoftShadowProps {
  radius?: number;
  opacity?: number;
  color?: string;
  position?: [number, number, number];
}

export function SoftShadow({ radius = 0.6, opacity = 0.22, color = '#2A2A45', position = [0, 0, 0] }: SoftShadowProps) {
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity }
    }),
    [color, opacity]
  );
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
      <circleGeometry args={[radius, 24]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={SHADOW_VERT}
        fragmentShader={SHADOW_FRAG}
      />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// ParticleBurst — pooled celebration particles (star pop, puzzle solved,
// coin collect). Uses a fixed-capacity InstancedMesh plus a RingSlotAllocator
// so firing bursts rapidly (e.g. combo taps) never allocates new Object3Ds —
// it just recycles the oldest slots, which is the whole point of pooling.
// ---------------------------------------------------------------------------

interface ParticleSlot {
  active: boolean;
  t: number;
  life: number;
  origin: THREE.Vector3;
  velocity: THREE.Vector3;
}

interface ParticleBurstProps {
  /** Increment this to fire a new burst. Does not fire on first mount. */
  trigger: number;
  position: [number, number, number];
  color?: string;
  burstSize?: number;
  capacity?: number;
}

export function ParticleBurst({ trigger, position, color = '#FFCB66', burstSize = 10, capacity = 32 }: ParticleBurstProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const allocator = useMemo(() => new RingSlotAllocator(capacity), [capacity]);
  const particles = useMemo<ParticleSlot[]>(
    () =>
      Array.from({ length: capacity }, () => ({
        active: false,
        t: 0,
        life: 0.85,
        origin: new THREE.Vector3(),
        velocity: new THREE.Vector3()
      })),
    [capacity]
  );
  const lastTrigger = useRef(trigger);

  useEffect(() => {
    if (trigger === lastTrigger.current) return;
    lastTrigger.current = trigger;
    for (let i = 0; i < burstSize; i++) {
      const slot = allocator.next();
      const p = particles[slot];
      p.active = true;
      p.t = 0;
      p.origin.set(position[0], position[1], position[2]);
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 1.4;
      p.velocity.set(Math.cos(angle) * speed, 1.3 + Math.random() * 1.1, Math.sin(angle) * speed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!p.active) {
        dummy.scale.setScalar(0);
        dummy.position.set(0, -9999, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      p.t += delta;
      if (p.t > p.life) {
        p.active = false;
        continue;
      }
      const tt = p.t / p.life;
      dummy.position.set(
        p.origin.x + p.velocity.x * p.t,
        p.origin.y + p.velocity.y * p.t - 2.4 * p.t * p.t,
        p.origin.z + p.velocity.z * p.t
      );
      dummy.scale.setScalar(Math.max(0, 1 - tt) * 0.09);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, capacity]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color={color} transparent opacity={0.85} />
    </instancedMesh>
  );
}

// ---------------------------------------------------------------------------
// FloatingBob — gentle idle bob + drift, reused by islands and puzzle props
// to keep the whole world feeling weightless without per-puzzle boilerplate.
// ---------------------------------------------------------------------------

interface FloatingBobProps {
  children: ReactNode;
  speed?: number;
  amplitude?: number;
  position?: [number, number, number];
}

export function FloatingBob({ children, speed = 1, amplitude = 0.06, position = [0, 0, 0] }: FloatingBobProps) {
  const ref = useRef<THREE.Group>(null);
  const phase = useMemo(() => Math.random() * Math.PI * 2, []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * speed + phase) * amplitude;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}
