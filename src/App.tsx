import { useEffect, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Route,
  BarChart3,
  Mountain,
  Square,
  Eraser,
  Navigation,
  Flag,
} from 'lucide-react';
import {
  CellType,
  Coord,
  PathAlgorithm,
  generateRecursiveMaze,
  runPathfinding,
} from './algorithms/pathfinding';
import { SortAlgorithm, SortStep, generateSortSteps } from './algorithms/sorting';

const ROWS = 21;
const COLS = 37;
const DEFAULT_START: Coord = { r: 10, c: 5 };
const DEFAULT_END: Coord = { r: 10, c: 31 };

type BrushTool = 'wall' | 'weight' | 'erase' | 'start' | 'end';

function createEmptyGrid(start: Coord, end: Coord): CellType[][] {
  const g: CellType[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => 'empty' as CellType)
  );
  g[start.r][start.c] = 'start';
  g[end.r][end.c] = 'end';
  return g;
}

function randomBars(count = 44): number[] {
  return Array.from({ length: count }, () => 8 + Math.floor(Math.random() * 92));
}

export default function App() {
  const [tab, setTab] = useState<'path' | 'sort'>('path');
  const [soundOn, setSoundOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Pathfinding state
  const [start, setStart] = useState<Coord>(DEFAULT_START);
  const [end, setEnd] = useState<Coord>(DEFAULT_END);
  const [grid, setGrid] = useState<CellType[][]>(() =>
    createEmptyGrid(DEFAULT_START, DEFAULT_END)
  );
  const [pathAlgo, setPathAlgo] = useState<PathAlgorithm>('astar');
  const [brush, setBrush] = useState<BrushTool>('wall');
  const [speed, setSpeed] = useState<number>(18);
  const [mouseDown, setMouseDown] = useState(false);
  const [visitedSet, setVisitedSet] = useState<Set<string>>(new Set());
  const [pathSet, setPathSet] = useState<Set<string>>(new Set());
  const [isRunningPath, setIsRunningPath] = useState(false);
  const [stats, setStats] = useState({ visited: 0, pathLen: 0, cost: 0, ms: 0 });
  const timersRef = useRef<number[]>([]);

  // Sorting state
  const [sortAlgo, setSortAlgo] = useState<SortAlgorithm>('quick');
  const [bars, setBars] = useState<number[]>(() => randomBars(44));
  const [sortFrame, setSortFrame] = useState<SortStep | null>(null);
  const [isSorting, setIsSorting] = useState(false);
  const [sortSpeed, setSortSpeed] = useState<number>(20);
  const sortTimerRef = useRef<number | null>(null);

  const playTone = (freq: number, duration = 0.04) => {
    if (!soundOn) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio errors
    }
  };

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setIsRunningPath(false);
  };

  useEffect(() => {
    return () => {
      clearTimers();
      if (sortTimerRef.current) window.clearTimeout(sortTimerRef.current);
    };
  }, []);

  const clearPathVisuals = () => {
    clearTimers();
    setVisitedSet(new Set());
    setPathSet(new Set());
    setStats({ visited: 0, pathLen: 0, cost: 0, ms: 0 });
  };

  const applyBrush = (r: number, c: number) => {
    if (isRunningPath) return;
    setGrid((prev) => {
      const next = prev.map((row) => [...row]);
      if (brush === 'start') {
        if (r === end.r && c === end.c) return prev;
        next[start.r][start.c] = 'empty';
        next[r][c] = 'start';
        setStart({ r, c });
      } else if (brush === 'end') {
        if (r === start.r && c === start.c) return prev;
        next[end.r][end.c] = 'empty';
        next[r][c] = 'end';
        setEnd({ r, c });
      } else {
        if ((r === start.r && c === start.c) || (r === end.r && c === end.c)) return prev;
        next[r][c] = brush === 'erase' ? 'empty' : brush;
      }
      return next;
    });
  };

  const visualizePath = () => {
    clearPathVisuals();
    setIsRunningPath(true);
    const result = runPathfinding(grid, start, end, pathAlgo);
    setStats({
      visited: result.visitedOrder.length,
      pathLen: result.shortestPath.length,
      cost: result.totalCost,
      ms: result.elapsedMs,
    });

    const delay = Math.max(4, 52 - speed);
    result.visitedOrder.forEach((node, idx) => {
      const id = window.setTimeout(() => {
        setVisitedSet((prev) => {
          const next = new Set(prev);
          next.add(`${node.r},${node.c}`);
          return next;
        });
        if (idx % 4 === 0) playTone(220 + (node.c / COLS) * 420, 0.03);
      }, idx * delay);
      timersRef.current.push(id);
    });

    const pathStartDelay = result.visitedOrder.length * delay + 40;
    result.shortestPath.forEach((node, idx) => {
      const id = window.setTimeout(() => {
        setPathSet((prev) => {
          const next = new Set(prev);
          next.add(`${node.r},${node.c}`);
          return next;
        });
        playTone(440 + idx * 14, 0.05);
      }, pathStartDelay + idx * 24);
      timersRef.current.push(id);
    });

    const doneId = window.setTimeout(
      () => setIsRunningPath(false),
      pathStartDelay + result.shortestPath.length * 24 + 50
    );
    timersRef.current.push(doneId);
  };

  const handleGenerateMaze = () => {
    clearPathVisuals();
    setGrid(generateRecursiveMaze(ROWS, COLS, start, end));
  };

  const handleResetGrid = () => {
    clearPathVisuals();
    setStart(DEFAULT_START);
    setEnd(DEFAULT_END);
    setGrid(createEmptyGrid(DEFAULT_START, DEFAULT_END));
  };

  // Sorting handlers
  const stopSorting = () => {
    if (sortTimerRef.current) window.clearTimeout(sortTimerRef.current);
    setIsSorting(false);
  };

  const handleShuffleBars = () => {
    stopSorting();
    setSortFrame(null);
    setBars(randomBars(44));
  };

  const handleRunSort = () => {
    stopSorting();
    const steps = generateSortSteps(bars, sortAlgo);
    setIsSorting(true);
    let idx = 0;

    const tick = () => {
      if (idx >= steps.length) {
        setIsSorting(false);
        if (steps.length > 0) setBars(steps[steps.length - 1].array);
        return;
      }
      const step = steps[idx++];
      setSortFrame(step);
      if (step.swapping.length > 0) {
        const val = step.array[step.swapping[0]] ?? 50;
        playTone(180 + val * 6, 0.03);
      }
      sortTimerRef.current = window.setTimeout(tick, Math.max(4, 65 - sortSpeed * 1.4));
    };
    tick();
  };

  const activeBars = sortFrame?.array ?? bars;

  return (
    <div
      className="min-h-screen bg-slate-950 text-slate-100 flex flex-col"
      onMouseUp={() => setMouseDown(false)}
    >
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/70 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
              <Route className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight leading-none">Pathfinder Studio</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Interactive Graph Pathfinding &amp; Sorting Algorithm Visualizer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-800/80 p-1 rounded-lg flex gap-1 border border-slate-700/60">
              <button
                onClick={() => setTab('path')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                  tab === 'path'
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Route className="w-3.5 h-3.5" /> Pathfinding
              </button>
              <button
                onClick={() => setTab('sort')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                  tab === 'sort'
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" /> Sorting
              </button>
            </div>

            <button
              onClick={() => setSoundOn((s) => !s)}
              className={`p-2 rounded-lg border transition cursor-pointer ${
                soundOn
                  ? 'bg-sky-500/20 border-sky-500/50 text-sky-300'
                  : 'bg-slate-800/70 border-slate-700 text-slate-400 hover:text-white'
              }`}
              title="Toggle Web Audio Sonification"
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5 flex flex-col gap-4">
        {tab === 'path' ? (
          <>
            {/* Controls Bar */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={pathAlgo}
                  onChange={(e) => setPathAlgo(e.target.value as PathAlgorithm)}
                  className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:border-sky-400"
                >
                  <option value="astar">A* Search (Heuristic + Weighted)</option>
                  <option value="dijkstra">Dijkstra (Shortest Weighted)</option>
                  <option value="greedy">Greedy Best-First</option>
                  <option value="bfs">Breadth-First Search (BFS)</option>
                  <option value="dfs">Depth-First Search (DFS)</option>
                </select>

                <button
                  onClick={visualizePath}
                  disabled={isRunningPath}
                  className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-sm flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" /> Visualize
                </button>

                <button
                  onClick={handleGenerateMaze}
                  disabled={isRunningPath}
                  className="px-3 py-2 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-200 text-sm font-medium flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" /> Maze
                </button>

                <button
                  onClick={handleResetGrid}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Reset
                </button>
              </div>

              {/* Brush tools */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'wall', label: 'Wall', icon: Square },
                    { id: 'weight', label: 'Mud (5x)', icon: Mountain },
                    { id: 'start', label: 'Start', icon: Navigation },
                    { id: 'end', label: 'Target', icon: Flag },
                    { id: 'erase', label: 'Erase', icon: Eraser },
                  ] as const
                ).map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.id}
                      onClick={() => setBrush(tool.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition cursor-pointer ${
                        brush === tool.id
                          ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                          : 'bg-slate-800/60 border-slate-700/70 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {tool.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Speed</span>
                <input
                  type="range"
                  min={5}
                  max={48}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-24 accent-sky-400"
                />
              </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Nodes Visited', value: stats.visited, accent: 'text-sky-400' },
                { label: 'Path Length', value: stats.pathLen, accent: 'text-amber-400' },
                { label: 'Total Path Cost', value: stats.cost, accent: 'text-emerald-400' },
                { label: 'Compute Time', value: `${stats.ms} ms`, accent: 'text-indigo-400' },
              ].map((m) => (
                <div
                  key={m.label}
                  className="bg-slate-900/70 border border-slate-800/90 rounded-xl px-4 py-2.5 flex items-center justify-between"
                >
                  <span className="text-xs text-slate-400">{m.label}</span>
                  <span className={`font-mono font-bold text-base ${m.accent}`}>{m.value}</span>
                </div>
              ))}
            </div>

            {/* Grid */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-3 overflow-x-auto select-none">
              <div
                className="grid mx-auto"
                style={{
                  gridTemplateColumns: `repeat(${COLS}, minmax(18px, 1fr))`,
                  gap: '2px',
                  minWidth: '720px',
                }}
              >
                {grid.map((row, r) =>
                  row.map((cell, c) => {
                    const key = `${r},${c}`;
                    const isVisited = visitedSet.has(key);
                    const isPath = pathSet.has(key);

                    let bg = 'bg-slate-950/90 hover:bg-slate-800';
                    if (cell === 'start') bg = 'bg-emerald-500 shadow-md shadow-emerald-500/40';
                    else if (cell === 'end') bg = 'bg-rose-500 shadow-md shadow-rose-500/40';
                    else if (cell === 'wall') bg = 'bg-slate-600';
                    else if (isPath) bg = 'bg-amber-400 cell-path shadow-sm shadow-amber-400/50';
                    else if (cell === 'weight' && isVisited) bg = 'bg-purple-500/80 cell-visited';
                    else if (cell === 'weight') bg = 'bg-purple-900/70 border border-purple-500/40';
                    else if (isVisited) bg = 'bg-sky-500/75 cell-visited';

                    return (
                      <div
                        key={key}
                        onMouseDown={() => {
                          setMouseDown(true);
                          applyBrush(r, c);
                        }}
                        onMouseEnter={() => {
                          if (mouseDown) applyBrush(r, c);
                        }}
                        className={`aspect-square rounded-[3px] transition-colors cursor-pointer ${bg}`}
                      />
                    );
                  })
                )}
              </div>
            </div>
          </>
        ) : (
          /* Sorting Tab */
          <div className="flex flex-col gap-4">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={sortAlgo}
                  onChange={(e) => setSortAlgo(e.target.value as SortAlgorithm)}
                  className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none focus:border-sky-400"
                >
                  <option value="quick">Quick Sort — O(n log n)</option>
                  <option value="merge">Merge Sort — O(n log n)</option>
                  <option value="heap">Heap Sort — O(n log n)</option>
                  <option value="bubble">Bubble Sort — O(n²)</option>
                </select>

                <button
                  onClick={handleRunSort}
                  disabled={isSorting}
                  className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-sm flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" /> Sort
                </button>

                <button
                  onClick={handleShuffleBars}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Shuffle
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Speed</span>
                <input
                  type="range"
                  min={5}
                  max={44}
                  value={sortSpeed}
                  onChange={(e) => setSortSpeed(Number(e.target.value))}
                  className="w-28 accent-sky-400"
                />
              </div>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 h-[420px] flex items-end gap-1">
              {activeBars.map((val, idx) => {
                const isComparing = sortFrame?.comparing.includes(idx);
                const isSwapping = sortFrame?.swapping.includes(idx);
                const isSorted = sortFrame?.sorted.includes(idx);

                let color = 'bg-sky-500/80';
                if (isSwapping) color = 'bg-rose-500';
                else if (isComparing) color = 'bg-amber-400';
                else if (isSorted) color = 'bg-emerald-400';

                return (
                  <div
                    key={idx}
                    style={{ height: `${val}%` }}
                    className={`flex-1 rounded-t-sm transition-all duration-75 ${color}`}
                  />
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
