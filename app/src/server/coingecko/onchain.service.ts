import { cachedFetch } from './cache';
import { getCoinGeckoClient } from './client';

export interface NormalizedSolanaPool {
  id: string;
  address: string;
  name: string;
  dex: string;
  baseTokenAddress: string | null;
  baseTokenPriceUsd: number;
  reserveUsd: number;
  h24VolumeUsd: number;
  poolCreatedAt: string | null;
  ageDays: number | null;
  buys24h: number;
  sells24h: number;
  priceChange24hPct: number | null;
}

export interface NormalizedPoolTrade {
  kind: 'buy' | 'sell';
  volumeUsd: number;
  timestamp: string;
  txHash: string;
  priceUsd: number;
}

function parsePoolAgeDays(createdAt?: string | null): number | null {
  if (!createdAt) return null;
  const ts = Date.parse(createdAt);
  if (Number.isNaN(ts)) return null;
  return Math.max(0, Math.round((Date.now() - ts) / (1000 * 60 * 60 * 24)));
}

function extractDexName(rawPool: Record<string, unknown>): string {
  const rel = rawPool.relationships as
    | { dex?: { data?: { id?: string } } }
    | undefined;
  const rawDex = rel?.dex?.data?.id ?? 'Solana DEX';
  return rawDex
    .replace(/_/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function extractBaseTokenAddress(rawPool: Record<string, unknown>): string | null {
  const rel = rawPool.relationships as
    | { base_token?: { data?: { id?: string } } }
    | undefined;
  const rawId = rel?.base_token?.data?.id;
  if (!rawId) return null;
  return rawId.startsWith('solana_') ? rawId.slice('solana_'.length) : rawId;
}

export function normalizePoolItem(rawPool: Record<string, unknown>): NormalizedSolanaPool {
  const attr = (rawPool.attributes ?? {}) as Record<string, unknown>;
  const vol = (attr.volume_usd ?? {}) as Record<string, string | number>;
  const pct = (attr.price_change_percentage ?? {}) as Record<string, string | number>;
  const tx = (attr.transactions ?? {}) as {
    h24?: { buys?: number; sells?: number };
  };
  const createdAt = (attr.pool_created_at as string | undefined) ?? null;

  return {
    id: String(rawPool.id ?? ''),
    address: String(attr.address ?? ''),
    name: String(attr.name ?? 'Solana Pool'),
    dex: extractDexName(rawPool),
    baseTokenAddress: extractBaseTokenAddress(rawPool),
    baseTokenPriceUsd: Number(attr.base_token_price_usd ?? 0),
    reserveUsd: Number(attr.reserve_in_usd ?? 0),
    h24VolumeUsd: Number(vol.h24 ?? 0),
    poolCreatedAt: createdAt,
    ageDays: parsePoolAgeDays(createdAt),
    buys24h: Number(tx.h24?.buys ?? 0),
    sells24h: Number(tx.h24?.sells ?? 0),
    priceChange24hPct: pct.h24 !== undefined ? Number(pct.h24) : null,
  };
}

/**
 * Uses the Analyst-exclusive CoinGecko Onchain Megafilter endpoint to fetch
 * contrasting real Solana liquidity pools (deep vs. shallow) for interactive DEX lessons.
 */
export async function getContrastingSolanaPools(): Promise<{
  deepPool: NormalizedSolanaPool;
  shallowPool: NormalizedSolanaPool;
  trendingPools: NormalizedSolanaPool[];
  fetchedAt: string;
  endpoints: string[];
}> {
  return cachedFetch('cg:solana:contrasting-pools', 90_000, async () => {
    const client = getCoinGeckoClient();
    const [deepRes, shallowRes, trendingRes] = await Promise.all([
      client.onchain.pools.megafilter.get({
        networks: 'solana',
        reserve_in_usd_min: 1_000_000,
        h24_volume_usd_min: 250_000,
        sort: 'h24_volume_usd_desc',
        page: 1,
      }),
      client.onchain.pools.megafilter.get({
        networks: 'solana',
        reserve_in_usd_min: 5_000,
        reserve_in_usd_max: 55_000,
        h24_volume_usd_min: 2_000,
        sort: 'h24_volume_usd_desc',
        page: 1,
      }),
      client.onchain.networks.trendingPools.getNetwork('solana', {
        duration: '24h',
      }),
    ]);

    const deepList = ((deepRes.data ?? []) as unknown as Record<string, unknown>[]).map(
      normalizePoolItem
    );
    const shallowList = ((shallowRes.data ?? []) as unknown as Record<string, unknown>[]).map(
      normalizePoolItem
    );
    const trendingPools = ((trendingRes.data ?? []) as unknown as Record<string, unknown>[])
      .slice(0, 6)
      .map(normalizePoolItem);

    // Pick a clean high-liquidity pool (avoid outliers > $10B)
    const deepPool =
      deepList.find((p) => p.reserveUsd >= 1_000_000 && p.reserveUsd < 500_000_000) ??
      deepList[0] ??
      trendingPools[0];

    const shallowPool =
      shallowList.find((p) => p.address !== deepPool?.address && p.reserveUsd > 3_000) ??
      shallowList[0] ??
      trendingPools[trendingPools.length - 1];

    return {
      deepPool,
      shallowPool,
      trendingPools,
      fetchedAt: new Date().toISOString(),
      endpoints: [
        'GET /onchain/pools/megafilter?networks=solana',
        'GET /onchain/networks/solana/trending_pools',
      ],
    };
  });
}

export async function getSolanaPoolTrades(poolAddress: string): Promise<{
  poolAddress: string;
  trades: NormalizedPoolTrade[];
  buyCount: number;
  sellCount: number;
  buyVolumeUsd: number;
  sellVolumeUsd: number;
  fetchedAt: string;
  endpoints: string[];
}> {
  return cachedFetch(`cg:solana:trades:${poolAddress}`, 45_000, async () => {
    const client = getCoinGeckoClient();
    const res = await client.onchain.networks.pools.trades.get(poolAddress, {
      network: 'solana',
      per_page: 20,
    });

    const raw = (res.data ?? []) as unknown as Array<{ attributes?: Record<string, unknown> }>;
    const trades: NormalizedPoolTrade[] = raw.slice(0, 15).map((t) => {
      const a = t.attributes ?? {};
      const kind: 'buy' | 'sell' = String(a.kind ?? '').toLowerCase() === 'sell' ? 'sell' : 'buy';
      return {
        kind,
        volumeUsd: Number(a.volume_in_usd ?? 0),
        timestamp: String(a.block_timestamp ?? new Date().toISOString()),
        txHash: String(a.tx_hash ?? ''),
        priceUsd: Number(a.price_to_in_usd ?? a.price_from_in_usd ?? 0),
      };
    });

    let buyCount = 0;
    let sellCount = 0;
    let buyVolumeUsd = 0;
    let sellVolumeUsd = 0;
    for (const tr of trades) {
      if (tr.kind === 'buy') {
        buyCount += 1;
        buyVolumeUsd += tr.volumeUsd;
      } else {
        sellCount += 1;
        sellVolumeUsd += tr.volumeUsd;
      }
    }

    return {
      poolAddress,
      trades,
      buyCount,
      sellCount,
      buyVolumeUsd,
      sellVolumeUsd,
      fetchedAt: new Date().toISOString(),
      endpoints: [`GET /onchain/networks/solana/pools/${poolAddress}/trades`],
    };
  });
}

export async function getSolanaPoolOhlcv(poolAddress: string): Promise<{
  poolAddress: string;
  candles: Array<{
    timestamp: number;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }>;
  fetchedAt: string;
  endpoints: string[];
}> {
  return cachedFetch(`cg:solana:ohlcv:${poolAddress}`, 90_000, async () => {
    const client = getCoinGeckoClient();
    const res = await client.onchain.networks.pools.ohlcv.getTimeframe('hour', {
      network: 'solana',
      pool_address: poolAddress,
      limit: 16,
    });

    const list = (res.data?.attributes?.ohlcv_list ?? []) as number[][];
    const candles = list
      .map((row) => ({
        timestamp: Number(row[0] ?? 0) * 1000,
        open: Number(row[1] ?? 0),
        high: Number(row[2] ?? 0),
        low: Number(row[3] ?? 0),
        close: Number(row[4] ?? 0),
        volume: Number(row[5] ?? 0),
      }))
      .reverse();

    return {
      poolAddress,
      candles,
      fetchedAt: new Date().toISOString(),
      endpoints: [`GET /onchain/networks/solana/pools/${poolAddress}/ohlcv/hour`],
    };
  });
}
