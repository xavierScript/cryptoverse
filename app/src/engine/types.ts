export type WorldStatus = 'playable' | 'coming_soon';

export interface WorldGear {
  worldId: number;
  id: string;
  name: string;
  slot: string;
  description: string;
  accentColor: string;
  iconName: string;
}

export interface WorldDefinition {
  id: number;
  slug: string;
  title: string;
  territoryName: string;
  tagline: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  status: WorldStatus;
  bossName: string;
  bossTitle: string;
  bossArt?: string;
  accentFrom: string;
  accentTo: string;
  mapCoords: { x: number; y: number };
  coingeckoEndpoints: string[];
  learningOutcomes: string[];
  gearReward: WorldGear;
}

export type ActivityType =
  | 'global_pulse_check'
  | 'coin_vs_token_sort'
  | 'market_rank_battle'
  | 'fiat_wallet_lab'
  | 'phishing_defense'
  | 'signing_inspector'
  | 'valuation_trap'
  | 'candle_reader'
  | 'dilution_boss'
  | 'pool_detective'
  | 'slippage_simulator'
  | 'sell_pressure_boss'
  | 'authority_detective'
  | 'whale_watcher'
  | 'rugpull_boss'
  | 'devnet_tx_lab'
  | 'trending_solana_scan'
  | 'arena_gateway_boss';

export interface QuestDialogue {
  mood: 'curious' | 'excited' | 'alert' | 'proud';
  speaker: string;
  text: string;
}

export interface QuestDefinition {
  id: string;
  worldId: number;
  order: number;
  title: string;
  chapter: string;
  isBoss: boolean;
  xpReward: number;
  estimatedMinutes: number;
  activityType: ActivityType;
  objective: string;
  conceptBrief: string;
  dialogue: QuestDialogue;
  coingeckoEndpoints: string[];
}

export interface SnapshotEnvelope<T = unknown> {
  snapshotId: string;
  snapshotHash: string;
  fetchedAt: string;
  endpoints: string[];
  provider: 'CoinGecko API';
  data: T;
}

export interface EvaluationResponse {
  correct: boolean;
  score: number;
  xpEarned: number;
  headline: string;
  explanation: string;
  takeaway: string;
  snapshotId: string;
}

export interface TokenAuditSignal {
  key: 'liquidity' | 'pool_age' | 'authorities' | 'holders' | 'trade_pressure';
  label: string;
  valueDisplay: string;
  status: 'healthy' | 'caution' | 'warning' | 'unavailable';
  plainEnglish: string;
}

export interface TokenScoutReport {
  mintAddress: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  priceUsd: number | null;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  gtScore: number | null;
  gtVerified: boolean | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  isHoneypot: boolean | string | null;
  holderCount: number | null;
  top10Percentage: number | null;
  topHolders: Array<{
    rank: number;
    address: string;
    label: string | null;
    percentage: number;
    valueUsd: number | null;
  }>;
  topPool: {
    name: string;
    address: string;
    dex: string;
    reserveUsd: number;
    h24VolumeUsd: number;
    poolCreatedAt: string | null;
    ageDays: number | null;
    buys24h: number;
    sells24h: number;
    priceChange24h: number | null;
  } | null;
  recentTrades: Array<{
    kind: 'buy' | 'sell';
    volumeUsd: number;
    timestamp: string;
    txHash: string;
  }>;
  signals: TokenAuditSignal[];
  summaryPlainEnglish: string;
  cautionDisclaimer: string;
  fetchedAt: string;
  endpoints: string[];
}

export interface ArenaQuestion {
  index: number;
  category: string;
  prompt: string;
  contextMetric: string;
  options: Array<{ id: string; label: string; sublabel?: string }>;
  /** Only kept server-side in room store; omitted from public client payload */
  correctOptionId?: string;
  explanation?: string;
}

export interface ArenaRoomPublic {
  code: string;
  matchIdHex: string;
  mode: 'SoloBlitz' | 'PvpDuel';
  snapshotId: string;
  snapshotHash: string;
  fetchedAt: string;
  endpoints: string[];
  playerOne: string | null;
  playerTwo: string | null;
  p1Score: number;
  p2Score: number;
  p1Hp: number;
  p2Hp: number;
  p1Round: number;
  p2Round: number;
  status: 'Waiting' | 'Active' | 'Finished';
  questions: ArenaQuestion[];
  delegationTx?: string;
  commitTx?: string;
}

export interface PlayerLocalProgress {
  completedQuestIds: string[];
  completedWorldIds: number[];
  onchainClearedWorldIds: number[];
  xp: number;
  streak: number;
  bestArenaScore: number;
  arenaWins: number;
  explorerUnlockMode: boolean;
  lastActiveAt: string;
}
