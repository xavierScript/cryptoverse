import { cachedFetch } from './cache';
import { getCoinGeckoClient } from './client';

export interface NormalizedMarketCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  currentPrice: number;
  marketCap: number;
  marketCapRank: number;
  fdv: number | null;
  totalVolume: number;
  priceChange24hPct: number;
  circulatingSupply: number;
  totalSupply: number | null;
  maxSupply: number | null;
  sparkline7d: number[];
  assetKind: 'coin' | 'token' | 'stablecoin';
}

export interface GlobalPulseData {
  totalMarketCapUsd: number;
  totalVolume24hUsd: number;
  btcDominancePct: number;
  solDominancePct: number;
  marketCapChange24hPct: number;
  activeCryptocurrencies: number;
  fearGreedValue: number | null;
  fearGreedSentiment: string | null;
  topAssets: NormalizedMarketCoin[];
  fetchedAt: string;
  endpoints: string[];
}

export interface MultiFiatQuote {
  id: string;
  symbol: string;
  name: string;
  usd: number;
  eur: number;
  gbp: number;
  ngn: number;
  usd24hChange: number;
  usdMarketCap: number;
}

export interface OhlcCandle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

const ASSET_KIND_MAP: Record<string, 'coin' | 'token' | 'stablecoin'> = {
  bitcoin: 'coin',
  ethereum: 'coin',
  solana: 'coin',
  'usd-coin': 'stablecoin',
  tether: 'stablecoin',
  'jupiter-exchange-solana': 'token',
  bonk: 'token',
  dogwifcoin: 'token',
  raydium: 'token',
};

export async function getGlobalPulse(): Promise<GlobalPulseData> {
  return cachedFetch('cg:global-pulse', 60_000, async () => {
    const client = getCoinGeckoClient();
    const [globalRes, marketsRes] = await Promise.all([
      client.global.get(),
      client.coins.markets.get({
        vs_currency: 'usd',
        ids: 'bitcoin,ethereum,solana,usd-coin,jupiter-exchange-solana,bonk',
        order: 'market_cap_desc',
        sparkline: true,
        price_change_percentage: '24h',
      }),
    ]);

    const g = globalRes.data;
    const totalMcMap = (g?.total_market_cap ?? {}) as Record<string, number>;
    const totalVolMap = (g?.total_volume ?? {}) as Record<string, number>;
    const dominanceMap = (g?.market_cap_percentage ?? {}) as Record<string, number>;

    const topAssets: NormalizedMarketCoin[] = (marketsRes ?? []).map((c) => ({
      id: c.id ?? '',
      symbol: (c.symbol ?? '').toUpperCase(),
      name: c.name ?? '',
      image: c.image ?? '',
      currentPrice: Number(c.current_price ?? 0),
      marketCap: Number(c.market_cap ?? 0),
      marketCapRank: Number(c.market_cap_rank ?? 0),
      fdv: c.fully_diluted_valuation ? Number(c.fully_diluted_valuation) : null,
      totalVolume: Number(c.total_volume ?? 0),
      priceChange24hPct: Number(c.price_change_percentage_24h ?? 0),
      circulatingSupply: Number(c.circulating_supply ?? 0),
      totalSupply: c.total_supply ? Number(c.total_supply) : null,
      maxSupply: c.max_supply ? Number(c.max_supply) : null,
      sparkline7d: c.sparkline_in_7d?.price ?? [],
      assetKind: ASSET_KIND_MAP[c.id ?? ''] ?? 'token',
    }));

    const fg = (g as { fear_and_greed_index?: { value?: number; sentiment?: string } } | undefined)
      ?.fear_and_greed_index;

    return {
      totalMarketCapUsd: Number(totalMcMap.usd ?? 0),
      totalVolume24hUsd: Number(totalVolMap.usd ?? 0),
      btcDominancePct: Number(dominanceMap.btc ?? 0),
      solDominancePct: Number(dominanceMap.sol ?? 0),
      marketCapChange24hPct: Number(g?.market_cap_change_percentage_24h_usd ?? 0),
      activeCryptocurrencies: Number(g?.active_cryptocurrencies ?? 0),
      fearGreedValue: fg?.value ?? null,
      fearGreedSentiment: fg?.sentiment ?? null,
      topAssets,
      fetchedAt: new Date().toISOString(),
      endpoints: ['GET /global', 'GET /coins/markets'],
    };
  });
}

