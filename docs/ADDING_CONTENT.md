# Adding content

## Adding more campaign levels

The fastest path is exactly what `handcrafted.ts` already does for half its entries — call the mechanic's own generator with a seed you like:

```ts
// src/game/puzzles/levels/handcrafted.ts
import { generatePipeConnectionConfig } from '../pipeConnection/logic';

{
  id: 'c3-01',
  puzzleType: 'pipe-connection',
  chapter: 3,
  indexInChapter: 1,
  title: 'Your Level Title',
  difficulty: 2,
  parTimeSeconds: 24,
  parMoves: 4,
  rewardCoins: 30,
  rewardXP: 22,
  source: 'handcrafted',
  config: generatePipeConnectionConfig(2, 555001) // pick any seed; every seed is solvable
}
```

Every generator is solvable for *any* seed (see `docs/ARCHITECTURE.md`'s "build-then-scramble" vs "BFS-validate" section) — there's no such thing as a bad seed, only ones that happen to produce a puzzle you like more or less. Try a few seed values, eyeball the result by playing it, keep the one that feels right.

To hand-place a fully custom layout instead (as the Cube Rotation/Color Match/Gravity tutorial levels do), just write the `config` object literal directly — TypeScript will tell you immediately if a field is missing or malformed, since `config`'s type is inferred from `puzzleType`... actually it isn't narrowed automatically in `handcrafted.ts` (the array is typed `LevelDefinition[]`, which uses `config: unknown`), so double-check your object against that mechanic's `logic.ts` interface (e.g. `GravityConfig`) as you write it. If you want a truly custom grid puzzle (Pipe/Circuit/Laser/Mirror), hand-verify solvability yourself the way the two hand-authored Gravity levels' comments do — trace the moves before shipping it.

## Scaling toward the full 500

Nothing to build — `buildLevelManifest(targetCount)` in `manifest.ts` already generates as many levels as you ask for. To surface more of them in the World Map, raise the constant in `WorldMapScreen.tsx`:

```ts
const LOADED_LEVEL_COUNT = 60; // raise to 500 for the full framework
```

Generation is pure data computation (simple grid loops), not rendering — even the full 500 computes well under a frame's worth of time.

## Adding an 11th puzzle mechanic

1. **Scaffold the folder**: `src/game/puzzles/yourMechanic/{logic.ts, YourMechanicPuzzle.tsx}`. Copy whichever existing mechanic is closest in shape (grid-based → Pipe Connection; drag-based → Gravity; something bespoke → Hidden Path) as your starting template.
2. **`logic.ts`** exports at minimum:
   - A `YourMechanicConfig` interface (whatever data your puzzle needs).
   - `generateYourMechanicConfig(difficulty: Difficulty, seed: number): YourMechanicConfig`.
   - `isYourMechanicSolved(config, state): boolean` (or fold the check into the component if state is simple enough to track with a ref/small state object).
3. **`YourMechanicPuzzle.tsx`** implements `PuzzleComponentProps<YourMechanicConfig>` (see `game/puzzles/types.ts`) — receives `config`, calls `onMoves`/`onSolved`, reacts to `hintToken` changes. Use `SoftShadow`/`ParticleBurst`/`FloatingBob` from `components/canvas/Primitives3D.tsx` for consistent visual language, and `gridToWorld` from `game/puzzles/utils/grid.ts` if it's grid-based.
4. **Register it** — one entry in `game/puzzles/registry.tsx`:
   ```ts
   'your-mechanic': {
     type: 'your-mechanic',
     label: 'Your Mechanic',
     shortDescription: '...',
     icon: '🔷',
     Component: registryComponent(() => import('./yourMechanic/YourMechanicPuzzle')),
     generate: generateYourMechanicConfig
   }
   ```
5. **Add the id** to `PuzzleType` and `ALL_PUZZLE_TYPES` in `src/types/index.ts`.

That's it — the level manifest, Endless Mode, Rush Mode, the Hint System's coin economy, and the World Map all pick up the new mechanic automatically because they all iterate `ALL_PUZZLE_TYPES` / read through the registry rather than hardcoding the ten that exist today.

## Adding an achievement

One entry in `ACHIEVEMENTS` (`game/systems/AchievementSystem.ts`):

```ts
{ id: 'my-achievement', title: '...', description: '...', icon: '🎯', target: 50, statKey: 'levelsCompleted', rewardCoins: 100 }
```

`statKey` must be one of the keys `PlayerStatsSnapshot` already tracks (see the same file) — if you need to track something new, add a field to `PlayerData` in `playerStore.ts`, include it in `buildStatsSnapshot`, and update it wherever the relevant event happens.
