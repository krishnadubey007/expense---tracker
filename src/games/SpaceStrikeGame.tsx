import { useEffect, useRef, useState, useCallback } from 'react';
import { sfx } from '../utils/sound';

interface SpaceStrikeProps {
  highScore: number;
  onGameOver: (score: number) => void;
}

interface Alien {
  x: number;
  y: number;
  tier: number;
  alive: boolean;
}

interface Bullet {
  x: number;
  y: number;
  vy: number;
  fromPlayer: boolean;
}

const W = 720;
const H = 460;

function spawnWave(wave: number): Alien[] {
  const list: Alien[] = [];
  const rows = Math.min(5, 3 + Math.floor((wave - 1) / 2));
  const cols = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      list.push({
        x: 110 + c * 58,
        y: 54 + r * 40,
        tier: rows - r,
        alive: true,
      });
    }
  }
  return list;
}

export function SpaceStrikeGame({ highScore, onGameOver }: SpaceStrikeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [hud, setHud] = useState({ score: 0, lives: 3, wave: 1 });
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const stRef = useRef({
    shipX: W / 2,
    aliens: spawnWave(1),
    alienDir: 1,
    alienSpeed: 38,
    bullets: [] as Bullet[],
    fireCooldown: 0,
    enemyFireTimer: 0.9,
    score: 0,
    lives: 3,
    wave: 1,
    keys: { left: false, right: false, shoot: false },
    stars: Array.from({ length: 48 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: 1 + Math.random() * 1.8,
    })),
  });

  const startGame = useCallback(() => {
    stRef.current.shipX = W / 2;
    stRef.current.aliens = spawnWave(1);
    stRef.current.alienDir = 1;
    stRef.current.alienSpeed = 42;
    stRef.current.bullets = [];
    stRef.current.fireCooldown = 0;
    stRef.current.enemyFireTimer = 1.0;
    stRef.current.score = 0;
    stRef.current.lives = 3;
    stRef.current.wave = 1;
    setHud({ score: 0, lives: 3, wave: 1 });
    setPhase('playing');
    sfx.click();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') stRef.current.keys.left = true;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') stRef.current.keys.right = true;
      else if (e.key === ' ' || e.key === 'ArrowUp') {
        if (phaseRef.current === 'ready' || phaseRef.current === 'gameover') startGame();
        else stRef.current.keys.shoot = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') stRef.current.keys.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') stRef.current.keys.right = false;
      else if (e.key === ' ' || e.key === 'ArrowUp') stRef.current.keys.shoot = false;
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startGame]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stRef.current;

      if (phaseRef.current === 'playing') {
        if (st.keys.left) st.shipX -= 360 * dt;
        if (st.keys.right) st.shipX += 360 * dt;
        st.shipX = Math.max(28, Math.min(W - 28, st.shipX));

        st.fireCooldown = Math.max(0, st.fireCooldown - dt);
        if (st.keys.shoot && st.fireCooldown <= 0) {
          st.bullets.push({ x: st.shipX - 8, y: H - 52, vy: -520, fromPlayer: true });
          st.bullets.push({ x: st.shipX + 8, y: H - 52, vy: -520, fromPlayer: true });
          st.fireCooldown = 0.24;
          sfx.shoot();
        }

        // Move aliens
        const alive = st.aliens.filter((a) => a.alive);
        let hitEdge = false;
        const speedBoost = 1 + (1 - alive.length / Math.max(1, st.aliens.length)) * 1.4;
        for (const a of alive) {
          a.x += st.alienDir * st.alienSpeed * speedBoost * dt;
          if (a.x < 34 || a.x > W - 34) hitEdge = true;
        }
        if (hitEdge) {
          st.alienDir *= -1;
          for (const a of alive) {
            a.y += 18;
            if (a.y > H - 66) {
              sfx.hit();
              setPhase('gameover');
              onGameOver(st.score);
              break;
            }
          }
        }

        // Enemy fire
        st.enemyFireTimer -= dt;
        if (st.enemyFireTimer <= 0 && alive.length > 0) {
          const shooter = alive[Math.floor(Math.random() * alive.length)];
          st.bullets.push({ x: shooter.x, y: shooter.y + 14, vy: 250 + st.wave * 18, fromPlayer: false });
          st.enemyFireTimer = Math.max(0.35, 1.05 - st.wave * 0.08);
        }

        // Bullets
        for (const b of st.bullets) {
          b.y += b.vy * dt;
          if (b.fromPlayer) {
            for (const a of alive) {
              if (a.alive && Math.abs(b.x - a.x) < 18 && Math.abs(b.y - a.y) < 15) {
                a.alive = false;
                b.y = -100;
                st.score += a.tier * 25;
                sfx.brick();
                setHud({ score: st.score, lives: st.lives, wave: st.wave });
                break;
              }
            }
          } else {
            if (Math.abs(b.x - st.shipX) < 18 && Math.abs(b.y - (H - 36)) < 16) {
              b.y = H + 100;
              st.lives -= 1;
              sfx.hit();
              setHud({ score: st.score, lives: st.lives, wave: st.wave });
              if (st.lives <= 0) {
                setPhase('gameover');
                onGameOver(st.score);
              }
            }
          }
        }

        st.bullets = st.bullets.filter((b) => b.y > -20 && b.y < H + 20);

        if (st.aliens.every((a) => !a.alive)) {
          st.wave += 1;
          st.aliens = spawnWave(st.wave);
          st.alienSpeed = 42 + st.wave * 6;
          st.bullets = [];
          sfx.win();
          setHud({ score: st.score, lives: st.lives, wave: st.wave });
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#070B14';
          ctx.fillRect(0, 0, W, H);

          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          for (const s of st.stars) {
            ctx.fillRect(s.x, s.y, s.s, s.s);
          }

          // Aliens
          for (const a of st.aliens) {
            if (!a.alive) continue;
            ctx.fillStyle = a.tier >= 4 ? '#F43F5E' : a.tier >= 2 ? '#A78BFA' : '#38BDF8';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y - 12);
            ctx.lineTo(a.x + 15, a.y);
            ctx.lineTo(a.x + 10, a.y + 11);
            ctx.lineTo(a.x - 10, a.y + 11);
            ctx.lineTo(a.x - 15, a.y);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#0F172A';
            ctx.fillRect(a.x - 6, a.y - 2, 4, 4);
            ctx.fillRect(a.x + 2, a.y - 2, 4, 4);
          }

          // Player Ship
          ctx.fillStyle = '#E2E8F0';
          ctx.beginPath();
          ctx.moveTo(st.shipX, H - 54);
          ctx.lineTo(st.shipX + 19, H - 24);
          ctx.lineTo(st.shipX, H - 31);
          ctx.lineTo(st.shipX - 19, H - 24);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(st.shipX, H - 36, 4.5, 0, Math.PI * 2);
          ctx.fill();

          // Bullets
          for (const b of st.bullets) {
            ctx.fillStyle = b.fromPlayer ? '#FBBF24' : '#FB7185';
            ctx.fillRect(b.x - 2, b.y - 7, 4, 14);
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
    stRef.current.shipX = ((e.clientX - rect.left) / rect.width) * W;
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
            <span className="text-slate-400 mr-1.5">Wave</span>
            <span className="font-mono font-bold text-sky-400">{hud.wave}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Hull</span>
            <span className="font-mono font-bold text-rose-400">{hud.lives}</span>
          </div>
        </div>
        <span className="text-xs text-slate-400">Best: {Math.max(highScore, hud.score)}</span>
      </div>

      <div className="relative w-full max-w-[720px] aspect-[720/460] bg-[#070B14] border-x border-b border-white/10 rounded-b-xl overflow-hidden select-none touch-none">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerMove={handlePointerMove}
          onPointerDown={() => {
            if (phaseRef.current === 'playing') stRef.current.keys.shoot = true;
          }}
          onPointerUp={() => {
            stRef.current.keys.shoot = false;
          }}
          className="w-full h-full block"
        />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-bold text-white mb-2">Space Invader Strike</h3>
            <p className="text-sm text-slate-300 mb-5">Steer with Arrow keys or drag, hold Space or press to fire plasma bolts.</p>
            <button
              type="button"
              onClick={startGame}
              className="px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Launch Fighter
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-medium text-amber-400 mb-1">Sector Overrun</p>
            <h3 className="font-display text-3xl font-bold text-white mb-2 tabular-nums">Score: {hud.score}</h3>
            <p className="text-sm text-slate-300 mb-5 tabular-nums">
              Wave {hud.wave} · Best: {Math.max(highScore, hud.score)}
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
