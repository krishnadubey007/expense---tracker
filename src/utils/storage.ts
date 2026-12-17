const STORAGE_PREFIX = 'playgrid_v1_';

export interface GameStats {
  highScore: number;
  plays: number;
  lastPlayedAt: number;
}

export function getGameStats(gameId: string): GameStats {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}stats_${gameId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameStats>;
      return {
        highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
        plays: typeof parsed.plays === 'number' ? parsed.plays : 0,
        lastPlayedAt: typeof parsed.lastPlayedAt === 'number' ? parsed.lastPlayedAt : 0,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { highScore: 0, plays: 0, lastPlayedAt: 0 };
}

export function saveGameScore(gameId: string, score: number): GameStats {
  const prev = getGameStats(gameId);
  const next: GameStats = {
    highScore: Math.max(prev.highScore, Math.floor(score)),
    plays: prev.plays + 1,
    lastPlayedAt: Date.now(),
  };
  try {
    localStorage.setItem(`${STORAGE_PREFIX}stats_${gameId}`, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function getSoundEnabled(): boolean {
  try {
    const val = localStorage.getItem(`${STORAGE_PREFIX}sound`);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}sound`, String(enabled));
  } catch {
    // Ignore storage errors
  }
}
