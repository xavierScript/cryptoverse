import type { PlayerLocalProgress } from '@/engine/types';

const STORAGE_KEY = 'cryptoverse_progress_v1';

export const DEFAULT_PROGRESS: PlayerLocalProgress = {
  completedQuestIds: [],
  completedWorldIds: [],
  onchainClearedWorldIds: [],
  xp: 0,
  streak: 1,
  bestArenaScore: 0,
  arenaWins: 0,
  explorerUnlockMode: false,
  lastActiveAt: new Date().toISOString(),
};

export interface ExplorerRank {
  level: number;
  title: string;
  minXp: number;
  nextXp: number;
}

const RANKS: Array<{ level: number; title: string; minXp: number }> = [
  { level: 1, title: 'Curious Beginner', minXp: 0 },
  { level: 2, title: 'Crypto Explorer', minXp: 200 },
  { level: 3, title: 'Chain Navigator', minXp: 450 },
  { level: 4, title: 'Token Investigator', minXp: 750 },
  { level: 5, title: 'DeFi Adventurer', minXp: 1150 },
  { level: 6, title: 'Solana Sentinel', minXp: 1600 },
  { level: 7, title: 'Cryptoverse Master', minXp: 2100 },
];

export function getRankForXp(xp: number): ExplorerRank {
  let current = RANKS[0];
  let next = RANKS[1];
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] ?? { ...RANKS[i], minXp: RANKS[i].minXp + 500 };
    }
  }
  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    nextXp: next.minXp,
  };
}

export function loadProgress(): PlayerLocalProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerLocalProgress>;
    return { ...DEFAULT_PROGRESS, ...parsed };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: PlayerLocalProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore private browsing storage limits
  }
}
