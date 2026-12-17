import { useEffect, useState, useCallback } from 'react';
import { sfx } from '../utils/sound';

interface MemoryMatchProps {
  highScore: number;
  onGameOver: (score: number) => void;
}

interface CardItem {
  id: number;
  symbolIdx: number;
  flipped: boolean;
  matched: boolean;
}

const SYMBOLS = [
  { label: 'Diamond', color: 'text-amber-400', path: 'M20 6L34 20L20 34L6 20Z' },
  { label: 'Star', color: 'text-emerald-400', path: 'M20 5l4.2 9.5L34 16l-7.2 7 1.8 10-8.6-4.7L11.4 33l1.8-10L6 16l9.8-1.5Z' },
  { label: 'Hex', color: 'text-sky-400', path: 'M20 6l12 7v14l-12 7-12-7V13Z' },
  { label: 'Bolt', color: 'text-rose-400', path: 'M22 5L9 22h10l-2 13 14-18H21Z' },
  { label: 'Shield', color: 'text-indigo-400', path: 'M20 6l11 4v10c0 7-4.7 12.2-11 14-6.3-1.8-11-7-11-14V10Z' },
  { label: 'Triangle', color: 'text-orange-400', path: 'M20 7l14 25H6Z' },
  { label: 'Cross', color: 'text-teal-400', path: 'M16 7h8v9h9v8h-9v9h-8v-9H7v-8h9Z' },
  { label: 'Ring', color: 'text-pink-400', path: 'M20 7a13 13 0 1 0 0 26 13 13 0 0 0 0-26Zm0 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z' },
];

function createDeck(): CardItem[] {
  const pairs = [...Array(8).keys(), ...Array(8).keys()];
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs.map((symbolIdx, id) => ({
    id,
    symbolIdx,
    flipped: false,
    matched: false,
  }));
}

export function MemoryMatchGame({ highScore, onGameOver }: MemoryMatchProps) {
  const [cards, setCards] = useState<CardItem[]>(createDeck);
  const [selected, setSelected] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [won, setWon] = useState(false);
  const [locked, setLocked] = useState(false);

  const reset = useCallback(() => {
    setCards(createDeck());
    setSelected([]);
    setMoves(0);
    setElapsed(0);
    setWon(false);
    setLocked(false);
    sfx.click();
  }, []);

  useEffect(() => {
    if (won) return;
    const id = window.setInterval(() => {
      setElapsed((t) => t + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [won]);

  const handleFlip = (idx: number) => {
    if (locked || won) return;
    const card = cards[idx];
    if (card.flipped || card.matched) return;

    sfx.lane();
    const nextCards = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    setCards(nextCards);

    const nextSelected = [...selected, idx];
    setSelected(nextSelected);

    if (nextSelected.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [i1, i2] = nextSelected;
      if (nextCards[i1].symbolIdx === nextCards[i2].symbolIdx) {
        sfx.coin();
        const matchedCards = nextCards.map((c, i) =>
          i === i1 || i === i2 ? { ...c, matched: true } : c
        );
        setCards(matchedCards);
        setSelected([]);
        if (matchedCards.every((c) => c.matched)) {
          setWon(true);
          sfx.win();
          const finalScore = Math.max(100, 1200 - nextMoves * 25 - elapsed * 3);
          onGameOver(finalScore);
        }
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c, i) => (i === i1 || i === i2 ? { ...c, flipped: false } : c))
          );
          setSelected([]);
          setLocked(false);
        }, 620);
      }
    }
  };

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full max-w-[440px] flex items-center justify-between px-4 py-2.5 bg-[#111827] border border-white/10 rounded-t-xl text-sm tabular-nums">
        <div className="flex items-center gap-5">
          <div>
            <span className="text-slate-400 mr-1.5">Moves</span>
            <span className="font-mono font-bold text-white">{moves}</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Time</span>
            <span className="font-mono font-bold text-slate-200">{elapsed}s</span>
          </div>
          <div>
            <span className="text-slate-400 mr-1.5">Best</span>
            <span className="font-mono font-bold text-amber-400">{highScore}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={reset}
          className="text-xs px-2.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer"
        >
          Shuffle
        </button>
      </div>

      <div className="relative w-full max-w-[440px] aspect-square bg-[#0D131F] border-x border-b border-white/10 rounded-b-xl p-4 select-none">
        <div className="grid grid-cols-4 gap-3 w-full h-full">
          {cards.map((c, idx) => {
            const sym = SYMBOLS[c.symbolIdx];
            const revealed = c.flipped || c.matched;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleFlip(idx)}
                aria-label={revealed ? sym.label : 'Hidden card'}
                className={`rounded-xl border flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95 ${
                  c.matched
                    ? 'bg-emerald-500/15 border-emerald-400/40'
                    : revealed
                    ? 'bg-slate-800 border-amber-400/50'
                    : 'bg-[#161F30] hover:bg-[#1D283D] border-white/10'
                }`}
              >
                {revealed ? (
                  <svg viewBox="0 0 40 40" className={`w-10 h-10 ${sym.color}`} fill="currentColor">
                    <path d={sym.path} />
                  </svg>
                ) : (
                  <div className="w-4 h-4 rounded-sm border border-white/15 rotate-45" />
                )}
              </button>
            );
          })}
        </div>

        {won && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center rounded-b-xl">
            <p className="text-xs font-medium text-emerald-400 mb-1">All Pairs Matched</p>
            <h3 className="font-display text-3xl font-bold text-white mb-2 tabular-nums">
              {moves} Moves · {elapsed}s
            </h3>
            <p className="text-sm text-slate-300 mb-5 tabular-nums">
              Score: {Math.max(100, 1200 - moves * 25 - elapsed * 3)}
            </p>
            <button
              type="button"
              onClick={reset}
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
