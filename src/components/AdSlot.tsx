import { useEffect, useRef, useState } from 'react';
import { Play, Volume2, VolumeX, ExternalLink } from 'lucide-react';
import { GameDefinition } from '../data/games';
import {
  ADSENSE_CLIENT_ID,
  ADSENSE_SLOT_HEADER,
  ensureAdSenseScriptLoaded,
  isAdSenseConfigured,
} from '../config/adsConfig';

interface PreRollAdGateProps {
  game: GameDefinition;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onAdComplete: () => void;
}

interface SponsorSlide {
  brand: string;
  headline: string;
  subcopy: string;
  ctaLabel: string;
  accentClass: string;
  surfaceClass: string;
}

const SPONSOR_SLIDES: SponsorSlide[] = [
  {
    brand: 'VoltPulse Audio',
    headline: 'Zero-Lag Wireless Gaming Buds',
    subcopy: '45ms ultra-low latency audio built for mobile and desktop arcade sessions. Up to 36h battery life.',
    ctaLabel: 'Explore Gear',
    accentClass: 'bg-amber-400 text-slate-950',
    surfaceClass: 'from-slate-900 via-[#161f33] to-[#0f172a]',
  },
  {
    brand: 'TrailRun Outpost',
    headline: 'All-Terrain Running Footwear',
    subcopy: 'Lightweight cushioned soles engineered for city pavement and rugged temple trails alike.',
    ctaLabel: 'Shop Collection',
    accentClass: 'bg-emerald-400 text-slate-950',
    surfaceClass: 'from-[#0f1f1c] via-[#132624] to-[#0d161a]',
  },
  {
    brand: 'SwiftCloud Hosting',
    headline: 'Deploy Static Sites in Seconds',
    subcopy: 'Global edge caching with instant SSL and zero cold starts for web creators and indie studios.',
    ctaLabel: 'Learn More',
    accentClass: 'bg-sky-400 text-slate-950',
    surfaceClass: 'from-[#0f172a] via-[#14223b] to-[#0b1120]',
  },
];

export function PreRollAdGate({
  game,
  soundEnabled,
  onToggleSound,
  onAdComplete,
}: PreRollAdGateProps) {
  const [secondsLeft, setSecondsLeft] = useState(game.adDurationSeconds);
  const [slideIdx] = useState(() => Math.floor(Math.random() * SPONSOR_SLIDES.length));
  const [clickedSponsor, setClickedSponsor] = useState(false);
  const h5TriggeredRef = useRef(false);

  const slide = SPONSOR_SLIDES[slideIdx];
  const progressPct = Math.min(
    100,
    ((game.adDurationSeconds - secondsLeft) / game.adDurationSeconds) * 100
  );

  // Invoke real Google H5 Games Ads (`adBreak`) when AdSense client is configured
  useEffect(() => {
    if (!isAdSenseConfigured || h5TriggeredRef.current) return;
    h5TriggeredRef.current = true;
    let active = true;

    ensureAdSenseScriptLoaded().then((loaded) => {
      if (!active || !loaded || !window.adBreak) return;
      try {
        window.adBreak({
          type: 'preroll',
          name: `start_${game.id}`,
          adBreakDone: () => {
            if (active) onAdComplete();
          },
        });
      } catch {
        // Fall back to standard timer if adBreak is blocked
      }
    });

    return () => {
      active = false;
    };
  }, [game.id, onAdComplete]);

  useEffect(() => {
    setSecondsLeft(game.adDurationSeconds);
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [game.id, game.adDurationSeconds]);

  return (
    <div className="relative w-full h-full min-h-[420px] sm:min-h-[500px] bg-[#090D16] flex flex-col justify-between overflow-hidden rounded-xl border border-white/10">
      <div className="flex items-center justify-between px-4 py-3 bg-black/50 border-b border-white/8 z-10">
        <div className="flex items-center gap-2.5 text-xs text-slate-300">
          <span className="font-semibold text-amber-400">Advertisement</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-400">Free access to {game.title}</span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>

      <div
        className={`relative flex-1 flex flex-col items-center justify-center px-6 py-10 text-center bg-gradient-to-br ${slide.surfaceClass}`}
      >
        <div className="max-w-lg mx-auto">
          <p className="text-xs font-medium tracking-wide text-slate-400 mb-3">
            Sponsored by {slide.brand}
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight mb-3">
            {slide.headline}
          </h3>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-6">
            {slide.subcopy}
          </p>
          <button
            type="button"
            onClick={() => setClickedSponsor(true)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-transform active:scale-95 cursor-pointer ${slide.accentClass}`}
          >
            <span>{clickedSponsor ? 'Sponsor Offer Noted' : slide.ctaLabel}</span>
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-8 sm:mt-0 sm:absolute sm:bottom-6 sm:right-6">
          {secondsLeft > 0 ? (
            <div className="px-4 py-2.5 rounded-lg bg-black/75 border border-white/15 text-sm font-medium text-slate-200 tabular-nums">
              Game unlocks in {secondsLeft}s
            </div>
          ) : (
            <button
              type="button"
              onClick={onAdComplete}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm shadow-lg shadow-amber-500/20 transition-all active:scale-95 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start {game.title}</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-black/60 px-4 py-2.5 border-t border-white/8">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5 tabular-nums">
          <span>
            {secondsLeft > 0
              ? 'Ad plays automatically before your session starts'
              : 'Ad complete — click Start to begin playing'}
          </span>
          <span>{Math.round(progressPct)}%</span>
        </div>
        <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-amber-400 transition-all duration-700 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

interface DisplayAdBannerProps {
  label?: string;
  slotId?: string;
}

/**
 * Standard Google AdSense Responsive / 728x90 Display Unit.
 * Renders a live `<ins class="adsbygoogle">` when `VITE_ADSENSE_CLIENT_ID` & `slotId` are configured,
 * and shows a clean AdSense-compliant placeholder frame until the site is connected in Google AdSense.
 */
export function DisplayAdBanner({
  label = 'Advertisement',
  slotId = ADSENSE_SLOT_HEADER,
}: DisplayAdBannerProps) {
  const pushedRef = useRef(false);
  const canRenderLive = isAdSenseConfigured && Boolean(slotId);

  useEffect(() => {
    if (!canRenderLive || pushedRef.current) return;
    pushedRef.current = true;
    ensureAdSenseScriptLoaded().then((loaded) => {
      if (!loaded) return;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // Ignore push errors if ad blockers are active
      }
    });
  }, [canRenderLive]);

  if (canRenderLive) {
    return (
      <aside aria-label="Advertisement" className="w-full max-w-[728px] mx-auto my-2 min-h-[90px]">
        <p className="text-[11px] font-mono text-slate-500 mb-1 text-center">Advertisement</p>
        <ins
          className="adsbygoogle block"
          style={{ display: 'block', minHeight: '90px' }}
          data-ad-client={ADSENSE_CLIENT_ID}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  return (
    <aside
      aria-label="Advertisement"
      className="w-full max-w-[728px] mx-auto my-2 rounded-lg bg-[#111726] border border-white/8 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 text-left">
        <span className="text-[11px] font-mono text-slate-500 shrink-0">AD</span>
        <div>
          <p className="text-xs sm:text-sm font-medium text-slate-200">{label}</p>
          <p className="text-xs text-slate-400">
            Non-intrusive display slot keeps every game 100% free with zero paywalls.
          </p>
        </div>
      </div>
      <span className="text-xs font-medium text-amber-400 whitespace-nowrap shrink-0">
        Free-to-Play Supported
      </span>
    </aside>
  );
}
