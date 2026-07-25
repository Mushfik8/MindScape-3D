import { useDrag } from '@use-gesture/react';
import type { Dir } from '@/game/puzzles/utils/grid';

/**
 * One-finger gesture hooks shared by every drag/swipe puzzle (Cube
 * Rotation, Gravity, Sliding Block, Gear Mechanism). Built on
 * `@use-gesture/react`, whose `bind()` output is plain pointer-event props
 * — R3F meshes accept `onPointerDown`/`onPointerMove`/etc. natively, so the
 * same hook works whether it's bound to a single full-screen interaction
 * plane (Cube, Gravity) or to several individual meshes (Sliding Block,
 * one per block) via `bind(blockId)` — use-gesture forwards whatever
 * arguments you call `bind` with into the handler as `args`, so one hook
 * instance can serve many draggable targets without breaking the rules of
 * hooks by binding inside a loop.
 */

interface SwipeOptions {
  /** Minimum drag distance in px before a direction is committed. */
  threshold?: number;
  enabled?: boolean;
}

// use-gesture's bind() emits DOM-flavored event handler prop types
// (MouseEventHandler<EventTarget>, etc.) by default. R3F meshes expect
// its own ThreeEvent-flavored handler signatures. The two are compatible
// at *runtime* — R3F's synthetic pointer events carry the same
// clientX/clientY/pointerId fields use-gesture reads — so bridging the
// return type here is a deliberate, single, well-contained cast rather
// than scattering `as any` across every puzzle component that binds a
// gesture to a mesh.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MeshGestureBind<TArgs extends readonly unknown[]> = (...args: TArgs) => any;

export function useSwipeGesture<TArgs extends readonly unknown[] = []>(
  onSwipe: (dir: Dir, ...args: TArgs) => void,
  options?: SwipeOptions
): MeshGestureBind<TArgs> {
  const threshold = options?.threshold ?? 26;
  const enabled = options?.enabled ?? true;

  const bind = useDrag(
    (state) => {
      const [mx, my] = state.movement;
      if (!state.last || !enabled) return;
      if (Math.abs(mx) < threshold && Math.abs(my) < threshold) return;
      const dir: Dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'E' : 'W') : my > 0 ? 'S' : 'N';
      onSwipe(dir, ...(state.args as unknown as TArgs));
    },
    { filterTaps: true }
  );

  return bind as unknown as MeshGestureBind<TArgs>;
}

/** Continuous angular drag around a fixed pivot — used by Gear Mechanism to
 *  spin the driver gear like a dial. Reports incremental radians per frame
 *  rather than an absolute angle, so the caller owns its own accumulated
 *  rotation state. */
export function useAngularDragGesture(
  onDeltaAngle: (deltaRad: number) => void,
  options?: { enabled?: boolean }
): MeshGestureBind<[]> {
  const enabled = options?.enabled ?? true;
  const bind = useDrag(
    (state) => {
      if (!state.active || !enabled) return;
      const [dx] = state.delta;
      onDeltaAngle(dx * 0.012);
    },
    { filterTaps: true }
  );
  return bind as unknown as MeshGestureBind<[]>;
}
