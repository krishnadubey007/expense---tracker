import { useState, useMemo, useCallback, useEffect } from 'react';
import { Play, Volume2, VolumeX, Trophy } from 'lucide-react';
import { GAMES, GameCategory, GameDefinition } from './data/games';
import { Header } from './components/Header';
import { GameCover } from './components/GameCovers';
import { GameStage } from './components/GameStage';
import { DisplayAdBanner } from './components/AdSlot';
import { InfoPages, InfoPageType } from './components/InfoPages';
import { ensureAdSenseScriptLoaded } from './config/adsConfig';
import {
  getGameStats,
  saveGameScore,
  getSoundEnabled,
  setSoundEnabled as persistSound,
  GameStats,
} from './utils/storage';
import { setAudioMuted, sfx } from './utils/sound';

export default function App() {
  const [activeCategory, setActiveCategory] = useState<'all' | GameCategory>('all');
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [activeInfoPage, setActiveInfoPage] = useState<InfoPageType | null>(null);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => {
    const initial = getSoundEnabled();
    setAudioMuted(!initial);
    return initial;
  });

  useEffect(() => {
    ensureAdSenseScriptLoaded();
  }, []);

  const [statsMap, setStatsMap] = useState<Record<string, GameStats>>(() => {
    const map: Record<string, GameStats> = {};
    for (const g of GAMES) {
      map[g.id] = getGameStats(g.id);
    }
    return map;
  });

  const toggleSound = useCallback(() => {
    setSoundEnabledState((prev) => {
      const next = !prev;
      persistSound(next);
      setAudioMuted(!next);
      if (next) sfx.click();
      return next;
    });
  }, []);

  const handleScoreRecorded = useCallback((gameId: string, score: number) => {
    const updated = saveGameScore(gameId, score);
    setStatsMap((prev) => ({ ...prev, [gameId]: updated }));
  }, []);

  const launchGame = useCallback((gameId: string) => {
    sfx.click();
    setActiveInfoPage(null);
    setActiveGameId(gameId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openInfoPage = useCallback((page: InfoPageType) => {
    setActiveGameId(null);
    setActiveInfoPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handlePlayRandom = useCallback(() => {
    const pool = GAMES.filter((g) => g.id !== activeGameId);
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? GAMES[0];
    launchGame(pick.id);
  }, [activeGameId, launchGame]);

  const filteredGames = useMemo(() => {
    if (activeCategory === 'all') return GAMES;
    return GAMES.filter((g) => g.category === activeCategory);
  }, [activeCategory]);

  const featuredGame = GAMES[0];
  const activeGame: GameDefinition | undefined = GAMES.find((g) => g.id === activeGameId);

  const totalPlays = useMemo(
    () => Object.values(statsMap).reduce((sum, s) => sum + s.plays, 0),
    [statsMap]
  );

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#0B0F19] text-slate-100">
      <Header
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          setActiveCategory(cat);
          setActiveGameId(null);
          setActiveInfoPage(null);
        }}
        onPlayRandom={handlePlayRandom}
      />

      <main className="flex-1">
        {activeInfoPage ? (
          <InfoPages page={activeInfoPage} onBack={() => setActiveInfoPage(null)} />
        ) : activeGame ? (
          <GameStage
            key={activeGame.id}
            game={activeGame}
            highScore={statsMap[activeGame.id]?.highScore ?? 0}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
            onScoreRecorded={handleScoreRecorded}
            onBack={() => setActiveGameId(null)}
          />
        ) : (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
            {/* Hero Spotlight: Flagship Temple Dash */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 bg-[#131926] border border-white/8 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-amber-400 mb-3">
                    Free Browser Arcade · Zero Subscriptions
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-[1.15] text-balance mb-4">
                    Classic Arcade & Endless Runners, Instant Play
                  </h1>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-6">
                    Jump straight into Temple Dash, Sky Flapper, Brick Breaker, Space Strike, and timeless puzzles. A brief sponsor clip unlocks each session for free.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => launchGame(featuredGame.id)}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Play {featuredGame.title}</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleSound}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-[#1A2234] hover:bg-[#222D44] border border-white/10 text-sm font-medium text-slate-200 transition-colors cursor-pointer"
                    >
                      {soundEnabled ? (
                        <Volume2 className="w-4 h-4 text-amber-400" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-slate-400" />
                      )}
                      <span>{soundEnabled ? 'Audio On' : 'Muted'}</span>
                    </button>
                  </div>

                  <p className="text-xs text-slate-400 tabular-nums">
                    {GAMES.length} playable titles · {totalPlays} sessions played on this device
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => launchGame(featuredGame.id)}
                className="lg:col-span-7 group relative rounded-2xl overflow-hidden border border-white/10 bg-[#131926] min-h-[260px] lg:min-h-[360px] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <img
                  src={featuredGame.coverImage}
                  alt="Temple Dash key artwork"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover lg:h-full transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6 sm:p-7 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-amber-400 mb-1">
                      Featured Runner · {featuredGame.controlsSummary}
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                      {featuredGame.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-md">
                      {featuredGame.tagline}
                    </p>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/15 backdrop-blur-sm border border-white/20 text-xs font-semibold text-white shrink-0">
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Launch
                  </span>
                </div>
              </button>
            </section>

            {/* Horizontal Sponsor Banner */}
            <DisplayAdBanner label="Arcade Portal Header Placement" />

            {/* Game Catalog Section */}
            <section aria-labelledby="catalog-heading">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 id="catalog-heading" className="font-display text-2xl font-bold text-white">
                    Game Library
                  </h2>
                  <p className="text-sm text-slate-400 mt-0.5">
                    Pick any game below — watch a quick 5-second sponsor clip and start playing immediately.
                  </p>
                </div>

                {/* Category Filter Tabs */}
                <div
                  className="inline-flex items-center gap-1 p-1 bg-[#131926] border border-white/8 rounded-lg self-start sm:self-auto"
                  role="tablist"
                  aria-label="Filter games by genre"
                >
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'runners', label: 'Runners' },
                      { id: 'arcade', label: 'Arcade' },
                      { id: 'puzzles', label: 'Puzzles' },
                    ] as const
                  ).map((tab) => {
                    const active = activeCategory === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveCategory(tab.id)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Games Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {filteredGames.map((game) => {
                  const stats = statsMap[game.id] ?? { highScore: 0, plays: 0 };
                  return (
                    <article
                      key={game.id}
                      className="group bg-[#131926] border border-white/8 hover:border-amber-400/40 rounded-xl overflow-hidden flex flex-col transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => launchGame(game.id)}
                        className="relative aspect-[4/3] w-full overflow-hidden bg-[#0D131F] cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                      >
                        <GameCover game={game} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-80" />
                        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-semibold opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                          <Play className="w-3 h-3 fill-current" />
                          Play
                        </span>
                      </button>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-400 mb-1">
                            {game.categoryLabel} · {game.controlsSummary}
                          </p>
                          <h3 className="font-display text-lg font-bold text-white leading-snug">
                            <button
                              type="button"
                              onClick={() => launchGame(game.id)}
                              className="hover:text-amber-400 transition-colors text-left cursor-pointer"
                            >
                              {game.title}
                            </button>
                          </h3>
                          <p className="text-xs text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                            {game.tagline}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-white/6 flex items-center justify-between text-xs tabular-nums">
                          <span className="inline-flex items-center gap-1.5 text-slate-300">
                            <Trophy className="w-3.5 h-3.5 text-amber-400" />
                            Best: {stats.highScore.toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => launchGame(game.id)}
                            className="font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                          >
                            Play Free
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Editorial Arcade Guide & FAQ (Supports AdSense Content Guidelines) */}
            <section
              aria-labelledby="guide-heading"
              className="bg-[#131926] border border-white/8 rounded-2xl p-6 sm:p-8"
            >
              <div className="max-w-3xl mb-6">
                <h2 id="guide-heading" className="font-display text-xl sm:text-2xl font-bold text-white">
                  Instant Browser Gaming, Free Forever
                </h2>
                <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
                  PlayGrid Arcade brings together classic endless runners, retro shooters, and logic puzzles optimized for instant loading on both desktop keyboards and mobile touchscreens.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-white/8 text-sm">
                <div>
                  <h3 className="font-display font-semibold text-white mb-1.5">
                    Why Pre-Roll Ads?
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    Instead of charging subscriptions or locking levels behind paywalls, a brief 5-second sponsor break before each game keeps every title completely free.
                  </p>
                </div>
                <div>
                  <h3 className="font-display font-semibold text-white mb-1.5">
                    Local High Scores
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    Your personal best scores and play counts are saved automatically in your browser so you can jump straight back in without creating an account.
                  </p>
                </div>
                <div>
                  <h3 className="font-display font-semibold text-white mb-1.5">
                    Desktop & Mobile Ready
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    Every runner, shooter, and puzzle supports both arrow/WASD keyboard shortcuts and smooth touch swipes or on-screen controls.
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="border-t border-white/8 bg-[#090D16] mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} PlayGrid Arcade · Free ad-supported browser games.</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => openInfoPage('about')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => openInfoPage('privacy')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => openInfoPage('terms')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => openInfoPage('contact')}
              className="hover:text-slate-200 transition-colors cursor-pointer"
            >
              Contact
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
