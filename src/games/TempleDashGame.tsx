import { useEffect, useRef, useState, useCallback } from 'react';
import { sfx } from '../utils/sound';

interface TempleDashProps {
  highScore: number;
  onGameOver: (score: number) => void;
}

type ObstacleKind = 'hurdle' | 'arch' | 'pillar';
type ItemKind = 'coin' | 'magnet' | 'shield';

interface Entity {
  id: number;
  type: 'obstacle' | 'item';
  kind: ObstacleKind | ItemKind;
  lane: number; // -1, 0, 1
  z: number; // 1.0 (horizon) -> 0.0 (camera)
  collected?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

const W = 720;
const H = 460;
const HORIZON_Y = 148;
const PLAYER_Z = 0.1;

function project(lane: number, z: number) {
  const depth = Math.max(0.02, z);
  const t = 1 - depth; // 0 at horizon, 1 at camera
  const persp = Math.pow(t, 1.55);
  const y = HORIZON_Y + persp * (H - HORIZON_Y + 18);
  const trackHalfWidth = 34 + persp * 225;
  const laneWidth = (trackHalfWidth * 2) / 3;
  const x = W / 2 + lane * laneWidth;
  const scale = 0.18 + persp * 1.15;
  return { x, y, scale, trackHalfWidth, laneWidth };
}

export function TempleDashGame({ highScore, onGameOver }: TempleDashProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'paused' | 'gameover'>('ready');
  const [hud, setHud] = useState({ score: 0, coins: 0, shield: false, magnet: 0 });
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const gameRef = useRef({
    lane: 0,
    visualLane: 0,
    jumpY: 0,
    jumpVy: 0,
    slideTimer: 0,
    speed: 0.48,
    distance: 0,
    coins: 0,
    shield: false,
    magnetTimer: 0,
    spawnTimer: 0,
    tileOffset: 0,
    entities: [] as Entity[],
    particles: [] as Particle[],
    nextId: 1,
    shake: 0,
  });

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const resetAndStart = useCallback(() => {
    gameRef.current = {
      lane: 0,
      visualLane: 0,
      jumpY: 0,
      jumpVy: 0,
      slideTimer: 0,
      speed: 0.5,
      distance: 0,
      coins: 0,
      shield: false,
      magnetTimer: 0,
      spawnTimer: 0.4,
      tileOffset: 0,
      entities: [],
      particles: [],
      nextId: 1,
      shake: 0,
    };
    setHud({ score: 0, coins: 0, shield: false, magnet: 0 });
    setPhase('playing');
    sfx.click();
  }, []);

  const moveLane = useCallback((dir: -1 | 1) => {
    if (phaseRef.current !== 'playing') return;
    const g = gameRef.current;
    const target = Math.max(-1, Math.min(1, g.lane + dir));
    if (target !== g.lane) {
      g.lane = target;
      sfx.lane();
    }
  }, []);

  const triggerJump = useCallback(() => {
    if (phaseRef.current === 'ready' || phaseRef.current === 'gameover') {
      resetAndStart();
      return;
    }
    if (phaseRef.current !== 'playing') return;
    const g = gameRef.current;
    if (g.jumpY <= 1) {
      g.jumpVy = 540;
      g.slideTimer = 0;
      sfx.jump();
    }
  }, [resetAndStart]);

  const triggerSlide = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    const g = gameRef.current;
    if (g.jumpY > 15) {
      g.jumpVy = -700;
    }
    g.slideTimer = 0.65;
    sfx.slide();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLane(-1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveLane(1);
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') triggerJump();
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') triggerSlide();
      else if (e.key === 'p' || e.key === 'P') {
        setPhase((p) => (p === 'playing' ? 'paused' : p === 'paused' ? 'playing' : p));
      }
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveLane, triggerJump, triggerSlide]);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let hudSync = 0;

