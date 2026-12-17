import { useEffect, useRef, useState, useCallback } from 'react';
import { sfx } from '../utils/sound';

interface DesertSprintProps {
  highScore: number;
  onGameOver: (score: number) => void;
}

interface Obstacle {
  x: number;
  kind: 'cactus-small' | 'cactus-tall' | 'cactus-double' | 'ptero';
  yOffset: number;
  w: number;
  h: number;
}

const W = 720;
const H = 400;
const GROUND_Y = 330;

export function DesertSprintGame({ highScore, onGameOver }: DesertSprintProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const stRef = useRef({
    dinoY: 0,
    dinoVy: 0,
    ducking: false,
    speed: 330,
    distance: 0,
    spawnTimer: 1.0,
    obstacles: [] as Obstacle[],
    groundX: 0,
  });

  const start = useCallback(() => {
    stRef.current = {
      dinoY: 0,
      dinoVy: 0,
      ducking: false,
      speed: 340,
      distance: 0,
      spawnTimer: 0.9,
      obstacles: [],
      groundX: 0,
    };
    setScore(0);
    setPhase('playing');
    sfx.click();
  }, []);

  const jump = useCallback(() => {
    if (phaseRef.current === 'ready' || phaseRef.current === 'gameover') {
      start();
      return;
    }
    const st = stRef.current;
    if (st.dinoY <= 1) {
      st.dinoVy = 610;
      st.ducking = false;
      sfx.jump();
    }
  }, [start]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        jump();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        stRef.current.ducking = true;
        if (stRef.current.dinoY > 5) stRef.current.dinoVy = -700;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        stRef.current.ducking = false;
      }
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [jump]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let sync = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stRef.current;

      if (phaseRef.current === 'playing') {
        st.speed = Math.min(680, 340 + st.distance * 0.14);
        st.distance += st.speed * dt * 0.045;
        st.groundX = (st.groundX + st.speed * dt) % 48;

        if (st.dinoY > 0 || st.dinoVy > 0) {
          st.dinoY += st.dinoVy * dt;
          st.dinoVy -= 1780 * dt;
          if (st.dinoY <= 0) {
            st.dinoY = 0;
            st.dinoVy = 0;
          }
        }

        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0) {
          const r = Math.random();
          if (r < 0.32) {
            st.obstacles.push({ x: W + 30, kind: 'cactus-small', yOffset: 0, w: 22, h: 42 });
          } else if (r < 0.62) {
            st.obstacles.push({ x: W + 30, kind: 'cactus-tall', yOffset: 0, w: 26, h: 58 });
          } else if (r < 0.82) {
            st.obstacles.push({ x: W + 30, kind: 'cactus-double', yOffset: 0, w: 46, h: 48 });
          } else {
            const high = Math.random() < 0.6;
            st.obstacles.push({
              x: W + 30,
              kind: 'ptero',
              yOffset: high ? 42 : 12,
              w: 44,
              h: 24,
            });
          }
          st.spawnTimer = Math.max(0.65, 1.45 - st.speed / 800) + Math.random() * 0.5;
        }

        for (const o of st.obstacles) {
          o.x -= st.speed * dt;
        }
        st.obstacles = st.obstacles.filter((o) => o.x > -80);

        // Collision box for dino
        const dH = st.ducking && st.dinoY < 5 ? 28 : 50;
        const dW = st.ducking && st.dinoY < 5 ? 46 : 32;
        const dX = 88;
        const dTop = GROUND_Y - st.dinoY - dH;

        for (const o of st.obstacles) {
          const oTop = GROUND_Y - o.yOffset - o.h;
          if (
            dX + dW - 6 > o.x + 4 &&
            dX + 6 < o.x + o.w - 4 &&
            dTop + dH - 4 > oTop + 4 &&
            dTop + 4 < oTop + o.h - 4
          ) {
            sfx.hit();
            const finalScore = Math.floor(st.distance);
            setScore(finalScore);
            setPhase('gameover');
            onGameOver(finalScore);
            break;
          }
        }

        sync += dt;
        if (sync > 0.08) {
          sync = 0;
          setScore(Math.floor(st.distance));
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Twilight desert gradient
          const nightMix = Math.min(1, (Math.floor(st.distance / 300) % 2));
          const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
          sky.addColorStop(0, nightMix ? '#090D16' : '#1E293B');
          sky.addColorStop(0.65, nightMix ? '#1E1B4B' : '#7C2D12');
          sky.addColorStop(1, nightMix ? '#312E81' : '#D97706');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, W, GROUND_Y);

          // Moon / Sun
          ctx.fillStyle = '#FDE68A';
          ctx.beginPath();
          ctx.arc(580, 78, 22, 0, Math.PI * 2);
          ctx.fill();

          // Desert Ground
          ctx.fillStyle = '#291D16';
          ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
          ctx.fillStyle = '#D97706';
          ctx.fillRect(0, GROUND_Y, W, 3);

          // Ground pebbles
          ctx.fillStyle = '#78350F';
          for (let x = -st.groundX; x < W; x += 48) {
            ctx.fillRect(x, GROUND_Y + 14, 14, 3);
            ctx.fillRect(x + 24, GROUND_Y + 28, 8, 3);
          }

          // Obstacles
          for (const o of st.obstacles) {
            const top = GROUND_Y - o.yOffset - o.h;
            if (o.kind === 'ptero') {
              const wingUp = Math.sin(now * 0.015) > 0;
              ctx.fillStyle = '#F59E0B';
              ctx.fillRect(o.x, top + 8, o.w, 10);
              ctx.beginPath();
              ctx.moveTo(o.x + 12, top + 10);
              ctx.lineTo(o.x + 24, wingUp ? top - 10 : top + 24);
              ctx.lineTo(o.x + 30, top + 10);
              ctx.fill();
            } else {
              ctx.fillStyle = '#10B981';
              if (o.kind === 'cactus-double') {
                ctx.fillRect(o.x + 4, top + 6, 14, o.h - 6);
                ctx.fillRect(o.x + 26, top, 14, o.h);
                ctx.fillRect(o.x, top + 18, 6, 14);
                ctx.fillRect(o.x + 40, top + 14, 6, 14);
              } else {
                ctx.fillRect(o.x + 6, top, o.w - 12, o.h);
                ctx.fillRect(o.x, top + 14, 8, 16);
                ctx.fillRect(o.x + o.w - 8, top + 10, 8, 16);
              }
            }
          }

          // Dino
          const duck = st.ducking && st.dinoY < 5;
          const dH = duck ? 28 : 50;
          const dW = duck ? 46 : 32;
          const dTop = GROUND_Y - st.dinoY - dH;
          const legSwing = phaseRef.current === 'playing' && st.dinoY <= 1 ? Math.sin(now * 0.025) * 5 : 0;

          ctx.fillStyle = '#2DD4BF';
          ctx.beginPath();
          ctx.roundRect(88, dTop, dW, dH - 10, 6);
          ctx.fill();

          // Dino head
          ctx.fillRect(88 + dW - 14, dTop - (duck ? 2 : 10), 20, 16);
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(88 + dW + 1, dTop - (duck ? -1 : 7), 3, 3);

          // Legs
          ctx.fillStyle = '#14B8A6';
          ctx.fillRect(94 + legSwing, GROUND_Y - st.dinoY - 12, 6, 12);
          ctx.fillRect(108 - legSwing, GROUND_Y - st.dinoY - 12, 6, 12);
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onGameOver]);

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full max-w-[720px] flex items-center justify-between px-4 py-2.5 bg-[#111827] border border-white/10 rounded-t-xl text-sm tabular-nums">
        <div className="flex items-center gap-5">
          <div>
            <span className="text-slate-400 mr-1.5">Distance</span>
            <span className="font-mono font-bold text-white">{score} m</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Best</span>
            <span className="font-mono font-bold text-amber-400">{Math.max(highScore, score)} m</span>
          </div>
        </div>
        <span className="text-xs text-slate-400">Space to Jump · Down to Duck</span>
      </div>

      <div
        onClick={jump}
        className="relative w-full max-w-[720px] aspect-[720/400] bg-[#1E293B] border-x border-b border-white/10 rounded-b-xl overflow-hidden select-none cursor-pointer"
      >
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-bold text-white mb-2">Dino Desert Sprint</h3>
            <p className="text-sm text-slate-200 mb-5">Jump over saguaro cacti and duck beneath flying pterodactyls.</p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                start();
              }}
              className="px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Start Sprint
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center"
          >
            <p className="text-xs font-medium text-amber-400 mb-1">Sprint Complete</p>
            <h3 className="font-display text-3xl font-bold text-white mb-2 tabular-nums">{score} m</h3>
            <p className="text-sm text-slate-300 mb-5 tabular-nums">Best: {Math.max(highScore, score)} m</p>
            <button
              type="button"
              onClick={start}
              className="px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      <div className="mt-3 flex gap-3 sm:hidden w-full max-w-[320px]">
        <button
          type="button"
          onTouchStart={() => {
            stRef.current.ducking = true;
          }}
          onTouchEnd={() => {
            stRef.current.ducking = false;
          }}
          className="flex-1 py-3 rounded-lg bg-slate-800 border border-white/10 text-sm font-semibold text-white"
        >
          Hold to Duck
        </button>
        <button
          type="button"
          onClick={jump}
          className="flex-1 py-3 rounded-lg bg-amber-400 text-sm font-semibold text-slate-950"
        >
          Jump
        </button>
      </div>
    </div>
  );
}
