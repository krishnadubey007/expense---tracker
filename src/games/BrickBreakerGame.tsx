import { useEffect, useRef, useState, useCallback } from 'react';
import { sfx } from '../utils/sound';

interface BrickBreakerProps {
  highScore: number;
  onGameOver: (score: number) => void;
}

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  color: string;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  stuck: boolean;
}

interface Drop {
  x: number;
  y: number;
  kind: 'wide' | 'multiball';
}

const W = 720;
const H = 460;
const ROW_COLORS = ['#F87171', '#FB923C', '#FBBF24', '#34D399', '#38BDF8'];

function buildBricks(level: number): Brick[] {
  const bricks: Brick[] = [];
  const cols = 10;
  const rows = Math.min(6, 4 + Math.floor((level - 1) / 2));
  const pad = 8;
  const bw = (W - 64 - pad * (cols - 1)) / cols;
  const bh = 22;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (level % 2 === 0 && (r + c) % 5 === 0) continue;
      bricks.push({
        x: 32 + c * (bw + pad),
        y: 52 + r * (bh + pad),
        w: bw,
        h: bh,
        hp: r === 0 && level > 1 ? 2 : 1,
        color: ROW_COLORS[r % ROW_COLORS.length],
      });
    }
  }
  return bricks;
}

export function BrickBreakerGame({ highScore, onGameOver }: BrickBreakerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1 });
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const stRef = useRef({
    paddleX: W / 2,
    paddleW: 112,
    wideTimer: 0,
    balls: [{ x: W / 2, y: H - 46, vx: 210, vy: -320, stuck: true }] as Ball[],
    bricks: buildBricks(1),
    drops: [] as Drop[],
    score: 0,
    lives: 3,
    level: 1,
    keys: { left: false, right: false },
  });

  const startGame = useCallback(() => {
    stRef.current = {
      paddleX: W / 2,
      paddleW: 112,
      wideTimer: 0,
      balls: [{ x: W / 2, y: H - 46, vx: 210, vy: -330, stuck: false }],
      bricks: buildBricks(1),
      drops: [],
      score: 0,
      lives: 3,
      level: 1,
      keys: { left: false, right: false },
    };
    setHud({ score: 0, lives: 3, level: 1 });
    setPhase('playing');
    sfx.click();
  }, []);

  const launchStuck = useCallback(() => {
    for (const b of stRef.current.balls) {
      if (b.stuck) {
        b.stuck = false;
        b.vy = -340;
        b.vx = (Math.random() - 0.5) * 220;
        sfx.paddle();
      }
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        stRef.current.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        stRef.current.keys.right = true;
      } else if (e.key === ' ') {
        e.preventDefault();
        if (phaseRef.current === 'ready' || phaseRef.current === 'gameover') startGame();
        else launchStuck();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') stRef.current.keys.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') stRef.current.keys.right = false;
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startGame, launchStuck]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const st = stRef.current;

      if (phaseRef.current === 'playing') {
        if (st.keys.left) st.paddleX -= 520 * dt;
        if (st.keys.right) st.paddleX += 520 * dt;

        if (st.wideTimer > 0) {
          st.wideTimer = Math.max(0, st.wideTimer - dt);
          st.paddleW = st.wideTimer > 0 ? 156 : 112;
        }
        st.paddleX = Math.max(st.paddleW / 2 + 8, Math.min(W - st.paddleW / 2 - 8, st.paddleX));

        for (const b of st.balls) {
          if (b.stuck) {
            b.x = st.paddleX;
            b.y = H - 46;
            continue;
          }
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          if (b.x < 8) {
            b.x = 8;
            b.vx = Math.abs(b.vx);
            sfx.lane();
          } else if (b.x > W - 8) {
            b.x = W - 8;
            b.vx = -Math.abs(b.vx);
            sfx.lane();
          }
          if (b.y < 8) {
            b.y = 8;
            b.vy = Math.abs(b.vy);
            sfx.lane();
          }

          // Paddle collision
          const py = H - 34;
          if (
            b.vy > 0 &&
            b.y + 8 >= py &&
            b.y - 8 <= py + 14 &&
            b.x >= st.paddleX - st.paddleW / 2 - 6 &&
            b.x <= st.paddleX + st.paddleW / 2 + 6
          ) {
            const rel = (b.x - st.paddleX) / (st.paddleW / 2);
            const speed = Math.min(540, Math.hypot(b.vx, b.vy) * 1.015);
            const angle = rel * 1.1;
            b.vx = Math.sin(angle) * speed;
            b.vy = -Math.cos(angle) * speed;
            b.y = py - 9;
            sfx.paddle();
          }

          // Brick collision
          for (const br of st.bricks) {
            if (br.hp <= 0) continue;
            if (
              b.x + 7 > br.x &&
              b.x - 7 < br.x + br.w &&
              b.y + 7 > br.y &&
              b.y - 7 < br.y + br.h
            ) {
              br.hp -= 1;
              const overlapX = Math.min(b.x + 7 - br.x, br.x + br.w - (b.x - 7));
              const overlapY = Math.min(b.y + 7 - br.y, br.y + br.h - (b.y - 7));
              if (overlapX < overlapY) b.vx = -b.vx;
              else b.vy = -b.vy;

              if (br.hp <= 0) {
                st.score += 20;
                sfx.brick();
                if (Math.random() < 0.16) {
                  st.drops.push({
                    x: br.x + br.w / 2,
                    y: br.y + br.h / 2,
                    kind: Math.random() < 0.5 ? 'wide' : 'multiball',
                  });
                }
              } else {
                st.score += 10;
                sfx.paddle();
              }
              setHud({ score: st.score, lives: st.lives, level: st.level });
              break;
            }
          }
        }

        st.bricks = st.bricks.filter((br) => br.hp > 0);
        st.balls = st.balls.filter((b) => b.y < H + 20);

        // Powerup drops
        for (const d of st.drops) {
          d.y += 150 * dt;
          if (
            d.y >= H - 40 &&
            d.y <= H - 16 &&
            Math.abs(d.x - st.paddleX) <= st.paddleW / 2 + 10
          ) {
            d.y = H + 100;
            sfx.powerup();
            if (d.kind === 'wide') {
              st.wideTimer = 10;
            } else if (st.balls.length < 5) {
              const ref = st.balls[0];
              if (ref) {
                st.balls.push({ x: ref.x, y: ref.y, vx: -ref.vx || 180, vy: -330, stuck: false });
              }
            }
          }
        }
        st.drops = st.drops.filter((d) => d.y < H + 30);

        // Level clear
        if (st.bricks.length === 0) {
          st.level += 1;
          st.bricks = buildBricks(st.level);
          st.balls = [{ x: st.paddleX, y: H - 46, vx: 200, vy: -350, stuck: true }];
          sfx.win();
          setHud({ score: st.score, lives: st.lives, level: st.level });
        }

        // Lost all balls
        if (st.balls.length === 0) {
          st.lives -= 1;
          sfx.hit();
          if (st.lives <= 0) {
            setHud({ score: st.score, lives: 0, level: st.level });
            setPhase('gameover');
            onGameOver(st.score);
          } else {
            st.balls = [{ x: st.paddleX, y: H - 46, vx: 210, vy: -330, stuck: true }];
            setHud({ score: st.score, lives: st.lives, level: st.level });
          }
        }
      }

      // Render
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#0B101B';
          ctx.fillRect(0, 0, W, H);

          // Grid backdrop
          ctx.strokeStyle = 'rgba(255,255,255,0.035)';
          ctx.lineWidth = 1;
          for (let x = 0; x < W; x += 36) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, H);
            ctx.stroke();
          }
          for (let y = 0; y < H; y += 36) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
            ctx.stroke();
          }

          // Bricks
          for (const br of st.bricks) {
            ctx.fillStyle = br.color;
            ctx.beginPath();
            ctx.roundRect(br.x, br.y, br.w, br.h, 4);
            ctx.fill();
            if (br.hp > 1) {
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 2;
              ctx.stroke();
            }
          }

          // Drops
          for (const d of st.drops) {
            ctx.fillStyle = d.kind === 'wide' ? '#38BDF8' : '#34D399';
            ctx.beginPath();
            ctx.roundRect(d.x - 14, d.y - 9, 28, 18, 6);
            ctx.fill();
            ctx.fillStyle = '#0F172A';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(d.kind === 'wide' ? 'W' : '2X', d.x, d.y);
          }

          // Paddle
          ctx.fillStyle = '#E2E8F0';
          ctx.beginPath();
          ctx.roundRect(st.paddleX - st.paddleW / 2, H - 34, st.paddleW, 14, 7);
          ctx.fill();
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(st.paddleX - st.paddleW / 2 + 12, H - 34, st.paddleW - 24, 4);

          // Balls
          for (const b of st.balls) {
            ctx.fillStyle = '#FBBF24';
            ctx.beginPath();
            ctx.arc(b.x, b.y, 7.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onGameOver]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    stRef.current.paddleX = relX;
  };

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full max-w-[720px] flex items-center justify-between px-4 py-2.5 bg-[#111827] border border-white/10 rounded-t-xl text-sm tabular-nums">
        <div className="flex items-center gap-5">
          <div>
            <span className="text-slate-400 mr-1.5">Score</span>
            <span className="font-mono font-bold text-white">{hud.score}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Level</span>
            <span className="font-mono font-bold text-emerald-400">{hud.level}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Lives</span>
            <span className="font-mono font-bold text-rose-400">{hud.lives}</span>
          </div>
        </div>
        <div className="text-xs text-slate-400">
          Best: <span className="text-amber-400 font-mono">{Math.max(highScore, hud.score)}</span>
        </div>
      </div>

      <div className="relative w-full max-w-[720px] aspect-[720/460] bg-[#0B101B] border-x border-b border-white/10 rounded-b-xl overflow-hidden select-none touch-none">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerMove={handlePointerMove}
          onClick={launchStuck}
          className="w-full h-full block cursor-crosshair"
        />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-bold text-white mb-2">Brick Breaker Pro</h3>
            <p className="text-sm text-slate-300 mb-5">Move your paddle with mouse, touch, or arrow keys. Catch W & 2X drops.</p>
            <button
              type="button"
              onClick={startGame}
              className="px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Start Game
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-medium text-amber-400 mb-1">Game Over</p>
            <h3 className="font-display text-3xl font-bold text-white mb-2 tabular-nums">Score: {hud.score}</h3>
            <p className="text-sm text-slate-300 mb-5 tabular-nums">
              Reached Level {hud.level} · Best: {Math.max(highScore, hud.score)}
            </p>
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
    </div>
  );
}
