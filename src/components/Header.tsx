import { GameCategory } from '../data/games';

interface HeaderProps {
  activeCategory: 'all' | GameCategory;
  onSelectCategory: (cat: 'all' | GameCategory) => void;
  onPlayRandom: () => void;
}

export function Header({ activeCategory, onSelectCategory, onPlayRandom }: HeaderProps) {
  const navItems: { id: 'all' | GameCategory; label: string }[] = [
    { id: 'all', label: 'All Games' },
    { id: 'runners', label: 'Runners' },
    { id: 'arcade', label: 'Arcade' },
    { id: 'puzzles', label: 'Puzzles' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0B0F19]/90 backdrop-blur-md border-b border-white/8">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectCategory('all');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-md"
        >
          <svg
            viewBox="0 0 28 28"
            className="w-6 h-6 text-amber-400 shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <rect x="2" y="2" width="10" height="10" rx="2.5" fill="currentColor" />
            <rect x="16" y="2" width="10" height="10" rx="2.5" fill="currentColor" fillOpacity="0.4" />
            <rect x="2" y="16" width="10" height="10" rx="2.5" fill="currentColor" fillOpacity="0.4" />
            <polygon points="21,16 26,26 16,26" fill="currentColor" />
          </svg>
          <span>PlayGrid</span>
        </a>

        <nav className="hidden md:flex items-center gap-7" aria-label="Game categories">
          {navItems.map((item) => {
            const active = activeCategory === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectCategory(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  active
                    ? 'text-white border-amber-400'
                    : 'text-slate-400 border-transparent hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPlayRandom}
            className="px-4 py-2 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            Play Random
          </button>
        </div>
      </div>
    </header>
  );
}
