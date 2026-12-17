import { useState, useCallback } from 'react';
import { ArrowLeft, Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { GameDefinition } from '../data/games';
import { PreRollAdGate, DisplayAdBanner } from './AdSlot';
import { ADSENSE_SLOT_STAGE } from '../config/adsConfig';
import { TempleDashGame } from '../games/TempleDashGame';
import { SkyFlapperGame } from '../games/SkyFlapperGame';
import { BrickBreakerGame } from '../games/BrickBreakerGame';
import { SpaceStrikeGame } from '../games/SpaceStrikeGame';
import { NeonSnakeGame } from '../games/NeonSnakeGame';
import { DesertSprintGame } from '../games/DesertSprintGame';
import { Game2048 } from '../games/Game2048';
import { MemoryMatchGame } from '../games/MemoryMatchGame';

interface GameStageProps {
  game: GameDefinition;
  highScore: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onScoreRecorded: (gameId: string, score: number) => void;
  onBack: () => void;
}

export function GameStage({
  game,
  highScore,
  soundEnabled,
  onToggleSound,
  onScoreRecorded,
  onBack,
}: GameStageProps) {
  const [adFinished, setAdFinished] = useState(false);
  const [sessionKey, setSessionKey] = useState(1);

  const handleGameOver = useCallback(
    (score: number) => {
      onScoreRecorded(game.id, score);
    },
    [game.id, onScoreRecorded]
  );

  const handleReloadGame = () => {
    setSessionKey((k) => k + 1);
  };

  const renderGame = () => {
    const props = {
      highScore,
      onGameOver: handleGameOver,
    };
    switch (game.id) {
      case 'temple-dash':
        return <TempleDashGame key={sessionKey} {...props} />;
      case 'sky-flapper':
        return <SkyFlapperGame key={sessionKey} {...props} />;
      case 'brick-breaker':
        return <BrickBreakerGame key={sessionKey} {...props} />;
      case 'space-strike':
        return <SpaceStrikeGame key={sessionKey} {...props} />;
      case 'neon-snake':
        return <NeonSnakeGame key={sessionKey} {...props} />;
      case 'desert-sprint':
        return <DesertSprintGame key={sessionKey} {...props} />;
      case '2048-classic':
        return <Game2048 key={sessionKey} {...props} />;
      case 'memory-match':
        return <MemoryMatchGame key={sessionKey} {...props} />;
      default:
        return null;
    }
  };

  return (
    <section className="max-w-[1040px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Stage Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-white/8">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#161E2E] hover:bg-[#1E293B] border border-white/10 text-sm font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Games</span>
          </button>

          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
              {game.title}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {game.categoryLabel} · Best Score: {highScore.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {adFinished && (
            <button
              type="button"
              onClick={handleReloadGame}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161E2E] hover:bg-[#1E293B] border border-white/10 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#161E2E] hover:bg-[#1E293B] border border-white/10 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-amber-400" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
          </button>
        </div>
      </div>

      {/* Main Viewport: Pre-Roll Ad Gate OR Active Game */}
      <div className="mb-6">
        {!adFinished ? (
          <PreRollAdGate
            game={game}
            soundEnabled={soundEnabled}
            onToggleSound={onToggleSound}
            onAdComplete={() => setAdFinished(true)}
          />
        ) : (
          renderGame()
        )}
      </div>

      {/* Controls Strip */}
      <div className="bg-[#131926] border border-white/8 rounded-xl p-4 sm:p-5 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-white">How to Play</h2>
          <p className="text-xs text-slate-400 mt-0.5">{game.tagline}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 shrink-0">
          {game.controlHints.map((hint, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <span className="font-mono font-semibold text-amber-400">{hint.key}</span>
              <span className="text-slate-500">—</span>
              <span>{hint.action}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Leaderboard Display Ad Banner */}
      <DisplayAdBanner label="Advertisement · Game Session Banner" slotId={ADSENSE_SLOT_STAGE} />
    </section>
  );
}
