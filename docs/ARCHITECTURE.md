# Architecture

## The core abstraction: every puzzle is the same shape

`src/game/puzzles/types.ts` defines one contract every puzzle component implements:

```ts
interface PuzzleComponentProps<TConfig> {
  config: TConfig;
  onMoves: (moves: number) => void;
  onSolved: () => void;
  hintToken: number;   // incremented each time the Hint button is tapped
  quality: GraphicsQuality;
}
```

`PuzzleScreen` doesn't know or care whether it's rendering a cube or a gear train — it hands over a level's `config` and three callbacks, and reads back moves/solved/hint requests. This is what makes "add an 11th mechanic" a two-file, one-registry-entry change (see `docs/ADDING_CONTENT.md`) instead of a rewrite.

Each puzzle folder splits cleanly into:

- **`logic.ts`** — pure functions only: config type, procedural generator, solved-check. Zero React, zero Three.js rendering (Cube Rotation and Hidden Path import `three` for vector/quaternion *math*, not rendering). Fully unit-testable in isolation.
- **`<Name>Puzzle.tsx`** — the R3F component: reads `config`, owns its own local interaction state, renders the 3D scene fragment, calls the three callbacks.

## Shared engines, not copy-pasted logic

Four puzzle types share two simulation engines rather than each re-implementing similar rules:

- **`utils/beamSimulation.ts`** — traces a light beam through a grid of mirrors/splitters/receivers. Used by both **Laser Reflection** (rotate fixed mirrors) and **Mirror** (place limited mirrors from a tray, with splitters forking the beam).
- **`utils/flowSimulation.ts`** + **`utils/pathBuilder.ts`** — floods outward from a source through cells whose open sides line up. Used by both **Pipe Connection** (rotate pieces) and **Circuit** (rotate pieces *and* flip switches).
- **`utils/bfsSolve.ts`** — a generic breadth-first search over an arbitrary state space (state + move-generator + goal test + serializer). Used by **Gravity** and **Sliding Block** for two things at once: rejecting unsolvable procedural layouts at generation time, and powering the Hint System (re-run BFS from the *current* state, hint the first move of the shortest remaining solution).

## Procedural generation: build-then-scramble, and BFS-validate-then-retry

Two different, deliberate strategies show up depending on whether a puzzle's solvability is trivial or not:

1. **Solvable by construction** (Cube Rotation, Color Match, Gear Mechanism, Hidden Path, and the connection puzzles Laser/Pipe/Circuit/Mirror): the generator builds a *known-good solution first* (a real path from source to sink, a real turn sequence), remembers it, then scrambles it (rotate pieces away from solved, flip switches off). Since the un-scrambled state is provably solvable and every scramble step is reversible, the result is guaranteed solvable without ever running a solver.
2. **Solvable by verification** (Gravity, Sliding Block): random layouts are *not* trivially guaranteed solvable (a wall might seal off the goal entirely), so the generator places obstacles, runs `bfsSolve`, and rejects/retries with a new seed if the layout is unsolvable or the solution length doesn't fit the requested difficulty. A hand-verified fallback layout (see the retry loop's final branch) makes the generator total even for a pathological run of bad seeds.

Every generator takes `(difficulty, seed)` and is fully deterministic — the same pair always produces the same puzzle. That determinism is what makes Daily Challenge ("everyone gets today's puzzle") and the 500-puzzle framework ("chapter 47 looks the same next month") both work without a server.

## The "500 puzzle framework," concretely

`game/puzzles/levels/manifest.ts`'s `buildLevelManifest(targetCount)` is a real, callable function, not documentation: it starts from the 20 curated levels in `handcrafted.ts`, then cycles through all 10 mechanics filling every remaining chapter (one of each mechanic per chapter, difficulty ramping every 3 chapters, capped at 5) until it reaches `targetCount`. Call it with `500` and you get 500 levels; the World Map currently requests 60 for a snappy first load. Raising that number is a one-line change — see `docs/ADDING_CONTENT.md`.

## Performance decisions, and why

- **No real-time shadow maps.** `Primitives3D.tsx`'s `SoftShadow` is a flat circle with a custom two-uniform shader (`uColor`, `uOpacity`) doing a `smoothstep` radial falloff — no texture, no shadow-casting light, no per-object shadow map cost. Reads as "soft ambient shadow" for a fraction of the GPU cost on a mid-range Android GPU.
- **`PerformanceMonitor` (a real drei feature) drives adaptive quality.** `SceneCanvas.tsx` wires `onDecline` to actually downgrade `GraphicsQuality` (high → medium → low), which caps `dpr`, disables antialiasing, and — in `SceneEnvironment.tsx` — skips `EffectComposer`/Bloom entirely on `low` rather than just turning it down (the composer itself carries a fixed per-frame cost regardless of effect intensity).
- **Object pooling, actually used.** `ParticleBurst` uses a fixed-capacity `InstancedMesh` plus `RingSlotAllocator` (`utils/objectPool.ts`) so celebratory bursts (every tap that matters, every star, every win) never allocate a new `Object3D` — rapid-fire bursts just recycle the oldest slots.
- **One WebGL context at a time.** `App.tsx` only ever mounts one of {Main Menu, World Map, Puzzle Screen}'s `<SceneCanvas>` — never two simultaneously — since a second live context is a common source of dropped frames/context-loss on Android WebViews.
- **Code-split puzzles.** Every puzzle component is `React.lazy`-loaded via the registry; a player's device only ever downloads the mechanics they've actually launched.

## State layout

Four Zustand stores, split by lifetime and persistence:

| Store | Persisted? | Holds |
|---|---|---|
| `playerStore` | ✅ (`localStorage`, via `SaveSystem`) | coins, XP, per-level records, achievement progress, daily-login streak |
| `settingsStore` | ✅ | audio/haptics toggles, graphics quality |
| `gameStore` | ❌ | screen navigation stack, active mode/level |
| `puzzleRuntimeStore` | ❌ | the current attempt's timer/moves/hints — reset every puzzle |

`SaveSystem.ts`'s `LocalStorageAdapter` implements the exact `{getItem, setItem, removeItem}` shape Zustand's `persist` middleware expects for its `storage` option. `RemoteSaveAdapter` in the same file implements the identical interface against a hypothetical backend — swapping cloud save in later is a one-line change at the `persist(...)` call site, not a rewrite, because both adapters satisfy the same contract.

## Navigation: a stack, not a single field

`gameStore.screenStack` is a `Screen[]`, not a single `currentScreen`. This is what lets the Android hardware/gesture back button (wired in `App.tsx` via `@capacitor/app`) pop one level of navigation instead of exiting the app outright — and why `advanceLevel` (used by "Next Puzzle") deliberately does *not* push onto the stack the way `startCampaignLevel` (entering fresh from the map) does: without that distinction, tapping "Next" repeatedly would require one back-button press per level played to actually leave gameplay.
