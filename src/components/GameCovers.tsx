import { useState } from 'react';
import { GameDefinition } from '../data/games';

interface GameCoverProps {
  game: GameDefinition;
  className?: string;
}

export function GameCover({ game, className = '' }: GameCoverProps) {
  const [imgError, setImgError] = useState(false);

  if (game.customCoverType === '2048') {
    return (
      <div
        className={`relative w-full h-full bg-[#121826] flex items-center justify-center p-5 overflow-hidden ${className}`}
      >
        <div className="grid grid-cols-3 gap-2 w-44 rotate-[-4deg] transition-transform duration-300 group-hover:rotate-0 group-hover:scale-105">
          {[
            { n: '128', bg: 'bg-amber-400/20 text-amber-200 border-amber-400/30' },
            { n: '64', bg: 'bg-orange-500/25 text-orange-200 border-orange-400/30' },
            { n: '256', bg: 'bg-amber-500/30 text-amber-100 border-amber-400/40' },
            { n: '32', bg: 'bg-rose-500/20 text-rose-200 border-rose-400/25' },
            { n: '2048', bg: 'bg-amber-500 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/25' },
            { n: '512', bg: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30' },
            { n: '16', bg: 'bg-slate-700/60 text-slate-200 border-white/10' },
            { n: '1024', bg: 'bg-amber-400/35 text-amber-100 border-amber-300/40' },
            { n: '8', bg: 'bg-slate-800/80 text-slate-300 border-white/10' },
          ].map((tile, idx) => (
            <div
              key={idx}
              className={`aspect-square rounded-lg border flex items-center justify-center font-display font-bold text-sm tabular-nums ${tile.bg}`}
            >
              {tile.n}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (game.customCoverType === 'memory') {
    return (
      <div
        className={`relative w-full h-full bg-[#111927] flex items-center justify-center p-5 overflow-hidden ${className}`}
      >
        <div className="relative flex items-center justify-center gap-3">
          <div className="w-20 h-28 rounded-xl bg-slate-800 border border-white/15 -rotate-6 flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:-rotate-12">
            <svg viewBox="0 0 40 40" className="w-9 h-9 text-slate-500" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="7" y="7" width="26" height="26" rx="4" />
              <path d="M14 20h12M20 14v12" />
            </svg>
          </div>
          <div className="w-22 h-30 rounded-xl bg-emerald-500/15 border border-emerald-400/40 z-10 flex items-center justify-center shadow-xl transition-transform duration-300 group-hover:scale-105">
            <svg viewBox="0 0 40 40" className="w-10 h-10 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polygon points="20,6 34,20 20,34 6,20" />
              <circle cx="20" cy="20" r="4" fill="currentColor" />
            </svg>
          </div>
          <div className="w-20 h-28 rounded-xl bg-amber-500/15 border border-amber-400/40 rotate-6 flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:rotate-12">
            <svg viewBox="0 0 40 40" className="w-9 h-9 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polygon points="20,6 34,20 20,34 6,20" />
              <circle cx="20" cy="20" r="4" fill="currentColor" />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  if (game.coverImage && !imgError) {
    return (
      <img
        src={game.coverImage}
        alt={`${game.title} artwork`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 flex flex-col items-center justify-center p-6 text-center ${className}`}
    >
      <span className="font-display font-bold text-lg text-slate-200">{game.title}</span>
      <span className="text-xs text-slate-400 mt-1">{game.categoryLabel}</span>
    </div>
  );
}
