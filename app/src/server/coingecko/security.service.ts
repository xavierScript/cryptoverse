import type { TokenAuditSignal, TokenScoutReport } from '@/engine/types';
import { cachedFetch } from './cache';
import { getCoinGeckoClient } from './client';
import { getSolanaPoolTrades, normalizePoolItem } from './onchain.service';

export const FEATURED_SOLANA_MINTS = [
  {
    symbol: 'JUP',
    name: 'Jupiter',
    mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    note: 'Major Solana DEX aggregator token',
  },
  {
    symbol: 'BONK',
    name: 'Bonk',
    mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    note: 'High-liquidity Solana community token',
  },
  {
    symbol: 'WIF',
    name: 'dogwifhat',
    mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    note: 'Popular Solana meme token',
  },
  {
    symbol: 'RAY',
    name: 'Raydium',
    mint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
    note: 'Core Solana AMM governance token',
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    note: 'Regulated USD stablecoin (note freeze authority!)',
  },
] as const;

function formatUsdCompact(n: number): string {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

/**
 * Runs a 4-endpoint live CoinGecko Solana token audit and translates raw security,
 * pool liquidity, holder concentration, and trade pressure into beginner-friendly plain English.
 */
export async function scoutSolanaToken(mintAddress: string): Promise<TokenScoutReport> {
  const cleanMint = mintAddress.trim();

  return cachedFetch(`cg:solana:scout:${cleanMint}`, 60_000, async () => {
    const client = getCoinGeckoClient();
    const endpoints: string[] = [
      `GET /onchain/networks/solana/tokens/${cleanMint}/info`,
      `GET /onchain/networks/solana/tokens/${cleanMint}/pools`,
    ];

    const [infoRes, poolsRes, topHoldersRes] = await Promise.all([
      client.onchain.networks.tokens.info.get(cleanMint, { network: 'solana' }),
      client.onchain.networks.tokens.pools.get(cleanMint, {
        network: 'solana',
        sort: 'h24_volume_usd_liquidity_desc',
      }),
      client.onchain.networks.tokens.topHolders
        .get(cleanMint, { network: 'solana', holders: '10' })
        .then((res) => {
          endpoints.push(`GET /onchain/networks/solana/tokens/${cleanMint}/top_holders`);
          return res;
        })
        .catch(() => null),
    ]);

    const attr = (infoRes.data?.attributes ?? {}) as unknown as Record<string, unknown>;
    const holdersMeta = (attr.holders ?? {}) as {
      count?: number;
      distribution_percentage?: { top_10?: string };
    };

    const poolsList = ((poolsRes.data ?? []) as unknown as Record<string, unknown>[]).map(
      normalizePoolItem
    );
    const topPool = poolsList[0] ?? null;

    let recentTrades: TokenScoutReport['recentTrades'] = [];
    let recentBuyCount = 0;
    let recentSellCount = 0;

    if (topPool?.address) {
      try {
        const tradeData = await getSolanaPoolTrades(topPool.address);
        endpoints.push(`GET /onchain/networks/solana/pools/${topPool.address}/trades`);
        recentTrades = tradeData.trades.slice(0, 8).map((t) => ({
          kind: t.kind,
          volumeUsd: t.volumeUsd,
          timestamp: t.timestamp,
          txHash: t.txHash,
        }));
        recentBuyCount = tradeData.buyCount;
        recentSellCount = tradeData.sellCount;
      } catch {
        // Pool trades optional if unavailable
      }
    }

    const rawTopHolders = (topHoldersRes?.data?.attributes?.holders ?? []) as unknown as Array<
      Record<string, unknown>
    >;
    const topHolders = rawTopHolders.slice(0, 5).map((h, idx) => ({
      rank: Number(h.rank ?? idx + 1),
      address: String(h.address ?? ''),
      label: h.label ? String(h.label) : null,
      percentage: Number(h.percentage ?? 0),
      valueUsd: h.value ? Number(h.value) : null,
    }));

    const mintAuthority = attr.mint_authority ? String(attr.mint_authority) : null;
    const freezeAuthority = attr.freeze_authority ? String(attr.freeze_authority) : null;
    const holderCount = holdersMeta.count !== undefined ? Number(holdersMeta.count) : null;
    const top10Percentage = holdersMeta.distribution_percentage?.top_10
      ? Number(holdersMeta.distribution_percentage.top_10)
      : topHolders.length > 0
      ? Number(topHolders.reduce((sum, h) => sum + h.percentage, 0).toFixed(2))
      : null;

    const gtScore = attr.gt_score !== undefined && attr.gt_score !== null ? Number(attr.gt_score) : null;

    // Translate each technical signal into plain English for beginners
    const signals: TokenAuditSignal[] = [];

    // 1. Liquidity
    if (!topPool) {
      signals.push({
        key: 'liquidity',
        label: 'Pool Liquidity',
        valueDisplay: 'Unavailable',
        status: 'unavailable',
        plainEnglish:
          'No active Solana DEX pool was found for this address. Without liquidity, you may not be able to swap out cleanly.',
      });
    } else if (topPool.reserveUsd >= 500_000) {
      signals.push({
        key: 'liquidity',
        label: 'Pool Liquidity',
        valueDisplay: formatUsdCompact(topPool.reserveUsd),
        status: 'healthy',
        plainEnglish: `Deep trading liquidity (${formatUsdCompact(topPool.reserveUsd)}) on ${topPool.dex}. Everyday swaps should experience low price impact.`,
      });
    } else if (topPool.reserveUsd >= 50_000) {
      signals.push({
        key: 'liquidity',
        label: 'Pool Liquidity',
        valueDisplay: formatUsdCompact(topPool.reserveUsd),
        status: 'caution',
        plainEnglish: `Moderate liquidity (${formatUsdCompact(topPool.reserveUsd)}). Small trades are fine, but larger swaps could noticeably move the price.`,
      });
    } else {
      signals.push({
        key: 'liquidity',
        label: 'Pool Liquidity',
        valueDisplay: formatUsdCompact(topPool.reserveUsd),
        status: 'warning',
        plainEnglish: `Very shallow liquidity (${formatUsdCompact(topPool.reserveUsd)}). Even a modest buy or sell can trigger sharp slippage.`,
      });
    }

    // 2. Pool Age
    if (!topPool || topPool.ageDays === null) {
      signals.push({
        key: 'pool_age',
        label: 'Pool Age',
        valueDisplay: 'Unavailable',
        status: 'unavailable',
        plainEnglish: 'Pool creation timestamp was not reported by the indexer.',
      });
    } else if (topPool.ageDays >= 30) {
      signals.push({
        key: 'pool_age',
        label: 'Pool Age',
        valueDisplay: `${topPool.ageDays} days`,
        status: 'healthy',
        plainEnglish: `This pool has existed for ${topPool.ageDays} days, showing a longer track record than brand-new launches.`,
      });
    } else if (topPool.ageDays >= 7) {
      signals.push({
        key: 'pool_age',
        label: 'Pool Age',
        valueDisplay: `${topPool.ageDays} days`,
        status: 'caution',
        plainEnglish: `Relatively new pool (${topPool.ageDays} days old). Newer markets tend to have higher volatility.`,
      });
    } else {
      signals.push({
        key: 'pool_age',
        label: 'Pool Age',
        valueDisplay: `${topPool.ageDays} days`,
        status: 'warning',
        plainEnglish: `Very fresh pool (${topPool.ageDays} days old). Newly launched pools carry higher early-stage risk.`,
      });
    }

    // 3. Mint & Freeze Authorities
    if (mintAuthority === null && freezeAuthority === null) {
      signals.push({
        key: 'authorities',
        label: 'Mint & Freeze Authority',
        valueDisplay: 'Unavailable',
        status: 'unavailable',
        plainEnglish: 'Token authority flags were not returned for this mint — verify directly on Solana Explorer before trading.',
      });
    } else {
      const mintEnabled = mintAuthority !== 'no' && mintAuthority !== null;
      const freezeEnabled = freezeAuthority !== 'no' && freezeAuthority !== null;
      if (!mintEnabled && !freezeEnabled) {
        signals.push({
          key: 'authorities',
          label: 'Mint & Freeze Authority',
          valueDisplay: 'Both Revoked',
          status: 'healthy',
          plainEnglish:
            'Neither mint nor freeze authority is active. No one can print extra supply or freeze your token account.',
        });
      } else {
        const flags = [
          mintEnabled ? 'Mint Authority active (new tokens can be created)' : null,
          freezeEnabled ? 'Freeze Authority active (accounts can be frozen)' : null,
        ]
          .filter(Boolean)
          .join(' · ');
        signals.push({
          key: 'authorities',
          label: 'Mint & Freeze Authority',
          valueDisplay: mintEnabled && freezeEnabled ? 'Both Active' : mintEnabled ? 'Mint Active' : 'Freeze Active',
          status: mintEnabled ? 'warning' : 'caution',
          plainEnglish: `${flags}. Regulated stablecoins like USDC keep these for compliance, but on community tokens this warrants extra caution.`,
        });
      }
    }

    // 4. Holder Concentration
    if (top10Percentage === null) {
      signals.push({
        key: 'holders',
        label: 'Top 10 Holder Concentration',
        valueDisplay: 'Unavailable (Beta)',
        status: 'unavailable',
        plainEnglish:
          'Holder distribution data is currently unavailable for this token (CoinGecko Solana holder analytics is in beta). Never assume missing data means safe.',
      });
    } else if (top10Percentage < 30) {
      signals.push({
        key: 'holders',
        label: 'Top 10 Holder Concentration',
        valueDisplay: `${top10Percentage.toFixed(1)}%`,
        status: 'healthy',
        plainEnglish: `Ownership is relatively spread out (top 10 wallets hold ${top10Percentage.toFixed(1)}%).`,
      });
    } else if (top10Percentage < 65) {
      signals.push({
        key: 'holders',
        label: 'Top 10 Holder Concentration',
        valueDisplay: `${top10Percentage.toFixed(1)}%`,
        status: 'caution',
        plainEnglish: `Top 10 wallets hold ${top10Percentage.toFixed(1)}% of supply. Check whether large wallets are exchange/protocol vaults or private whales.`,
      });
    } else {
      signals.push({
        key: 'holders',
        label: 'Top 10 Holder Concentration',
        valueDisplay: `${top10Percentage.toFixed(1)}%`,
        status: 'warning',
        plainEnglish: `High concentration: top 10 wallets control ${top10Percentage.toFixed(1)}% of tokens. A few large holders selling could heavily move the price (verify if any are locked treasury or exchange wallets).`,
      });
    }

    // 5. Recent Trade Pressure
    const totalBuys = topPool?.buys24h ?? recentBuyCount;
    const totalSells = topPool?.sells24h ?? recentSellCount;
    const totalTx = totalBuys + totalSells;
    if (totalTx === 0) {
      signals.push({
        key: 'trade_pressure',
        label: '24h Trading Activity',
        valueDisplay: 'Low / Unavailable',
        status: 'unavailable',
        plainEnglish: 'No recent DEX trades detected in the top pool over the past 24 hours.',
      });
    } else {
      const sellPct = Math.round((totalSells / totalTx) * 100);
      const buyPct = 100 - sellPct;
      signals.push({
        key: 'trade_pressure',
        label: '24h Trading Activity',
        valueDisplay: `${buyPct}% Buys / ${sellPct}% Sells`,
        status: sellPct > 65 ? 'warning' : sellPct > 55 ? 'caution' : 'healthy',
        plainEnglish:
          sellPct > 65
            ? `Heavy recent selling (${totalSells.toLocaleString()} sells vs. ${totalBuys.toLocaleString()} buys in 24h). Worth investigating why traders are exiting.`
            : `Active two-way market (${totalBuys.toLocaleString()} buys and ${totalSells.toLocaleString()} sells in 24h).`,
      });
    }

    const warningCount = signals.filter((s) => s.status === 'warning').length;
    const cautionCount = signals.filter((s) => s.status === 'caution').length;
    const summaryPlainEnglish =
      warningCount >= 2
        ? `Multiple caution flags spotted (${warningCount} high-attention signals). Slow down and review liquidity, authorities, and holder wallets before interacting.`
        : warningCount === 1 || cautionCount >= 2
        ? `Mixed signals — investigate the highlighted metrics below (especially who controls large wallets or authorities) before deciding.`
        : `Core on-chain indicators look healthy across liquidity, trading activity, and authorities — still verify your swap size and slippage.`;

    const poolAttr = (poolsRes.data?.[0]?.attributes ?? {}) as unknown as Record<string, unknown>;

    const formattedTopPool = topPool
      ? {
          name: topPool.name,
          address: topPool.address,
          dex: topPool.dex,
          reserveUsd: topPool.reserveUsd,
          h24VolumeUsd: topPool.h24VolumeUsd,
          poolCreatedAt: topPool.poolCreatedAt,
          ageDays: topPool.ageDays,
          buys24h: topPool.buys24h,
          sells24h: topPool.sells24h,
          priceChange24h: topPool.priceChange24hPct,
        }
      : null;

    return {
      mintAddress: cleanMint,
      name: String(attr.name ?? 'Unknown Solana Token'),
      symbol: String(attr.symbol ?? 'TOKEN').toUpperCase(),
      imageUrl: attr.image_url ? String(attr.image_url) : null,
      priceUsd: topPool?.baseTokenPriceUsd ?? (poolAttr.base_token_price_usd ? Number(poolAttr.base_token_price_usd) : null),
      marketCapUsd: poolAttr.market_cap_usd ? Number(poolAttr.market_cap_usd) : null,
      fdvUsd: poolAttr.fdv_usd ? Number(poolAttr.fdv_usd) : null,
      gtScore,
      gtVerified: attr.gt_verified !== undefined ? Boolean(attr.gt_verified) : null,
      mintAuthority,
      freezeAuthority,
      isHoneypot: (attr.is_honeypot as boolean | string | null) ?? null,
      holderCount,
      top10Percentage,
      topHolders,
      topPool: formattedTopPool,
      recentTrades,
      signals,
      summaryPlainEnglish,
      cautionDisclaimer:
        'Educational analysis powered by live CoinGecko on-chain data. No single indicator guarantees a token is safe — always verify before transacting.',
      fetchedAt: new Date().toISOString(),
      endpoints,
    };
  });
}