    const addBurst = (x: number, y: number, color: string, count = 10) => {
      const g = gameRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 140;
        g.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          life: 0.45 + Math.random() * 0.25,
          color,
          size: 2.5 + Math.random() * 3.5,
        });
      }
    };

    const spawnWave = () => {
      const g = gameRef.current;
      const lanes = [-1, 0, 1];
      const pattern = Math.random();

      if (pattern < 0.55) {
        // 1 or 2 obstacles + coin trail in safe lane
        const obsCount = Math.random() < 0.42 && g.distance > 120 ? 2 : 1;
        const shuffled = [...lanes].sort(() => Math.random() - 0.5);
        const obsLanes = shuffled.slice(0, obsCount);
        const safeLane = shuffled[obsCount];

        for (const l of obsLanes) {
          const r = Math.random();
          const kind: ObstacleKind = r < 0.4 ? 'hurdle' : r < 0.72 ? 'arch' : 'pillar';
          g.entities.push({
            id: g.nextId++,
            type: 'obstacle',
            kind,
            lane: l,
            z: 1.0,
          });
        }

        // Coin arc in safe lane
        for (let i = 0; i < 3; i++) {
          g.entities.push({
            id: g.nextId++,
            type: 'item',
            kind: 'coin',
            lane: safeLane,
            z: 1.0 + i * 0.06,
          });
        }
      } else if (pattern < 0.85) {
        // Long coin line + maybe powerup
        const coinLane = lanes[Math.floor(Math.random() * 3)];
        for (let i = 0; i < 4; i++) {
          g.entities.push({
            id: g.nextId++,
            type: 'item',
            kind: 'coin',
            lane: coinLane,
            z: 1.0 + i * 0.055,
          });
        }
        if (Math.random() < 0.18) {
          const other = lanes.find((l) => l !== coinLane) ?? 0;
          g.entities.push({
            id: g.nextId++,
            type: 'item',
            kind: Math.random() < 0.5 ? 'shield' : 'magnet',
            lane: other,
            z: 1.04,
          });
        }
      } else {
        // Jumping hurdle with coin above or double pillar
        const l1 = lanes[Math.floor(Math.random() * 3)];
        g.entities.push({ id: g.nextId++, type: 'obstacle', kind: 'hurdle', lane: l1, z: 1.0 });
        g.entities.push({ id: g.nextId++, type: 'item', kind: 'coin', lane: l1, z: 1.0 });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = gameRef.current;

      if (phaseRef.current === 'playing') {
        g.speed = Math.min(1.18, 0.5 + g.distance * 0.00032);
        g.distance += g.speed * dt * 36;
        g.tileOffset = (g.tileOffset + g.speed * dt * 1.4) % 0.125;
        g.visualLane += (g.lane - g.visualLane) * Math.min(1, dt * 16);

        if (g.jumpY > 0 || g.jumpVy > 0) {
          g.jumpY += g.jumpVy * dt;
          g.jumpVy -= 1520 * dt;
          if (g.jumpY <= 0) {
            g.jumpY = 0;
            g.jumpVy = 0;
          }
        }

        if (g.slideTimer > 0) g.slideTimer = Math.max(0, g.slideTimer - dt);
        if (g.magnetTimer > 0) g.magnetTimer = Math.max(0, g.magnetTimer - dt);
        if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 28);

        g.spawnTimer -= dt * (g.speed / 0.5);
        if (g.spawnTimer <= 0) {
          spawnWave();
          g.spawnTimer = 0.72 + Math.random() * 0.32;
        }

        const playerProj = project(g.visualLane, PLAYER_Z);

        for (const ent of g.entities) {
          if (ent.collected) continue;
          ent.z -= g.speed * dt * 0.92;

          // Magnet pull for coins
          if (ent.type === 'item' && ent.kind === 'coin' && g.magnetTimer > 0 && ent.z < 0.45 && ent.z > 0.04) {
            ent.lane += (g.visualLane - ent.lane) * Math.min(1, dt * 10);
          }

          // Check collision near player Z
          if (Math.abs(ent.z - PLAYER_Z) < 0.048 && Math.abs(ent.lane - g.visualLane) < 0.44) {
            const p = project(ent.lane, ent.z);
            if (ent.type === 'item') {
              ent.collected = true;
              if (ent.kind === 'coin') {
                g.coins += 1;
                sfx.coin();
                addBurst(p.x, p.y - 24 * p.scale, '#FBBF24', 7);
              } else if (ent.kind === 'shield') {
                g.shield = true;
                sfx.powerup();
                addBurst(p.x, p.y - 24 * p.scale, '#38BDF8', 14);
              } else if (ent.kind === 'magnet') {
                g.magnetTimer = 7;
                sfx.powerup();
                addBurst(p.x, p.y - 24 * p.scale, '#34D399', 14);
              }
            } else {
              // Obstacle collision checks
              let hit = true;
              if (ent.kind === 'hurdle' && g.jumpY > 42) hit = false;
              if (ent.kind === 'arch' && g.slideTimer > 0.05) hit = false;

              if (hit) {
                if (g.shield) {
                  g.shield = false;
                  ent.collected = true;
                  g.shake = 10;
                  sfx.hit();
                  addBurst(playerProj.x, playerProj.y - 35, '#38BDF8', 18);
                } else {
                  sfx.hit();
                  g.shake = 14;
                  addBurst(playerProj.x, playerProj.y - 35, '#F87171', 22);
                  const totalScore = Math.floor(g.distance) + g.coins * 15;
                  setHud({
                    score: totalScore,
                    coins: g.coins,
                    shield: g.shield,
                    magnet: Math.ceil(g.magnetTimer),
                  });
                  setPhase('gameover');
                  onGameOver(totalScore);
                }
              }
            }
          }
        }

        g.entities = g.entities.filter((e) => !e.collected && e.z > -0.05);

        hudSync += dt;
        if (hudSync > 0.08) {
          hudSync = 0;
          setHud({
            score: Math.floor(g.distance) + g.coins * 15,
            coins: g.coins,
            shield: g.shield,
            magnet: Math.ceil(g.magnetTimer),
          });
        }
      } else if (phaseRef.current === 'ready') {
        g.tileOffset = (g.tileOffset + 0.35 * dt) % 0.125;
      }

      // Particles update
      for (const pt of g.particles) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
        pt.life -= dt;
      }
      g.particles = g.particles.filter((p) => p.life > 0);

      // Render
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          if (g.shake > 0) {
            ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
          }

          // Sky Gradient
          const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
          sky.addColorStop(0, '#0F172A');
          sky.addColorStop(0.55, '#1E293B');
          sky.addColorStop(1, '#78350F');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, W, HORIZON_Y + 4);

          // Distant Jungle Temple Silhouette
          ctx.fillStyle = '#090D16';
          ctx.beginPath();
          ctx.moveTo(0, HORIZON_Y);
          ctx.lineTo(130, 88);
          ctx.lineTo(205, 118);
          ctx.lineTo(310, 74);
          ctx.lineTo(360, 46);
          ctx.lineTo(410, 74);
          ctx.lineTo(525, 112);
          ctx.lineTo(615, 80);
          ctx.lineTo(W, HORIZON_Y);
          ctx.closePath();
          ctx.fill();

          // Warm horizon glow
          const sunGlow = ctx.createRadialGradient(W / 2, HORIZON_Y, 10, W / 2, HORIZON_Y, 210);
          sunGlow.addColorStop(0, 'rgba(245, 158, 11, 0.38)');
          sunGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = sunGlow;
          ctx.fillRect(0, 20, W, HORIZON_Y);

          // Jungle floor sides
          const groundGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, H);
          groundGrad.addColorStop(0, '#062019');
          groundGrad.addColorStop(1, '#04120F');
          ctx.fillStyle = groundGrad;
          ctx.fillRect(0, HORIZON_Y, W, H - HORIZON_Y);

          // Stone Temple Causeway Trapezoid
          const topP = project(0, 1);
          const botP = project(0, 0);
          const roadGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, H);
          roadGrad.addColorStop(0, '#292524');
          roadGrad.addColorStop(0.5, '#44403C');
          roadGrad.addColorStop(1, '#57534E');
          ctx.fillStyle = roadGrad;
          ctx.beginPath();
          ctx.moveTo(W / 2 - topP.trackHalfWidth, HORIZON_Y);
          ctx.lineTo(W / 2 + topP.trackHalfWidth, HORIZON_Y);
          ctx.lineTo(W / 2 + botP.trackHalfWidth, H);
          ctx.lineTo(W / 2 - botP.trackHalfWidth, H);
          ctx.closePath();
          ctx.fill();

          // Stone Borders / Curbs
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(W / 2 - topP.trackHalfWidth, HORIZON_Y);
          ctx.lineTo(W / 2 - botP.trackHalfWidth, H);
          ctx.moveTo(W / 2 + topP.trackHalfWidth, HORIZON_Y);
          ctx.lineTo(W / 2 + botP.trackHalfWidth, H);
          ctx.stroke();

          // Lane Dividers
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 2;
          for (const laneEdge of [-0.5, 0.5]) {
            const pTop = project(laneEdge, 1);
            const pBot = project(laneEdge, 0);
            ctx.beginPath();
            ctx.moveTo(pTop.x, HORIZON_Y);
            ctx.lineTo(pBot.x, H);
            ctx.stroke();
          }

          // Moving Stone Slab Stripes + Side Torches
          for (let i = 0; i < 8; i++) {
            const z = 1 - ((i * 0.125 + g.tileOffset) % 1);
            const p = project(0, z);
            ctx.strokeStyle = 'rgba(0,0,0,0.28)';
            ctx.lineWidth = Math.max(1, 2.5 * p.scale);
            ctx.beginPath();
            ctx.moveTo(W / 2 - p.trackHalfWidth, p.y);
            ctx.lineTo(W / 2 + p.trackHalfWidth, p.y);
            ctx.stroke();

            // Side torches every 2nd slab
            if (i % 2 === 0 && z > 0.04) {
              for (const side of [-1, 1]) {
                const tx = W / 2 + side * (p.trackHalfWidth + 16 * p.scale);
                const th = 36 * p.scale;
                ctx.fillStyle = '#292524';
                ctx.fillRect(tx - 3 * p.scale, p.y - th, 6 * p.scale, th);
                ctx.fillStyle = '#F59E0B';
                ctx.beginPath();
                ctx.arc(tx, p.y - th - 4 * p.scale, 5.5 * p.scale, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }

          // Sort entities far-to-near
          const sorted = [...g.entities].sort((a, b) => b.z - a.z);
          for (const ent of sorted) {
            if (ent.z < 0.01 || ent.z > 1.08) continue;
            const p = project(ent.lane, ent.z);
            const s = p.scale;

            if (ent.type === 'item') {
              const bob = Math.sin(now * 0.008 + ent.id) * 5 * s;
              const cy = p.y - 24 * s + bob;
              if (ent.kind === 'coin') {
                ctx.fillStyle = '#F59E0B';
                ctx.beginPath();
                ctx.ellipse(p.x, cy, 11 * s, 12 * s, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FEF3C7';
                ctx.lineWidth = Math.max(1, 2 * s);
                ctx.stroke();
              } else if (ent.kind === 'shield') {
                ctx.fillStyle = '#0EA5E9';
                ctx.beginPath();
                ctx.arc(p.x, cy, 14 * s, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#E0F2FE';
                ctx.lineWidth = Math.max(1.5, 2.5 * s);
                ctx.stroke();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = `bold ${Math.round(13 * s)}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('S', p.x, cy);
              } else if (ent.kind === 'magnet') {
                ctx.fillStyle = '#10B981';
                ctx.beginPath();
                ctx.arc(p.x, cy, 14 * s, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#D1FAE5';
                ctx.lineWidth = Math.max(1.5, 2.5 * s);
                ctx.stroke();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = `bold ${Math.round(13 * s)}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('M', p.x, cy);
              }
            } else {
              // Obstacles
              const ow = p.laneWidth * 0.72;
              if (ent.kind === 'hurdle') {
                // Low spiked wooden/stone barricade
                const oh = 28 * s;
                ctx.fillStyle = '#9A3412';
                ctx.fillRect(p.x - ow / 2, p.y - oh, ow, oh);
                ctx.fillStyle = '#F59E0B';
                ctx.fillRect(p.x - ow / 2, p.y - oh, ow, 5 * s);
              } else if (ent.kind === 'arch') {
                // Overhead stone arch beam - slide under!
                const postW = 10 * s;
                const archTop = p.y - 78 * s;
                const gapY = p.y - 34 * s;
                ctx.fillStyle = '#44403C';
                ctx.fillRect(p.x - ow / 2, archTop, postW, 78 * s);
                ctx.fillRect(p.x + ow / 2 - postW, archTop, postW, 78 * s);
                ctx.fillStyle = '#DC2626';
                ctx.fillRect(p.x - ow / 2, archTop, ow, gapY - archTop);
                ctx.fillStyle = '#FCA5A5';
                ctx.fillRect(p.x - ow / 2, gapY - 5 * s, ow, 5 * s);
              } else {
                // Tall solid stone pillar - dodge left/right!
                const ph = 86 * s;
                ctx.fillStyle = '#334155';
                ctx.fillRect(p.x - ow * 0.36, p.y - ph, ow * 0.72, ph);
                ctx.fillStyle = '#64748B';
                ctx.fillRect(p.x - ow * 0.36, p.y - ph, ow * 0.18, ph);
                ctx.fillStyle = '#F59E0B';
                ctx.fillRect(p.x - ow * 0.38, p.y - ph, ow * 0.76, 8 * s);
              }
            }
          }

          // Render Player Runner
          const pp = project(g.visualLane, PLAYER_Z);
          const py = pp.y - g.jumpY * 0.85;
          const sliding = g.slideTimer > 0;
          const runSwing = phaseRef.current === 'playing' ? Math.sin(now * 0.018) : 0;

          // Shadow on track
          const shadowScale = Math.max(0.4, 1 - g.jumpY / 180);
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.beginPath();
          ctx.ellipse(pp.x, pp.y + 2, 22 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
          ctx.fill();

          if (g.shield) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(pp.x, py - (sliding ? 18 : 34), 38, 0, Math.PI * 2);
            ctx.stroke();
          }

          if (sliding) {
            // Crouched sliding pose
            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.roundRect(pp.x - 18, py - 24, 36, 20, 8);
            ctx.fill();
            ctx.fillStyle = '#FDE68A';
            ctx.beginPath();
            ctx.arc(pp.x, py - 26, 10, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Legs
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pp.x - 6, py - 24);
            ctx.lineTo(pp.x - 8 + runSwing * 6, py - 2);
            ctx.moveTo(pp.x + 6, py - 24);
            ctx.lineTo(pp.x + 8 - runSwing * 6, py - 2);
            ctx.stroke();

            // Torso Jacket
            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.roundRect(pp.x - 13, py - 52, 26, 30, 6);
            ctx.fill();

            // Scarf flutter
            ctx.strokeStyle = '#EF4444';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(pp.x, py - 50);
            ctx.lineTo(pp.x - 12 + runSwing * 8, py - 42);
            ctx.stroke();

            // Head
            ctx.fillStyle = '#FDE68A';
            ctx.beginPath();
            ctx.arc(pp.x, py - 62, 11, 0, Math.PI * 2);
            ctx.fill();
          }

          // Particles
          for (const pt of g.particles) {
            ctx.globalAlpha = Math.max(0, pt.life * 2);
            ctx.fillStyle = pt.color;
            ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
          }
          ctx.globalAlpha = 1;

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onGameOver]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) {
      triggerJump();
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) {
      moveLane(dx > 0 ? 1 : -1);
    } else {
      if (dy < 0) triggerJump();
      else triggerSlide();
    }
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Compact HUD */}
      <div className="w-full max-w-[720px] flex items-center justify-between px-4 py-2.5 bg-[#111827] border border-white/10 rounded-t-xl text-sm">
        <div className="flex items-center gap-5 tabular-nums">
          <div>
            <span className="text-slate-400 mr-1.5">Score</span>
            <span className="font-mono font-bold text-white">{hud.score.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Coins</span>
            <span className="font-mono font-bold text-amber-400">{hud.coins}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Best</span>
            <span className="font-mono font-bold text-slate-200">
              {Math.max(highScore, hud.score).toLocaleString()}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs font-medium">
          {hud.shield && <span className="text-sky-400">Shield Active</span>}
          {hud.magnet > 0 && <span className="text-emerald-400 tabular-nums">Magnet {hud.magnet}s</span>}
          {phase === 'playing' && (
            <button
              type="button"
              onClick={() => setPhase('paused')}
              className="px-2.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer"
            >
              Pause
            </button>
          )}
        </div>
      </div>

      {/* Canvas Container */}
      <div
        className="relative w-full max-w-[720px] aspect-[720/460] bg-[#090D16] border-x border-b border-white/10 rounded-b-xl overflow-hidden select-none touch-none"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" />

        {phase === 'ready' && (
          <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-3xl font-bold text-white mb-2">Temple Dash</h3>
            <p className="text-sm text-slate-300 max-w-sm mb-6">
              Switch lanes with Left/Right, jump over spiked barriers, and slide under red flame arches.
            </p>
            <button
              type="button"
              onClick={resetAndStart}
              className="px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition-transform active:scale-95 cursor-pointer"
            >
              Start Run
            </button>
          </div>
        )}

        {phase === 'paused' && (
          <div className="absolute inset-0 bg-black/65 backdrop-blur-xs flex flex-col items-center justify-center gap-4">
            <h3 className="font-display text-2xl font-bold text-white">Paused</h3>
            <button
              type="button"
              onClick={() => setPhase('playing')}
              className="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Resume Run
            </button>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-medium text-amber-400 mb-1">Run Complete</p>
            <h3 className="font-display text-3xl font-bold text-white mb-4 tabular-nums">
              {hud.score.toLocaleString()} pts
            </h3>
            <div className="flex items-center gap-6 text-sm text-slate-300 mb-6 tabular-nums">
              <span>Coins: {hud.coins}</span>
              <span aria-hidden="true">·</span>
              <span>Best: {Math.max(highScore, hud.score).toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={resetAndStart}
              className="px-6 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition-transform active:scale-95 cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Touch Controls for Mobile */}
      <div className="mt-3 grid grid-cols-4 gap-2 w-full max-w-[360px] sm:hidden">
        <button
          type="button"
          onClick={() => moveLane(-1)}
          className="py-3 rounded-lg bg-slate-800 border border-white/10 text-sm font-semibold text-white active:bg-slate-700"
        >
          Left
        </button>
        <button
          type="button"
          onClick={triggerJump}
          className="py-3 rounded-lg bg-amber-400 text-sm font-semibold text-slate-950 active:bg-amber-300"
        >
          Jump
        </button>
        <button
          type="button"
          onClick={triggerSlide}
          className="py-3 rounded-lg bg-slate-800 border border-white/10 text-sm font-semibold text-white active:bg-slate-700"
        >
          Slide
        </button>
        <button
          type="button"
          onClick={() => moveLane(1)}
          className="py-3 rounded-lg bg-slate-800 border border-white/10 text-sm font-semibold text-white active:bg-slate-700"
        >
          Right
        </button>
      </div>
    </div>
  );
}
