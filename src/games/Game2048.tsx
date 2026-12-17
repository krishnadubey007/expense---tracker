import { useEffect, useState, useCallback, useRef } from 'react';
import { sfx } from '../utils/sound';

interface Game2048Props {
  highScore: number;
  onGameOver: (score: number) => void;
}

type Board = number[][];

function emptyBoard(): Board {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function addRandomTile(b: Board): Board {
  const empty: [number, number][] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (b[r][c] === 0) empty.push([r, c]);
    }
  }
  if (!empty.length) return b;
  const [rr, cc] = empty[Math.floor(Math.random() * empty.length)];
  const copy = b.map((row) => [...row]);
  copy[rr][cc] = Math.random() < 0.9 ? 2 : 4;
  return copy;
}

function slideRow(row: number[]): { next: number[]; gained: number } {
  const filtered = row.filter((v) => v !== 0);
  const res: number[] = [];
  let gained = 0;
  for (let i = 0; i < filtered.length; i++) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      const merged = filtered[i] * 2;
      res.push(merged);
      gained += merged;
      i++;
    } else {
      res.push(filtered[i]);
    }
  }
  while (res.length < 4) res.push(0);
  return { next: res, gained };
}

function rotateCW(b: Board): Board {
  return b[0].map((_, c) => b.map((row) => row[c]).reverse());
}

function canMove(b: Board): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (b[r][c] === 0) return true;
      if (r < 3 && b[r][c] === b[r + 1][c]) return true;
      if (c < 3 && b[r][c] === b[r][c + 1]) return true;
    }
  }
  return false;
}

const TILE_CLASSES: Record<number, string> = {
  0: 'bg-[#161F30] text-transparent',
  2: 'bg-slate-200 text-slate-900',
  4: 'bg-amber-100 text-slate-900',
  8: 'bg-orange-400 text-slate-950',
  16: 'bg-orange-500 text-white',
  32: 'bg-rose-500 text-white',
  64: 'bg-red-600 text-white',
  128: 'bg-amber-300 text-slate-950',
  256: 'bg-amber-400 text-slate-950',
  512: 'bg-amber-500 text-slate-950',
  1024: 'bg-emerald-400 text-slate-950',
  2048: 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30',
};

export function Game2048({ highScore, onGameOver }: Game2048Props) {
  const [board, setBoard] = useState<Board>(() => addRandomTile(addRandomTile(emptyBoard())));
  const [score, setScore] = useState(0);
  const [prev, setPrev] = useState<{ board: Board; score: number } | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  const restart = useCallback(() => {
    setBoard(addRandomTile(addRandomTile(emptyBoard())));
    setScore(0);
    setPrev(null);
    setGameOver(false);
    sfx.click();
  }, []);

  const move = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      if (gameOver) return;
      let work = board.map((r) => [...r]);
      const rotations = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
      for (let i = 0; i < rotations; i++) work = rotateCW(work);

      let totalGained = 0;
      let changed = false;
      const moved = work.map((row) => {
        const { next, gained } = slideRow(row);
        totalGained += gained;
        if (next.some((v, idx) => v !== row[idx])) changed = true;
        return next;
      });

      if (!changed) return;

      let restored = moved;
      for (let i = 0; i < (4 - rotations) % 4; i++) restored = rotateCW(restored);

      const withTile = addRandomTile(restored);
      const nextScore = score + totalGained;
      setPrev({ board, score });
      setBoard(withTile);
      setScore(nextScore);

      if (totalGained > 0) sfx.merge();
      else sfx.lane();

      if (!canMove(withTile)) {
        setGameOver(true);
        sfx.hit();
        onGameOver(nextScore);
      }
    },
    [board, score, gameOver, onGameOver]
  );

  const undo = useCallback(() => {
    if (!prev || gameOver) return;
    setBoard(prev.board);
    setScore(prev.score);
    setPrev(null);
    sfx.click();
  }, [prev, gameOver]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') move('left');
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') move('right');
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') move('up');
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') move('down');
      else if (e.key === 'z' || e.key === 'Z') undo();
    };
    window.addEventListener('keydown', onKey, { passive: false });
    return () => window.removeEventListener('keydown', onKey);
  }, [move, undo]);

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full max-w-[420px] flex items-center justify-between px-4 py-2.5 bg-[#111827] border border-white/10 rounded-t-xl text-sm tabular-nums">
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
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!prev || gameOver}
            onClick={undo}
            className="text-xs px-2.5 py-1 rounded bg-white/8 hover:bg-white/15 disabled:opacity-40 text-slate-200 cursor-pointer"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={restart}
            className="text-xs px-2.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      <div
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchRef.current) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchRef.current.x;
          const dy = t.clientY - touchRef.current.y;
          touchRef.current = null;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
          else move(dy > 0 ? 'down' : 'up');
        }}
        className="relative w-full max-w-[420px] aspect-square bg-[#0D131F] border-x border-b border-white/10 rounded-b-xl p-3.5 select-none touch-none"
      >
        <div className="grid grid-cols-4 gap-3 w-full h-full">
          {board.flat().map((val, idx) => (
            <div
              key={idx}
              className={`rounded-lg flex items-center justify-center font-display font-bold tabular-nums transition-colors duration-150 ${
                val >= 1024 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
              } ${TILE_CLASSES[val] ?? 'bg-sky-500 text-white'}`}
            >
              {val > 0 ? val : ''}
            </div>
          ))}
        </div>

        {gameOver && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center rounded-b-xl">
            <p className="text-xs font-medium text-amber-400 mb-1">No Moves Left</p>
            <h3 className="font-display text-3xl font-bold text-white mb-2 tabular-nums">Score: {score}</h3>
            <p className="text-sm text-slate-300 mb-5 tabular-nums">Best: {Math.max(highScore, score)}</p>
            <button
              type="button"
              onClick={restart}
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
