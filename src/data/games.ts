export type GameCategory = 'runners' | 'arcade' | 'puzzles';

export interface GameDefinition {
  id: string;
  title: string;
  category: GameCategory;
  categoryLabel: string;
  tagline: string;
  controlsSummary: string;
  controlHints: { key: string; action: string }[];
  coverImage?: string;
  customCoverType?: '2048' | 'memory';
  featured?: boolean;
  adDurationSeconds: number;
}

export const GAMES: GameDefinition[] = [
  {
    id: 'temple-dash',
    title: 'Temple Dash',
    category: 'runners',
    categoryLabel: 'Endless Runner',
    tagline: 'Sprint along ancient temple paths, dodge stone traps, slide under arches, and collect gold idols.',
    controlsSummary: 'Arrow Keys / WASD / Swipe',
    controlHints: [
      { key: 'Left / Right', action: 'Switch Lane' },
      { key: 'Up / Space', action: 'Jump Hurdles' },
      { key: 'Down / S', action: 'Slide Under Arches' },
    ],
    coverImage: '/src/assets/images/cover_temple_dash_1797491825209.jpg',
    featured: true,
    adDurationSeconds: 5,
  },
  {
    id: 'sky-flapper',
    title: 'Sky Flapper',
    category: 'runners',
    categoryLabel: 'Flight Runner',
    tagline: 'Glide through towering emerald pillars high above sunset clouds and thread golden rings.',
    controlsSummary: 'Space / Click / Tap',
    controlHints: [
      { key: 'Space / Click', action: 'Flap Wings' },
      { key: 'P', action: 'Pause Flight' },
    ],
    coverImage: '/src/assets/images/cover_sky_flapper_1797491826801.jpg',
    adDurationSeconds: 5,
  },
  {
    id: 'brick-breaker',
    title: 'Brick Breaker Pro',
    category: 'arcade',
    categoryLabel: 'Classic Arcade',
    tagline: 'Shatter multi-tier crystal walls with energy paddles, multi-ball orbs, and wide-beam boosts.',
    controlsSummary: 'Mouse / Touch / Arrows',
    controlHints: [
      { key: 'Mouse / Arrows', action: 'Move Paddle' },
      { key: 'Space / Click', action: 'Launch Ball' },
    ],
    coverImage: '/src/assets/images/cover_brick_breaker_1797491825055.jpg',
    adDurationSeconds: 5,
  },
  {
    id: 'space-strike',
    title: 'Space Invader Strike',
    category: 'arcade',
    categoryLabel: 'Space Shooter',
    tagline: 'Defend the orbital sector against descending alien squadrons with twin plasma cannons.',
    controlsSummary: 'Arrows / Space / Touch',
    controlHints: [
      { key: 'Left / Right', action: 'Steer Fighter' },
      { key: 'Space / Auto', action: 'Fire Plasma' },
    ],
    coverImage: '/src/assets/images/cover_space_strike_1797491826406.jpg',
    adDurationSeconds: 5,
  },
  {
    id: 'neon-snake',
    title: 'Snake Arena',
    category: 'arcade',
    categoryLabel: 'Classic Arcade',
    tagline: 'Guide a growing emerald serpent across the grid, grab ruby apples, and beat your longest streak.',
    controlsSummary: 'Arrow Keys / WASD / Swipe',
    controlHints: [
      { key: 'Arrows / WASD', action: 'Steer Direction' },
      { key: 'Space', action: 'Pause / Resume' },
    ],
    coverImage: '/src/assets/images/cover_snake_arena_1797491827491.jpg',
    adDurationSeconds: 5,
  },
  {
    id: 'desert-sprint',
    title: 'Dino Desert Sprint',
    category: 'runners',
    categoryLabel: 'Endless Runner',
    tagline: 'Leap over desert cacti and duck beneath swooping pterodactyls as day turns to starlight.',
    controlsSummary: 'Space / Down / Tap',
    controlHints: [
      { key: 'Space / Up', action: 'Jump Obstacle' },
      { key: 'Down / S', action: 'Duck Low' },
    ],
    coverImage: '/src/assets/images/cover_desert_sprint_1797491828141.jpg',
    adDurationSeconds: 5,
  },
  {
    id: '2048-classic',
    title: '2048 Classic',
    category: 'puzzles',
    categoryLabel: 'Number Puzzle',
    tagline: 'Slide and merge matching numbered tiles across a crisp 4x4 board to reach the 2048 tile.',
    controlsSummary: 'Arrow Keys / Swipe',
    controlHints: [
      { key: 'Arrows / WASD', action: 'Slide All Tiles' },
      { key: 'Z', action: 'Undo Last Move' },
    ],
    customCoverType: '2048',
    adDurationSeconds: 5,
  },
  {
    id: 'memory-match',
    title: 'Memory Flip Match',
    category: 'puzzles',
    categoryLabel: 'Brain Puzzle',
    tagline: 'Test visual recall by pairing matching geometric emblems in the fewest moves possible.',
    controlsSummary: 'Click / Tap Cards',
    controlHints: [
      { key: 'Click / Tap', action: 'Flip Card' },
      { key: 'R', action: 'New Shuffle' },
    ],
    customCoverType: 'memory',
    adDurationSeconds: 5,
  },
];
