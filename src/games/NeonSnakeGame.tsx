import { useEffect, useRef, useState, useCallback } from 'react';
import { sfx } from '../utils/sound';

interface NeonSnakeProps {
  highScore: number;
  onGameOver: (score: number) => void;
}

interface Pt {
  x: number;
  y: number;
}

const GRID = 20;
const CELL = 22;
const SIZE = GRID * CELL;

export function NeonSnakeGame({ highScore, onGameOver }: NeonSnakeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'paused' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [wrapWalls, setWrapWalls] = useState(false);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const wrapRef = useRef(wrapWalls);
  wrapRef.current = wrapWalls;

  const stRef = useRef({
    snake: [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ] as Pt[],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 15, y: 10 },
    bonus: null as (Pt & { ttl: number }) | null,
    score: 0,
    tickMs: 115,
  });

  const spawnFood = (snake: Pt[]): Pt => {
    let pt: Pt;
    do {
      pt = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    } while (snake.some((s) => s.x === pt.x && s.y === pt.y));
    return pt;
  };

  const startGame = useCallback(() => {
    const initSnake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    stRef.current = {
      snake: initSnake,
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: spawnFood(initSnake),
      bonus: null,
      score: 0,
      tickMs: 115,
    };
    setScore(0);
    setPhase('playing');
    sfx.click();
  }, []);

  const setDirection = useCallback((nx: number, ny: number) => {
    const d = stRef.current.dir;
    if (d.x + nx === 0 && d.y + ny === 0) return;
    stRef.current.nextDir = { x: nx, y: ny };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') setDirection(0, -1);
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') setDirection(0, 1);
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') setDirection(-1, 0);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') setDirection(1, 0);
      else if (e.key === ' ') {
        if (phaseRef.current === 'ready' || phaseRef.current === 'gameover') startGame();
        else if (phaseRef.current === 'playing') setPhase('paused');
        else if (phaseRef.current === 'paused') setPhase('playing');
      }
    };
    window.addEventListener('keydown', onKey, { passive: false });
    return () => window.removeEventListener('keydown', onKey);
  }, [setDirection, startGame]);

  useEffect(() => {
    let raf = 0;
    let lastTick = performance.now();

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const st = stRef.current;

      ctx.fillStyle = '#0D131F';
      ctx.fillRect(0, 0, SIZE, SIZE);

      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, 0);
        ctx.lineTo(i * CELL, SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL);
        ctx.lineTo(SIZE, i * CELL);
        ctx.stroke();
      }

      // Apple
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(st.food.x * CELL + CELL / 2, st.food.y * CELL + CELL / 2, CELL * 0.36, 0, Math.PI * 2);
      ctx.fill();

      // Golden bonus
      if (st.bonus) {
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(st.bonus.x * CELL + CELL / 2, st.bonus.y * CELL + CELL / 2, CELL * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Snake
      st.snake.forEach((seg, idx) => {
        ctx.fillStyle = idx === 0 ? '#34D399' : '#10B981';
        const pad = idx === 0 ? 1.5 : 2.5;
        ctx.beginPath();
        ctx.roundRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 5);
        ctx.fill();
      });
    };

    const loop = (now: number) => {
      const st = stRef.current;
      if (phaseRef.current === 'playing' && now - lastTick >= st.tickMs) {
        lastTick = now;
        st.dir = st.nextDir;
        let hx = st.snake[0].x + st.dir.x;
        let hy = st.snake[0].y + st.dir.y;

        if (wrapRef.current) {
          hx = (hx + GRID) % GRID;
          hy = (hy + GRID) % GRID;
        }

        const hitWall = !wrapRef.current && (hx < 0 || hx >= GRID || hy < 0 || hy >= GRID);
        const hitSelf = st.snake.some((s) => s.x === hx && s.y === hy);

        if (hitWall || hitSelf) {
          sfx.hit();
          setPhase('gameover');
          onGameOver(st.score);
        } else {
          const head = { x: hx, y: hy };
          st.snake.unshift(head);

          if (head.x === st.food.x && head.y === st.food.y) {
            st.score += 10;
            st.tickMs = Math.max(68, 115 - Math.floor(st.score / 30) * 4);
            st.food = spawnFood(st.snake);
            sfx.coin();
            if (!st.bonus && Math.random() < 0.25) {
              const bPt = spawnFood(st.snake);
              st.bonus = { ...bPt, ttl: 45 };
            }
            setScore(st.score);
          } else if (st.bonus && head.x === st.bonus.x && head.y === st.bonus.y) {
            st.score += 35;
            st.bonus = null;
            sfx.powerup();
            setScore(st.score);
          } else {
            st.snake.pop();
          }

          if (st.bonus) {
            st.bonus.ttl -= 1;
            if (st.bonus.ttl <= 0) st.bonus = null;
          }
        }
      }

      draw();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onGameOver]);

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full max-w-[440px] flex items-center justify-between px-4 py-2.5 bg-[#111827] border border-white/10 rounded-t-xl text-sm tabular-nums">
        <div className="flex items-center gap-5">
          <div>
            <span className="text-slate-400 mr-1.5">Score</span>
            <span className="font-mono font-bold text-white">{score}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Best</span>
            <span className="font-mono font-bold text-amber-400">{Math.max(highScore, score)}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setWrapWalls((w) => !w)}
          className="text-xs px-2.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer"
        >
          Walls: {wrapWalls ? 'Wrap' : 'Solid'}
        </button>
      </div>

      <div className="relative w-full max-w-[440px] aspect-square bg-[#0D131F] border-x border-b border-white/10 rounded-b-xl overflow-hidden select-none">
        <canvas ref={canvasRef} width={SIZE} height={SIZE} className="w-full h-full block" />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-bold text-white mb-2">Snake Arena</h3>
            <p className="text-sm text-slate-300 mb-5">Collect ruby apples and golden bonus fruit without colliding.</p>
            <button
              type="button"
              onClick={startGame}
              className="px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Start Snake
            </button>
          </div>
        )}

        {phase === 'paused' && (
          <div className="absolute inset-0 bg-black/65 flex flex-col items-center justify-center gap-4">
            <h3 className="font-display text-2xl font-bold text-white">Paused</h3>
            <button
              type="button"
              onClick={() => setPhase('playing')}
              className="px-6 py-2.5 rounded-lg bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Resume
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-medium text-amber-400 mb-1">Run Ended</p>
            <h3 className="font-display text-3xl font-bold text-white mb-2 tabular-nums">Score: {score}</h3>
            <p className="text-sm text-slate-300 mb-5 tabular-nums">Best: {Math.max(highScore, score)}</p>
            <button
              type="button"
              onClick={startGame}
              className="px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Mobile D-Pad */}
      <div className="mt-3 grid grid-cols-3 gap-2 w-48 sm:hidden">
        <div />
        <button
          type="button"
          onClick={() => setDirection(0, -1)}
          className="py-3 rounded-lg bg-slate-800 border border-white/10 text-sm font-semibold text-white"
        >
          Up
        </button>
        <div />
        <button
          type="button"
          onClick={() => setDirection(-1, 0)}
          className="py-3 rounded-lg bg-slate-800 border border-white/10 text-sm font-semibold text-white"
        >
          Left
        </button>
        <button
          type="button"
          onClick={() => setDirection(0, 1)}
          className="py-3 rounded-lg bg-slate-800 border border-white/10 text-sm font-semibold text-white"
        >
          Down
        </button>
        <button
          type="button"
          onClick={() => setDirection(1, 0)}
          className="py-3 rounded-lg bg-slate-800 border border-white/10 text-sm font-semibold text-white"
        >
          Right
        </button>
      </div>
    </div>
  );
}
