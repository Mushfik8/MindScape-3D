/**
 * Generic breadth-first search over an arbitrary puzzle state space.
 *
 * Both the Sliding Block puzzle (move a rectangular block along its axis
 * until it hits something) and the Gravity puzzle (slide a ball in a
 * direction until it hits a wall) are "discrete move, deterministic
 * outcome" puzzles — exactly the shape BFS is good at. Sharing one solver:
 *  - lets the procedural generator *verify* a puzzle is solvable before
 *    handing it to the player (reject/retry if not),
 *  - powers the Hint System by re-running BFS from the player's current
 *    state and returning the first move of the shortest remaining solution,
 *  - measures true solution length, which sets fair star-rating par values.
 *
 * It's intentionally generic (state + move-generator + goal test + a
 * serializer for the visited-set) rather than baked into either puzzle.
 */

export interface BfsMove<S, M> {
  move: M;
  nextState: S;
}

export interface BfsResult<M> {
  solvable: boolean;
  /** Full move sequence from the given start state to a goal state. */
  path: M[];
}

export function bfsSolve<S, M>(
  start: S,
  isGoal: (state: S) => boolean,
  expand: (state: S) => BfsMove<S, M>[],
  serialize: (state: S) => string,
  maxVisited = 50000
): BfsResult<M> {
  if (isGoal(start)) return { solvable: true, path: [] };

  const startKey = serialize(start);
  const visited = new Set<string>([startKey]);
  const queue: { state: S; path: M[] }[] = [{ state: start, path: [] }];
  let head = 0;

  while (head < queue.length) {
    const { state, path } = queue[head++];

    for (const { move, nextState } of expand(state)) {
      const key = serialize(nextState);
      if (visited.has(key)) continue;
      visited.add(key);

      const nextPath = [...path, move];
      if (isGoal(nextState)) {
        return { solvable: true, path: nextPath };
      }

      queue.push({ state: nextState, path: nextPath });
      if (visited.size > maxVisited) {
        return { solvable: false, path: [] };
      }
    }
  }

  return { solvable: false, path: [] };
}
