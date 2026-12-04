import crypto from 'node:crypto';
import type { ArenaQuestion, ArenaRoomPublic } from '@/engine/types';
import { getGlobalPulse, getValuationAssets } from '@/server/coingecko/market.service';
import { getContrastingSolanaPools } from '@/server/coingecko/onchain.service';
import { FEATURED_SOLANA_MINTS, scoutSolanaToken } from '@/server/coingecko/security.service';
import { createSnapshot } from '@/server/coingecko/snapshots';

interface InternalArenaRoom extends ArenaRoomPublic {
  questionsWithAnswers: ArenaQuestion[];
  createdAt: number;
}

const globalForArena = globalThis as unknown as {
  __cryptoverseArenaRooms?: Map<string, InternalArenaRoom>;
};

const roomStore = (globalForArena.__cryptoverseArenaRooms ??= new Map());

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

function fmtUsd(n: number): string {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

function toPublicRoom(room: InternalArenaRoom): ArenaRoomPublic {
  return {
    code: room.code,
    matchIdHex: room.matchIdHex,
    mode: room.mode,
    snapshotId: room.snapshotId,
    snapshotHash: room.snapshotHash,
    fetchedAt: room.fetchedAt,
    endpoints: room.endpoints,
    playerOne: room.playerOne,
    playerTwo: room.playerTwo,
    p1Score: room.p1Score,
    p2Score: room.p2Score,
    p1Hp: room.p1Hp,
    p2Hp: room.p2Hp,
    p1Round: room.p1Round,
    p2Round: room.p2Round,
    status: room.status,
    delegationTx: room.delegationTx,
    commitTx: room.commitTx,
    questions: room.questionsWithAnswers.map((q) => ({
      index: q.index,
      category: q.category,
      prompt: q.prompt,
      contextMetric: q.contextMetric,
      options: q.options,
    })),
  };
}

/**
 * Forges a 5-round live CoinGecko Arena duel bundle (Markets + Megafilter + Security Info + Holders)
 * and computes a deterministic SHA-256 snapshotHash committed to the Solana/MagicBlock ArenaMatch PDA.
 */
export async function createArenaRoom(
  mode: 'SoloBlitz' | 'PvpDuel',
  playerOne: string
): Promise<ArenaRoomPublic> {
  const [pulse, val, pools, jupReport] = await Promise.all([
    getGlobalPulse(),
    getValuationAssets(),
    getContrastingSolanaPools(),
    scoutSolanaToken(FEATURED_SOLANA_MINTS[0].mint),
  ]);

  const endpoints = Array.from(
    new Set([
      ...pulse.endpoints,
      ...pools.endpoints,
      ...jupReport.endpoints,
    ])
  );

  // Round 1: Market Cap vs Unit Price
  const pair = val.assets.slice(0, 2);
  const bigCap = pair[0].marketCap >= pair[1].marketCap ? pair[0] : pair[1];

  // Round 2: Deep vs Shallow Solana DEX Pool (Megafilter)
  const deepPool = pools.deepPool;
  const shallowPool = pools.shallowPool;

  // Round 3: Security Authority Check (Token Info)
  const mintRevoked = jupReport.mintAuthority === 'no';

  // Round 4: Global BTC Dominance
  const btcDom = pulse.btcDominancePct;

  // Round 5: Trending Solana 24h Volume Leader
  const trendingPair = pools.trendingPools.slice(0, 2);
  const topTrending =
    trendingPair[0] && trendingPair[1]
      ? trendingPair[0].h24VolumeUsd >= trendingPair[1].h24VolumeUsd
        ? trendingPair[0]
        : trendingPair[1]
      : deepPool;

  const questionsWithAnswers: ArenaQuestion[] = [
    {
      index: 0,
      category: 'Market Cap Radar',
      prompt: `Which Solana ecosystem asset currently commands the LARGER live Market Cap?`,
      contextMetric: 'CoinGecko /coins/markets · Live Valuation',
      options: pair.map((a) => ({
        id: a.id,
        label: `${a.name} (${a.symbol})`,
        sublabel: `Price $${a.currentPrice < 0.01 ? a.currentPrice.toFixed(6) : a.currentPrice.toFixed(2)} · 24h Vol ${fmtUsd(a.totalVolume)}`,
      })),
      correctOptionId: bigCap.id,
      explanation: `${bigCap.symbol} leads with ${fmtUsd(bigCap.marketCap)} market cap.`,
    },
    {
      index: 1,
      category: 'Liquidity Megafilter',
      prompt: `You need to swap $20,000 on Solana. Which live DEX pool offers deeper liquidity & lower slippage?`,
      contextMetric: 'CoinGecko /onchain/pools/megafilter · Live Solana Reserves',
      options: [
        {
          id: deepPool.address,
          label: `${deepPool.name} (${deepPool.dex})`,
          sublabel: `Liquidity ${fmtUsd(deepPool.reserveUsd)} · 24h Vol ${fmtUsd(deepPool.h24VolumeUsd)}`,
        },
        {
          id: shallowPool.address,
          label: `${shallowPool.name} (${shallowPool.dex})`,
          sublabel: `Liquidity ${fmtUsd(shallowPool.reserveUsd)} · 24h Vol ${fmtUsd(shallowPool.h24VolumeUsd)}`,
        },
      ],
      correctOptionId: deepPool.address,
      explanation: `${deepPool.name} holds ${fmtUsd(deepPool.reserveUsd)} in reserves vs. ${fmtUsd(shallowPool.reserveUsd)}.`,
    },
    {
      index: 2,
      category: 'Token Security Citadel',
      prompt: `Live CoinGecko security scan of Jupiter (JUP): can a developer arbitrarily mint unlimited extra JUP tokens?`,
      contextMetric: `CoinGecko /onchain/networks/solana/tokens/.../info · GT Score ${jupReport.gtScore?.toFixed(0) ?? 'N/A'}`,
      options: [
        {
          id: 'no_revoked',
          label: 'No — Mint Authority is Revoked',
          sublabel: `Verified live mint_authority = "${jupReport.mintAuthority ?? 'no'}"`,
        },
        {
          id: 'yes_active',
          label: 'Yes — Mint Authority is Still Active',
          sublabel: 'Creator can print unlimited supply',
        },
      ],
      correctOptionId: mintRevoked ? 'no_revoked' : 'yes_active',
      explanation: `Live CoinGecko Token Info confirms JUP mint_authority is "${jupReport.mintAuthority ?? 'no'}".`,
    },
    {
      index: 3,
      category: 'Global Crypto Pulse',
      prompt: `CoinGecko Global Market Cap is ${fmtUsd(pulse.totalMarketCapUsd)}. Which range contains live Bitcoin Dominance right now?`,
      contextMetric: 'CoinGecko /global · Live Dominance',
      options: [
        {
          id: 'under_25',
          label: 'Under 25%',
          sublabel: 'Minority share',
        },
        {
          id: 'mid_25_70',
          label: 'Between 25% and 70%',
          sublabel: 'Dominant flagship share',
        },
        {
          id: 'over_85',
          label: 'Over 85%',
          sublabel: 'Near monopoly',
        },
      ],
      correctOptionId: btcDom < 25 ? 'under_25' : btcDom <= 70 ? 'mid_25_70' : 'over_85',
      explanation: `Live CoinGecko Global data shows BTC Dominance at ${btcDom.toFixed(1)}%.`,
    },
    {
      index: 4,
      category: 'Solana Trending Velocity',
      prompt: `Final Round! Which trending Solana pool has the HIGHER 24-hour trading volume right now?`,
      contextMetric: 'CoinGecko /onchain/networks/solana/trending_pools',
      options: (trendingPair.length >= 2 ? trendingPair : [deepPool, shallowPool]).map((p) => ({
        id: p.address,
        label: `${p.name} (${p.dex})`,
        sublabel: `Liquidity ${fmtUsd(p.reserveUsd)} · 24h Vol ${fmtUsd(p.h24VolumeUsd)}`,
      })),
      correctOptionId: topTrending.address,
      explanation: `${topTrending.name} leads with ${fmtUsd(topTrending.h24VolumeUsd)} in 24h volume!`,
    },
  ];

  const snapshot = createSnapshot(
    endpoints,
    { mode, questionsCount: questionsWithAnswers.length, createdAt: Date.now() },
    questionsWithAnswers.map((q) => q.correctOptionId)
  );

  let code = generateRoomCode();
  while (roomStore.has(code)) {
    code = generateRoomCode();
  }
  const matchIdHex = crypto.randomBytes(8).toString('hex');

  const room: InternalArenaRoom = {
    code,
    matchIdHex,
    mode,
    snapshotId: snapshot.snapshotId,
    snapshotHash: snapshot.snapshotHash,
    fetchedAt: snapshot.fetchedAt,
    endpoints,
    playerOne,
    playerTwo: mode === 'SoloBlitz' ? 'Cyber-Bot Ghost' : null,
    p1Score: 0,
    p2Score: 0,
    p1Hp: 100,
    p2Hp: 100,
    p1Round: 0,
    p2Round: 0,
    status: mode === 'SoloBlitz' ? 'Active' : 'Waiting',
    questions: [],
    questionsWithAnswers,
    createdAt: Date.now(),
  };

  roomStore.set(code, room);
  return toPublicRoom(room);
}

export function getArenaRoom(code: string): ArenaRoomPublic | null {
  const room = roomStore.get(code.toUpperCase());
  return room ? toPublicRoom(room) : null;
}

export function joinArenaRoom(code: string, playerTwo: string): ArenaRoomPublic {
  const room = roomStore.get(code.toUpperCase());
  if (!room) throw new Error('Arena room not found. Check the 4-letter room code.');
  if (room.mode !== 'PvpDuel') throw new Error('Cannot join a Solo Blitz room.');
  if (room.playerTwo && room.playerTwo !== playerTwo) {
    throw new Error('This PvP duel room is already full.');
  }
  room.playerTwo = playerTwo;
  room.status = 'Active';
  return toPublicRoom(room);
}

export function submitArenaRoomAnswer(
  code: string,
  playerRole: 'p1' | 'p2',
  roundIndex: number,
  selectedOptionId: string,
  responseMs: number
): {
  isCorrect: boolean;
  explanation: string;
  gainedScore: number;
  room: ArenaRoomPublic;
} {
  const room = roomStore.get(code.toUpperCase());
  if (!room) throw new Error('Arena room not found.');

  const question = room.questionsWithAnswers[roundIndex];
  if (!question) throw new Error('Invalid round index.');

  const isCorrect = question.correctOptionId === selectedOptionId;
  const clampedMs = Math.min(10_000, Math.max(200, Math.round(responseMs)));
  const speedBonus = isCorrect ? Math.floor((10_000 - clampedMs) / 100) : 0;
  const gainedScore = isCorrect ? 100 + speedBonus + 25 : 0;

  if (playerRole === 'p1') {
    if (room.p1Round === roundIndex) {
      room.p1Score += gainedScore;
      if (isCorrect) {
        room.p2Hp = Math.max(0, room.p2Hp - 20);
      } else {
        room.p1Hp = Math.max(0, room.p1Hp - 20);
      }
      room.p1Round += 1;
      if (room.mode === 'SoloBlitz') {
        // Simulated Cyber-Bot opponent pace
        const botHit = roundIndex % 2 === 0;
        room.p2Score += botHit ? 145 : 0;
        room.p2Round = room.p1Round;
        if (room.p1Round >= 5 || room.p1Hp === 0 || room.p2Hp === 0) {
          room.status = 'Finished';
        }
      } else if ((room.p1Round >= 5 && room.p2Round >= 5) || room.p1Hp === 0 || room.p2Hp === 0) {
        room.status = 'Finished';
      }
    }
  } else {
    if (room.p2Round === roundIndex) {
      room.p2Score += gainedScore;
      if (isCorrect) {
        room.p1Hp = Math.max(0, room.p1Hp - 20);
      } else {
        room.p2Hp = Math.max(0, room.p2Hp - 20);
      }
      room.p2Round += 1;
      if ((room.p1Round >= 5 && room.p2Round >= 5) || room.p1Hp === 0 || room.p2Hp === 0) {
        room.status = 'Finished';
      }
    }
  }

  return {
    isCorrect,
    explanation: question.explanation ?? '',
    gainedScore,
    room: toPublicRoom(room),
  };
}

export function attachArenaTxMetadata(
  code: string,
  meta: { delegationTx?: string; commitTx?: string }
): ArenaRoomPublic | null {
  const room = roomStore.get(code.toUpperCase());
  if (!room) return null;
  if (meta.delegationTx) room.delegationTx = meta.delegationTx;
  if (meta.commitTx) room.commitTx = meta.commitTx;
  return toPublicRoom(room);
}
