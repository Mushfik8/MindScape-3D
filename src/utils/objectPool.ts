/**
 * Generic object pool.
 *
 * Mounting/unmounting React Three Fiber nodes (particles, floating "+10 XP"
 * popups, sparkle bursts) is one of the easiest ways to tank frame rate on a
 * mid-range Android phone — every mount allocates a new Object3D, geometry
 * refs, and triggers a scene-graph re-sort. `ObjectPool` hands out
 * pre-created items and recycles them instead, so celebratory effects (which
 * fire constantly in a puzzle game — every tap, every star, every win) never
 * cause a GC spike.
 *
 * Usage is intentionally framework-agnostic: give it a factory and a reset
 * function, and it works for particle-burst state objects, pooled audio
 * voices, or anything else that's cheap to reuse and expensive to recreate.
 */
export class ObjectPool<T> {
  private pool: T[] = [];
  private active = new Set<T>();
  private factory: () => T;
  private reset: (item: T) => void;
  private maxSize: number;

  constructor(factory: () => T, reset: (item: T) => void, initialSize = 16, maxSize = 256) {
    this.factory = factory;
    this.reset = reset;
    this.maxSize = maxSize;
    for (let i = 0; i < initialSize; i++) {
      this.pool.push(factory());
    }
  }

  acquire(): T {
    const item = this.pool.pop() ?? this.factory();
    this.active.add(item);
    return item;
  }

  release(item: T): void {
    if (!this.active.has(item)) return;
    this.active.delete(item);
    this.reset(item);
    if (this.pool.length < this.maxSize) {
      this.pool.push(item);
    }
  }

  releaseAll(): void {
    for (const item of this.active) {
      this.reset(item);
      if (this.pool.length < this.maxSize) this.pool.push(item);
    }
    this.active.clear();
  }

  get activeCount(): number {
    return this.active.size;
  }
}

/** Fixed-capacity ring buffer, handy for pooled particle-burst slots where
 *  we want a hard cap on simultaneous effects regardless of how fast the
 *  player is tapping. */
export class RingSlotAllocator {
  private nextSlot = 0;
  constructor(private capacity: number) {}

  next(): number {
    const slot = this.nextSlot;
    this.nextSlot = (this.nextSlot + 1) % this.capacity;
    return slot;
  }
}
