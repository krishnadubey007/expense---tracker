import { useEffect, useRef, useState, useCallback } from 'react';
import { sfx } from '../utils/sound';

interface SkyFlapperProps {
  highScore: number;
  onGameOver: (score: number) => void;
}

interface Pillar {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
  hasCoin: boolean;
  coinTaken: boolean;
}

const W = 720;
const H = 460;

export function SkyFlapperGame({ highScore, onGameOver }: SkyFlapperProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const stateRef = useRef({
    birdY: H * 0.45,
    birdVy: 0,
    pillars: [] as Pillar[],
    score: 0,
    spawnX: 0,
    cloudsOffset: 0,
  });

  const startGame = useCallback(() => {
    stateRef.current = {
      birdY: H * 0.45,
      birdVy: -275,
      pillars: [
        { x: 460, gapY: 220, gapH: 138, passed: false, hasCoin: true, coinTaken: false },
        { x: 700, gapY: 185, gapH: 136, passed: false, hasCoin: false, coinTaken: false },
        { x: 940, gapY: 255, gapH: 134, passed: false, hasCoin: true, coinTaken: false },
      ],
      score: 0,
      spawnX: 0,
      cloudsOffset: 0,
    };
    setScore(0);
    setPhase('playing');
    sfx.jump();
  }, []);

  const flap = useCallback(() => {
    if (phaseRef.current === 'ready') {
      startGame();
      return;
    }
    if (phaseRef.current === 'playing') {
      stateRef.current.birdVy = -305;
      sfx.jump();
    }
  }, [startGame]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (phaseRef.current === 'gameover') startGame();
        else flap();
      }
    };
    window.addEventListener('keydown', onKey, { passive: false });
    return () => window.removeEventListener('keydown', onKey);
  }, [flap, startGame]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;

      if (phaseRef.current === 'playing') {
        st.cloudsOffset = (st.cloudsOffset + 40 * dt) % W;
        st.birdVy += 880 * dt;
        st.birdY += st.birdVy * dt;

        const speed = 195 + Math.min(90, st.score * 2);

        for (const p of st.pillars) {
          p.x -= speed * dt;
          if (!p.passed && p.x + 28 < 160) {
            p.passed = true;
            st.score += 1;
            setScore(st.score);
            sfx.lane();
          }
          if (p.hasCoin && !p.coinTaken) {
            const dx = p.x + 28 - 160;
            const dy = p.gapY - st.birdY;
            if (dx * dx + dy * dy < 32 * 32) {
              p.coinTaken = true;
              st.score += 2;
              setScore(st.score);
              sfx.coin();
            }
          }
        }

        if (st.pillars.length && st.pillars[0].x < -70) {
          st.pillars.shift();
          const lastX = st.pillars[st.pillars.length - 1].x;
          st.pillars.push({
            x: lastX + 240,
            gapY: 120 + Math.random() * 210,
            gapH: Math.max(114, 140 - Math.floor(st.score / 5) * 2),
            passed: false,
            hasCoin: Math.random() < 0.55,
            coinTaken: false,
          });
        }

        // Collision check
        let crashed = st.birdY < 16 || st.birdY > H - 36;
        if (!crashed) {
          for (const p of st.pillars) {
            if (160 + 13 > p.x && 160 - 13 < p.x + 56) {
              if (st.birdY - 13 < p.gapY - p.gapH / 2 || st.birdY + 13 > p.gapY + p.gapH / 2) {
                crashed = true;
                break;
              }
            }
          }
        }

        if (crashed) {
          sfx.hit();
          setPhase('gameover');
          onGameOver(st.score);
        }
      } else if (phaseRef.current === 'ready') {
        st.birdY = H * 0.45 + Math.sin(now * 0.005) * 8;
        st.cloudsOffset = (st.cloudsOffset + 25 * dt) % W;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Sunset Sky
          const sky = ctx.createLinearGradient(0, 0, 0, H);
          sky.addColorStop(0, '#0F172A');
          sky.addColorStop(0.55, '#1E293B');
          sky.addColorStop(1, '#92400E');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, W, H);

          // Sun orb
          ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
          ctx.beginPath();
          ctx.arc(540, 120, 62, 0, Math.PI * 2);
          ctx.fill();

          // Soft Clouds
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          for (let i = 0; i < 4; i++) {
            const cx = ((i * 220 - st.cloudsOffset + W * 2) % (W + 160)) - 80;
            ctx.beginPath();
            ctx.roundRect(cx, 80 + (i % 2) * 55, 110, 26, 13);
            ctx.fill();
          }

          // Pillars
          for (const p of st.pillars) {
            const topH = p.gapY - p.gapH / 2;
            const botY = p.gapY + p.gapH / 2;

            ctx.fillStyle = '#065F46';
            ctx.fillRect(p.x, 0, 56, topH);
            ctx.fillRect(p.x, botY, 56, H - botY - 24);

            ctx.fillStyle = '#10B981';
            ctx.fillRect(p.x - 4, topH - 16, 64, 16);
            ctx.fillRect(p.x - 4, botY, 64, 16);

            if (p.hasCoin && !p.coinTaken) {
              ctx.fillStyle = '#FBBF24';
              ctx.beginPath();
              ctx.arc(p.x + 28, p.gapY, 10, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#FEF3C7';
              ctx.lineWidth = 2;
              ctx.stroke();
            }
          }

          // Ground strip
          ctx.fillStyle = '#064E3B';
          ctx.fillRect(0, H - 24, W, 24);
          ctx.fillStyle = '#34D399';
          ctx.fillRect(0, H - 24, W, 3);

          // Bird
          ctx.save();
          ctx.translate(160, st.birdY);
          const rot = Math.max(-0.45, Math.min(0.6, st.birdVy / 520));
          ctx.rotate(rot);

          ctx.fillStyle = '#FBBF24';
          ctx.beginPath();
          ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
          ctx.fill();

          // Wing
          ctx.fillStyle = '#FEF3C7';
          ctx.beginPath();
          ctx.ellipse(-4, 2, 8, 5, -0.3, 0, Math.PI * 2);
          ctx.fill();

          // Eye + Beak
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.arc(7, -4, 2.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.moveTo(15, -2);
          ctx.lineTo(25, 2);
          ctx.lineTo(15, 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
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
            <span className="text-slate-400 mr-1.5">Score</span>
            <span className="font-mono font-bold text-white">{score}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Best</span>
            <span className="font-mono font-bold text-amber-400">{Math.max(highScore, score)}</span>
          </div>
        </div>
        <span className="text-xs text-slate-400">Space or Click to Flap</span>
      </div>

      <div
        onClick={flap}
        className="relative w-full max-w-[720px] aspect-[720/460] bg-[#0F172A] border-x border-b border-white/10 rounded-b-xl overflow-hidden select-none cursor-pointer"
      >
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-bold text-white mb-2">Sky Flapper</h3>
            <p className="text-sm text-slate-200 mb-5">Tap anywhere or press Space to soar through the pillars.</p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                startGame();
              }}
              className="px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Take Flight
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center"
          >
            <p className="text-xs font-medium text-amber-400 mb-1">Flight Ended</p>
            <h3 className="font-display text-3xl font-bold text-white mb-2 tabular-nums">Score: {score}</h3>
            <p className="text-sm text-slate-300 mb-5 tabular-nums">
              Best: {Math.max(highScore, score)}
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