export async function getMultiFiatPrices(): Promise<{
  quotes: MultiFiatQuote[];
  fetchedAt: string;
  endpoints: string[];
}> {
  return cachedFetch('cg:multi-fiat', 45_000, async () => {
    const client = getCoinGeckoClient();
    const res = (await client.simple.price.get({
      ids: 'solana,usd-coin,bitcoin',
      vs_currencies: 'usd,eur,gbp,ngn',
      include_market_cap: true,
      include_24hr_change: true,
    })) as Record<string, Record<string, number>>;

    const meta = [
      { id: 'solana', symbol: 'SOL', name: 'Solana' },
      { id: 'usd-coin', symbol: 'USDC', name: 'USD Coin' },
      { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' },
    ];

    const quotes: MultiFiatQuote[] = meta.map((m) => {
      const row = res[m.id] ?? {};
      return {
        ...m,
        usd: Number(row.usd ?? 0),
        eur: Number(row.eur ?? 0),
        gbp: Number(row.gbp ?? 0),
        ngn: Number(row.ngn ?? 0),
        usd24hChange: Number(row.usd_24h_change ?? 0),
        usdMarketCap: Number(row.usd_market_cap ?? 0),
      };
    });

    return {
      quotes,
      fetchedAt: new Date().toISOString(),
      endpoints: ['GET /simple/price?vs_currencies=usd,eur,gbp,ngn'],
    };
  });
}

export async function getValuationAssets(): Promise<{
  assets: NormalizedMarketCoin[];
  fetchedAt: string;
  endpoints: string[];
}> {
  return cachedFetch('cg:valuation-assets', 90_000, async () => {
    const client = getCoinGeckoClient();
    const marketsRes = await client.coins.markets.get({
      vs_currency: 'usd',
      ids: 'solana,jupiter-exchange-solana,bonk,dogwifcoin,raydium,pyth-network',
      order: 'market_cap_desc',
      sparkline: true,
      price_change_percentage: '24h',
    });

    const assets: NormalizedMarketCoin[] = (marketsRes ?? []).map((c) => ({
      id: c.id ?? '',
      symbol: (c.symbol ?? '').toUpperCase(),
      name: c.name ?? '',
      image: c.image ?? '',
      currentPrice: Number(c.current_price ?? 0),
      marketCap: Number(c.market_cap ?? 0),
      marketCapRank: Number(c.market_cap_rank ?? 0),
      fdv: c.fully_diluted_valuation ? Number(c.fully_diluted_valuation) : null,
      totalVolume: Number(c.total_volume ?? 0),
      priceChange24hPct: Number(c.price_change_percentage_24h ?? 0),
      circulatingSupply: Number(c.circulating_supply ?? 0),
      totalSupply: c.total_supply ? Number(c.total_supply) : null,
      maxSupply: c.max_supply ? Number(c.max_supply) : null,
      sparkline7d: c.sparkline_in_7d?.price ?? [],
      assetKind: ASSET_KIND_MAP[c.id ?? ''] ?? 'token',
    }));

    return {
      assets,
      fetchedAt: new Date().toISOString(),
      endpoints: ['GET /coins/markets'],
    };
  });
}

export async function getCoinOhlcChart(
  coinId = 'solana',
  days: '1' | '7' | '14' | '30' = '7'
): Promise<{
  coinId: string;
  days: string;
  candles: OhlcCandle[];
  fetchedAt: string;
  endpoints: string[];
}> {
  return cachedFetch(`cg:ohlc:${coinId}:${days}`, 120_000, async () => {
    const client = getCoinGeckoClient();
    const raw = (await client.coins.ohlc.get(coinId, {
      vs_currency: 'usd',
      days,
    })) as number[][];

    const candles: OhlcCandle[] = (raw ?? []).slice(-18).map((row) => ({
      timestamp: Number(row[0] ?? 0),
      open: Number(row[1] ?? 0),
      high: Number(row[2] ?? 0),
      low: Number(row[3] ?? 0),
      close: Number(row[4] ?? 0),
    }));

    return {
      coinId,
      days,
      candles,
      fetchedAt: new Date().toISOString(),
      endpoints: [`GET /coins/${coinId}/ohlc?days=${days}`],
    };
  });
}

export async function getTopCategories(): Promise<{
  categories: Array<{
    id: string;
    name: string;
    marketCap: number;
    volume24h: number;
    change24h: number;
  }>;
  fetchedAt: string;
  endpoints: string[];
}> {
  return cachedFetch('cg:categories', 180_000, async () => {
    const client = getCoinGeckoClient();
    const raw = await client.coins.categories.get({ order: 'market_cap_desc' });
    const categories = (raw ?? []).slice(0, 6).map((c) => ({
      id: c.id ?? '',
      name: c.name ?? '',
      marketCap: Number(c.market_cap ?? 0),
      volume24h: Number(c.volume_24h ?? 0),
      change24h: Number(c.market_cap_change_24h ?? 0),
    }));

    return {
      categories,
      fetchedAt: new Date().toISOString(),
      endpoints: ['GET /coins/categories'],
    };
  });
}
