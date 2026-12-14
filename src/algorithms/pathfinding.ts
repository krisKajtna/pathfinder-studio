export type CellType = 'empty' | 'wall' | 'weight' | 'start' | 'end';
export type PathAlgorithm = 'astar' | 'dijkstra' | 'bfs' | 'dfs' | 'greedy';

export interface Coord {
  r: number;
  c: number;
}

export interface PathResult {
  visitedOrder: Coord[];
  shortestPath: Coord[];
  totalCost: number;
  elapsedMs: number;
}

const DIRS: [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const keyOf = (r: number, c: number) => `${r},${c}`;

const manhattan = (a: Coord, b: Coord) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c);

export function runPathfinding(
  grid: CellType[][],
  start: Coord,
  end: Coord,
  algorithm: PathAlgorithm
): PathResult {
  const t0 = performance.now();
  const rows = grid.length;
  const cols = grid[0].length;
  const visitedOrder: Coord[] = [];
  const visited = new Set<string>();
  const parent = new Map<string, Coord>();
  const dist = new Map<string, number>();

  const startKey = keyOf(start.r, start.c);
  const endKey = keyOf(end.r, end.c);
  dist.set(startKey, 0);

  let found = false;

  if (algorithm === 'bfs' || algorithm === 'dfs') {
    const frontier: Coord[] = [start];
    visited.add(startKey);

    while (frontier.length > 0) {
      const curr = algorithm === 'bfs' ? frontier.shift()! : frontier.pop()!;
      const ck = keyOf(curr.r, curr.c);
      visitedOrder.push(curr);
      if (ck === endKey) {
        found = true;
        break;
      }

      for (const [dr, dc] of DIRS) {
        const nr = curr.r + dr;
        const nc = curr.c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (grid[nr][nc] === 'wall') continue;
        const nk = keyOf(nr, nc);
        if (!visited.has(nk)) {
          visited.add(nk);
          parent.set(nk, curr);
          dist.set(nk, (dist.get(ck) ?? 0) + (grid[nr][nc] === 'weight' ? 5 : 1));
          frontier.push({ r: nr, c: nc });
        }
      }
    }
  } else {
    // Priority queue (simple sorted array is very fast for ~800 cells)
    const pq: { coord: Coord; score: number }[] = [{ coord: start, score: 0 }];

    while (pq.length > 0) {
      pq.sort((a, b) => a.score - b.score);
      const { coord: curr } = pq.shift()!;
      const ck = keyOf(curr.r, curr.c);
      if (visited.has(ck)) continue;
      visited.add(ck);
      visitedOrder.push(curr);

      if (ck === endKey) {
        found = true;
        break;
      }

      const currDist = dist.get(ck) ?? Infinity;
      for (const [dr, dc] of DIRS) {
        const nr = curr.r + dr;
        const nc = curr.c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        if (grid[nr][nc] === 'wall') continue;
        const nk = keyOf(nr, nc);
        if (visited.has(nk)) continue;

        const stepWeight = grid[nr][nc] === 'weight' ? 5 : 1;
        const tentative = currDist + stepWeight;

        if (tentative < (dist.get(nk) ?? Infinity)) {
          dist.set(nk, tentative);
          parent.set(nk, curr);
          const h = manhattan({ r: nr, c: nc }, end);
          const score =
            algorithm === 'dijkstra'
              ? tentative
              : algorithm === 'greedy'
                ? h
                : tentative + h;
          pq.push({ coord: { r: nr, c: nc }, score });
        }
      }
    }
  }

  const shortestPath: Coord[] = [];
  if (found) {
    let curr: Coord | undefined = end;
    while (curr) {
      shortestPath.unshift(curr);
      const pk = parent.get(keyOf(curr.r, curr.c));
      curr = pk;
    }
  }

  return {
    visitedOrder,
    shortestPath,
    totalCost: found ? (dist.get(endKey) ?? 0) : 0,
    elapsedMs: Number((performance.now() - t0).toFixed(2)),
  };
}

export function generateRecursiveMaze(
  rows: number,
  cols: number,
  start: Coord,
  end: Coord
): CellType[][] {
  const grid: CellType[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => 'wall' as CellType)
  );

  const carve = (r: number, c: number) => {
    grid[r][c] = 'empty';
    const dirs = [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
    ].sort(() => Math.random() - 0.5);

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && grid[nr][nc] === 'wall') {
        grid[r + dr / 2][c + dc / 2] = 'empty';
        carve(nr, nc);
      }
    }
  };

  carve(1, 1);
  // Add a few extra passages so multiple paths exist for Dijkstra/A* comparison
  for (let i = 0; i < Math.floor((rows * cols) / 14); i++) {
    const r = 1 + Math.floor(Math.random() * (rows - 2));
    const c = 1 + Math.floor(Math.random() * (cols - 2));
    grid[r][c] = Math.random() < 0.28 ? 'weight' : 'empty';
  }

  grid[start.r][start.c] = 'start';
  grid[end.r][end.c] = 'end';
  // Ensure neighbors around start and end are open
  for (const [dr, dc] of DIRS) {
    for (const pt of [start, end]) {
      const nr = pt.r + dr;
      const nc = pt.c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 'wall') {
        grid[nr][nc] = 'empty';
      }
    }
  }
  return grid;
}
