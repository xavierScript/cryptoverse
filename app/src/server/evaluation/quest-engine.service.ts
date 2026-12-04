import type { EvaluationResponse, SnapshotEnvelope } from '@/engine/types';
import {
  getCoinOhlcChart,
  getGlobalPulse,
  getMultiFiatPrices,
  getTopCategories,
  getValuationAssets,
} from '@/server/coingecko/market.service';
import {
  getContrastingSolanaPools,
  getSolanaPoolTrades,
} from '@/server/coingecko/onchain.service';
import { FEATURED_SOLANA_MINTS, scoutSolanaToken } from '@/server/coingecko/security.service';
import { createSnapshot, getStoredSnapshot } from '@/server/coingecko/snapshots';

interface AnswerKey {
  type: 'exact' | 'multi_map' | 'boolean_true' | 'threshold_slippage' | 'audit_checklist';
  expected: unknown;
  xpReward: number;
  explanation: string;
  takeaway: string;
}

function fmtUsd(n: number): string {
  if (n >= 1_000_000_000_000) return `$${(n / 1_000_000_000_000).toFixed(2)}T`;
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

/**
 * Generates a live CoinGecko-powered, frozen Snapshot for any of the 18 quests in Worlds 1-6.
 */
export async function generateQuestSnapshot(
  questId: string
): Promise<SnapshotEnvelope<Record<string, unknown>>> {
  switch (questId) {
    // ── WORLD 1: CRYPTO FOUNDATIONS ─────────────────────────────────────────
    case 'w1-q1': {
      const [pulse, catData] = await Promise.all([getGlobalPulse(), getTopCategories()]);
      const leader = pulse.topAssets[0];
      const expected = pulse.btcDominancePct >= 40 ? 'btc_above_40' : 'btc_below_40';
      return createSnapshot(
        [...pulse.endpoints, ...catData.endpoints],
        {
          totalMarketCapUsd: pulse.totalMarketCapUsd,
          totalVolume24hUsd: pulse.totalVolume24hUsd,
          btcDominancePct: pulse.btcDominancePct,
          solDominancePct: pulse.solDominancePct,
          marketCapChange24hPct: pulse.marketCapChange24hPct,
          activeCryptocurrencies: pulse.activeCryptocurrencies,
          fearGreedValue: pulse.fearGreedValue,
          fearGreedSentiment: pulse.fearGreedSentiment,
          categories: catData.categories.slice(0, 4),
          prompt: `Look at the live CoinGecko Global Market feed above. Bitcoin currently represents ${pulse.btcDominancePct.toFixed(1)}% of the entire ${fmtUsd(pulse.totalMarketCapUsd)} crypto market. What does "BTC Dominance" tell a beginner?`,
          options: [
            {
              id: 'share_of_total_cap',
              label: 'Bitcoin’s share of total crypto market capitalization',
              sublabel: `Currently ${pulse.btcDominancePct.toFixed(1)}% of ${fmtUsd(pulse.totalMarketCapUsd)}`,
            },
            {
              id: 'price_multiplier',
              label: 'How many times faster Bitcoin transactions are than Solana',
              sublabel: 'Network speed metric',
            },
            {
              id: 'trading_fee_rate',
              label: 'The percentage fee charged on every crypto purchase',
              sublabel: 'Exchange fee metric',
            },
          ],
          leaderSymbol: leader?.symbol ?? 'BTC',
          _hintExpected: expected,
        },
        {
          type: 'exact',
          expected: 'share_of_total_cap',
          xpReward: 75,
          explanation: `Spot on! Live CoinGecko data shows Bitcoin accounts for ${pulse.btcDominancePct.toFixed(1)}% of the entire ${fmtUsd(pulse.totalMarketCapUsd)} market cap across ${pulse.activeCryptocurrencies.toLocaleString()} cryptocurrencies.`,
          takeaway: 'Market dominance measures what slice of the total crypto pie a single asset holds.',
        } satisfies AnswerKey
      );
    }

    case 'w1-q2': {
      const pulse = await getGlobalPulse();
      const assets = pulse.topAssets.filter((a) =>
        ['bitcoin', 'solana', 'usd-coin', 'jupiter-exchange-solana'].includes(a.id)
      );
      const answerMap: Record<string, string> = {};
      for (const a of assets) {
        answerMap[a.id] = a.assetKind;
      }
      return createSnapshot(
        pulse.endpoints,
        {
          assets,
          prompt:
            'Inspect these 4 live assets from CoinGecko. Classify each one as a Native Coin (runs its own blockchain), a Token (lives on an existing chain like Solana), or a Stablecoin (pegged to $1).',
        },
        {
          type: 'multi_map',
          expected: answerMap,
          xpReward: 90,
          explanation:
            'Bitcoin (BTC) and Solana (SOL) are native coins that secure their own blockchains. USDC is a dollar-pegged stablecoin, and JUP is an SPL token built on Solana.',
          takeaway: 'Coins power their own blockchain; tokens are issued on top of an existing blockchain like Solana.',
        } satisfies AnswerKey
      );
    }

    case 'w1-boss': {
      const pulse = await getGlobalPulse();
      const contenders = pulse.topAssets.slice(0, 4);
      const sortedByVolRatio = [...contenders].sort(
        (a, b) => b.totalVolume / Math.max(1, b.marketCap) - a.totalVolume / Math.max(1, a.marketCap)
      );
      const highestTurnover = sortedByVolRatio[0];
      return createSnapshot(
        pulse.endpoints,
        {
          bossName: 'The Fiat Fog',
          bossHp: 100,
          contenders,
          prompt: `BOSS TRIAL — Inspect these 4 live CoinGecko assets. Which asset currently has the HIGHEST 24-hour trading activity relative to its market cap (Volume ÷ Market Cap)?`,
          options: contenders.map((c) => ({
            id: c.id,
            label: `${c.name} (${c.symbol})`,
            sublabel: `MCap ${fmtUsd(c.marketCap)} · 24h Vol ${fmtUsd(c.totalVolume)}`,
          })),
        },
        {
          type: 'exact',
          expected: highestTurnover?.id ?? 'solana',
          xpReward: 150,
          explanation: `${highestTurnover?.name} (${highestTurnover?.symbol}) leads turnover right now with ${fmtUsd(highestTurnover?.totalVolume ?? 0)} in 24h volume against a ${fmtUsd(highestTurnover?.marketCap ?? 0)} market cap!`,
          takeaway: 'Comparing 24h Volume to Market Cap reveals how actively an asset is actually being traded today.',
        } satisfies AnswerKey
      );
    }

    // ── WORLD 2: WALLETS & DIGITAL OWNERSHIP ────────────────────────────────
    case 'w2-q1': {
      const fiat = await getMultiFiatPrices();
      const sol = fiat.quotes.find((q) => q.id === 'solana') ?? fiat.quotes[0];
      const ngnFor2Sol = Math.round((sol?.ngn ?? 0) * 2);
      const eurFor2Sol = Number(((sol?.eur ?? 0) * 2).toFixed(2));
      return createSnapshot(
        fiat.endpoints,
        {
          quotes: fiat.quotes,
          sampleSolAmount: 2,
          prompt: `Using live CoinGecko multi-fiat rates above, if your Solana wallet holds 2 SOL, roughly how much is that worth in Euros (EUR) right now?`,
          options: [
            {
              id: 'correct_eur',
              label: `€${eurFor2Sol.toLocaleString()}`,
              sublabel: `2 × €${sol?.eur.toFixed(2)} live SOL rate`,
            },
            {
              id: 'half_eur',
              label: `€${(eurFor2Sol * 0.5).toFixed(2)}`,
              sublabel: 'Only 1 SOL value',
            },
            {
              id: 'double_eur',
              label: `€${(eurFor2Sol * 2).toFixed(2)}`,
              sublabel: '4 SOL value',
            },
          ],
          ngnPreview: ngnFor2Sol,
        },
        {
          type: 'exact',
          expected: 'correct_eur',
          xpReward: 85,
          explanation: `Correct! At CoinGecko's live rate of €${sol?.eur.toFixed(2)} per SOL (₦${sol?.ngn.toLocaleString()} in NGN / $${sol?.usd.toFixed(2)} in USD), 2 SOL equals €${eurFor2Sol.toLocaleString()}.`,
          takeaway: 'Your wallet stores token balances on-chain; apps use live price feeds like CoinGecko to show their value in your local currency.',
        } satisfies AnswerKey
      );
    }

    case 'w2-q2': {
      const fiat = await getMultiFiatPrices();
      return createSnapshot(
        fiat.endpoints,
        {
          quotes: fiat.quotes,
          scenarios: [
            {
              id: 'support_dm',
              title: 'Discord "Support Agent" DM',
              message:
                '"Hi! Your Solana wallet failed to sync. Paste your 12-word recovery phrase on this verification page within 10 minutes or your SOL will be locked."',
              safe: false,
            },
            {
              id: 'public_receive',
              title: 'Friend Asking for Your Public Address',
              message:
                '"Hey, send me your Solana public wallet address (e.g. 7xK2...9mQp) so I can send you 15 USDC for dinner."',
              safe: true,
            },
            {
              id: 'airdrop_seed',
              title: 'Mystery "Claim 50 SOL" Website',
              message:
                '"Congratulations! Enter your private key below to unlock 50 free SOL instantly."',
              safe: false,
            },
          ],
          prompt:
            'Which of these three real-world wallet interactions is SAFE to complete?',
        },
        {
          type: 'exact',
          expected: 'public_receive',
          xpReward: 95,
          explanation:
            'Your public address is like an email or bank account number — safe to share to receive funds. Your seed phrase and private key must NEVER be shared with anyone, including "support" or airdrop sites.',
          takeaway: 'Public address = safe to share. Seed phrase / private key = full control of your funds forever.',
        } satisfies AnswerKey
      );
    }

    case 'w2-boss': {
      const fiat = await getMultiFiatPrices();
      const sol = fiat.quotes.find((q) => q.id === 'solana');
      return createSnapshot(
        fiat.endpoints,
        {
          bossName: 'The Phishing Phantom',
          bossHp: 100,
          solPriceUsd: sol?.usd ?? 0,
          prompt:
            'BOSS TRIAL — A popup asks you to sign a transaction. Look closely at the three simulated wallet signature requests below. Which one is the ONLY legitimate, safe Devnet action?',
          options: [
            {
              id: 'safe_memo',
              label: 'Cryptoverse Mastery Proof (Solana Devnet)',
              sublabel: 'Program: Cryptoverse · Network: Devnet · Estimated Fee: 0.000005 SOL · Transfers: None',
            },
            {
              id: 'drain_all',
              label: 'Unknown "Free Mint" Contract (Mainnet)',
              sublabel: 'Transfers: ALL SOL + ALL USDC → 9xBad...Drainer · Unlimited Token Delegate',
            },
            {
              id: 'seed_export',
              label: 'Urgent Security Re-Verification',
              sublabel: 'Requests raw 12-word seed phrase export to external server',
            },
          ],
        },
        {
          type: 'exact',
          expected: 'safe_memo',
          xpReward: 150,
          explanation:
            'You defeated The Phishing Phantom! Always check three things before clicking Approve: the Network (Devnet vs Mainnet), the asset transfers listed in simulation, and the tiny Solana network fee (~0.000005 SOL).',
          takeaway: 'Read the transaction simulation summary every single time before signing.',
        } satisfies AnswerKey
      );
    }

    // ── WORLD 3: THE TOKEN MARKET ───────────────────────────────────────────
    case 'w3-q1': {
      const val = await getValuationAssets();
      const bonk = val.assets.find((a) => a.id === 'bonk') ?? val.assets[val.assets.length - 1];
      const ray =
        val.assets.find((a) => a.id === 'raydium') ??
        val.assets.find((a) => a.id === 'dogwifcoin') ??
        val.assets[1];
      const pair = [bonk, ray].filter(Boolean);
      const largerCap = pair[0].marketCap >= pair[1].marketCap ? pair[0] : pair[1];
      return createSnapshot(
        val.endpoints,
        {
          pair,
          prompt: `THE VALUATION TRAP — Compare ${pair[0].symbol} ($${pair[0].currentPrice < 0.01 ? pair[0].currentPrice.toFixed(6) : pair[0].currentPrice.toFixed(2)}) and ${pair[1].symbol} ($${pair[1].currentPrice < 0.01 ? pair[1].currentPrice.toFixed(6) : pair[1].currentPrice.toFixed(2)}) using live CoinGecko data. Which token actually has the LARGER total Market Capitalization (Price × Circulating Supply)?`,
          options: pair.map((a) => ({
            id: a.id,
            label: `${a.name} (${a.symbol})`,
            sublabel: `Unit Price $${a.currentPrice < 0.01 ? a.currentPrice.toFixed(6) : a.currentPrice.toFixed(3)} · Circulating Supply ${(a.circulatingSupply / 1_000_000).toFixed(1)}M`,
          })),
        },
        {
          type: 'exact',
          expected: largerCap.id,
          xpReward: 100,
          explanation: `${largerCap.name} (${largerCap.symbol}) has the larger Market Cap at ${fmtUsd(largerCap.marketCap)}! A tiny unit price (like $0.00001) does NOT mean a token is "cheap" when trillions of tokens exist.`,
          takeaway: 'Always judge total valuation by Market Cap (Price × Circulating Supply), never unit price alone.',
        } satisfies AnswerKey
      );
    }

    case 'w3-q2': {
      const ohlc = await getCoinOhlcChart('solana', '7');
      const candles = ohlc.candles;
      let maxHighIdx = 0;
      for (let i = 1; i < candles.length; i++) {
        if (candles[i].high > candles[maxHighIdx].high) {
          maxHighIdx = i;
        }
      }
      const peakCandle = candles[maxHighIdx];
      const firstOpen = candles[0]?.open ?? 0;
      const lastClose = candles[candles.length - 1]?.close ?? 0;
      const overallTrend = lastClose >= firstOpen ? 'up' : 'down';

      return createSnapshot(
        ohlc.endpoints,
        {
          coinId: 'solana',
          symbol: 'SOL',
          candles,
          peakHighUsd: peakCandle?.high ?? 0,
          prompt:
            'CANDLE READER — Inspect this live 7-day Solana (SOL) candlestick chart from CoinGecko. Click the candle that reached the HIGHEST price peak, or identify the overall 7-day trend below:',
          options: [
            {
              id: 'up',
              label: 'Overall 7-Day Uptrend (Latest Close ≥ Starting Open)',
              sublabel: `Start $${firstOpen.toFixed(2)} → Latest $${lastClose.toFixed(2)}`,
            },
            {
              id: 'down',
              label: 'Overall 7-Day Downtrend (Latest Close < Starting Open)',
              sublabel: `Start $${firstOpen.toFixed(2)} → Latest $${lastClose.toFixed(2)}`,
            },
          ],
          peakCandleIndex: maxHighIdx,
        },
        {
          type: 'exact',
          expected: overallTrend,
          xpReward: 100,
          explanation: `Great chart reading! SOL started the 7-day window at $${firstOpen.toFixed(2)}, hit a peak wick of $${peakCandle?.high.toFixed(2)}, and most recently closed at $${lastClose.toFixed(2)} (${overallTrend === 'up' ? 'net gain' : 'net decline'}).`,
          takeaway: 'Green candles close higher than they opened; red candles close lower; wicks show the highest and lowest prices touched.',
        } satisfies AnswerKey
      );
    }

    case 'w3-boss': {
      const val = await getValuationAssets();
      const candidates = val.assets.filter((a) => a.fdv && a.fdv > 0 && a.marketCap > 0).slice(0, 3);
      const sortedByGap = [...candidates].sort(
        (a, b) => (b.fdv ?? b.marketCap) / b.marketCap - (a.fdv ?? a.marketCap) / a.marketCap
      );
      const highestDilution = sortedByGap[0] ?? val.assets[0];
      const ratio = ((highestDilution.fdv ?? highestDilution.marketCap) / Math.max(1, highestDilution.marketCap)).toFixed(2);
      return createSnapshot(
        val.endpoints,
        {
          bossName: 'The Unit-Price Mirage',
          bossHp: 100,
          assets: candidates,
          prompt:
            'BOSS TRIAL — Compare Market Cap vs. Fully Diluted Valuation (FDV) on these live Solana ecosystem tokens. Which token currently has the BIGGEST gap between its FDV and Market Cap (meaning more locked tokens still waiting to enter circulation)?',
          options: candidates.map((a) => ({
            id: a.id,
            label: `${a.name} (${a.symbol})`,
            sublabel: `MCap ${fmtUsd(a.marketCap)} · FDV ${fmtUsd(a.fdv ?? a.marketCap)}`,
          })),
        },
        {
          type: 'exact',
          expected: highestDilution.id,
          xpReward: 160,
          explanation: `${highestDilution.name} (${highestDilution.symbol}) has an FDV-to-Market-Cap ratio of ${ratio}× (${fmtUsd(highestDilution.fdv ?? 0)} FDV vs. ${fmtUsd(highestDilution.marketCap)} Market Cap). Knowing unlock supply helps beginners avoid surprise dilution!`,
          takeaway: 'When FDV is much larger than Market Cap, significant locked supply may unlock over time.',
        } satisfies AnswerKey
      );
    }

    // ── WORLD 4: DEX & LIQUIDITY ARENA ──────────────────────────────────────
    case 'w4-q1': {
      const pools = await getContrastingSolanaPools();
      return createSnapshot(
        pools.endpoints,
        {
          poolA: pools.deepPool,
          poolB: pools.shallowPool,
          prompt:
            'LIQUIDITY DETECTIVE — Both of these are REAL live Solana DEX pools pulled via CoinGecko Onchain Megafilter. A user wants to swap $25,000 worth of tokens. Which pool can absorb that trade with much lower price impact?',
          options: [
            {
              id: pools.deepPool.address,
              label: `Pool A: ${pools.deepPool.name} (${pools.deepPool.dex})`,
              sublabel: `Liquidity ${fmtUsd(pools.deepPool.reserveUsd)} · 24h Vol ${fmtUsd(pools.deepPool.h24VolumeUsd)}`,
            },
            {
              id: pools.shallowPool.address,
              label: `Pool B: ${pools.shallowPool.name} (${pools.shallowPool.dex})`,
              sublabel: `Liquidity ${fmtUsd(pools.shallowPool.reserveUsd)} · 24h Vol ${fmtUsd(pools.shallowPool.h24VolumeUsd)}`,
            },
          ],
        },
        {
          type: 'exact',
          expected: pools.deepPool.address,
          xpReward: 110,
          explanation: `Correct! ${pools.deepPool.name} holds ${fmtUsd(pools.deepPool.reserveUsd)} in liquidity reserves compared to only ${fmtUsd(pools.shallowPool.reserveUsd)} in ${pools.shallowPool.name}. A $25K trade in the shallow pool would cause massive slippage!`,
          takeaway: 'Always check pool liquidity before swapping — a trade that is huge compared to pool reserves hurts your execution price.',
        } satisfies AnswerKey
      );
    }

    case 'w4-q2': {
      const pools = await getContrastingSolanaPools();
      const targetPool = pools.shallowPool;
      return createSnapshot(
        pools.endpoints,
        {
          pool: targetPool,
          deepReferencePool: pools.deepPool,
          simulatedNotice: 'SIMULATED PRACTICE — Priced using live CoinGecko pool reserves; no real funds are spent.',
          prompt: `SWAP & SLIPPAGE SIMULATOR — Test different trade sizes against the live reserve (${fmtUsd(targetPool.reserveUsd)}) of ${targetPool.name}. Slide your hypothetical trade size until estimated price impact stays safely UNDER 2%, then execute your simulated practice swap!`,
        },
        {
          type: 'threshold_slippage',
          expected: { maxSlippagePct: 2.0, reserveUsd: targetPool.reserveUsd },
          xpReward: 110,
          explanation: `Smart execution! Keeping your trade size small relative to the pool's ${fmtUsd(targetPool.reserveUsd)} reserves kept simulated slippage under 2%.`,
          takeaway: 'In an AMM liquidity pool, price impact grows rapidly as your trade size approaches the pool’s reserve depth.',
        } satisfies AnswerKey
      );
    }

    case 'w4-boss': {
      const pools = await getContrastingSolanaPools();
      const tradePool = pools.deepPool;
      const tradeTape = await getSolanaPoolTrades(tradePool.address);
      const dominantSide = tradeTape.buyCount >= tradeTape.sellCount ? 'buys' : 'sells';
      return createSnapshot(
        [...pools.endpoints, ...tradeTape.endpoints],
        {
          bossName: 'The Slippage Leviathan',
          bossHp: 100,
          pool: tradePool,
          trades: tradeTape.trades.slice(0, 10),
          buyCount: tradeTape.buyCount,
          sellCount: tradeTape.sellCount,
          buyVolumeUsd: tradeTape.buyVolumeUsd,
          sellVolumeUsd: tradeTape.sellVolumeUsd,
          prompt: `BOSS TRIAL — Inspect the live recent DEX trades on ${tradePool.name} (${tradePool.dex}) from CoinGecko. Looking at the latest ${tradeTape.trades.length} on-chain swaps, which side has MORE individual trades right now?`,
          options: [
            {
              id: 'buys',
              label: 'Buy-Side Dominates (More Buys than Sells)',
              sublabel: 'Count the green BUY vs red SELL badges in the live tape',
            },
            {
              id: 'sells',
              label: 'Sell-Side Dominates (More Sells than Buys)',
              sublabel: 'Count the green BUY vs red SELL badges in the live tape',
            },
          ],
        },
        {
          type: 'exact',
          expected: dominantSide,
          xpReward: 175,
          explanation: `You tamed The Slippage Leviathan! Live CoinGecko DEX trade data shows ${tradeTape.buyCount} buys (${fmtUsd(tradeTape.buyVolumeUsd)}) vs. ${tradeTape.sellCount} sells (${fmtUsd(tradeTape.sellVolumeUsd)}) in the recent window.`,
          takeaway: 'Inspecting live pool trades shows real-time buyer demand vs. seller exit pressure before you swap.',
        } satisfies AnswerKey
      );
    }

    // ── WORLD 5: TOKEN INVESTIGATION & SECURITY CITADEL (SIGNATURE) ─────────
    case 'w5-q1': {
      const [jupReport, usdcReport] = await Promise.all([
        scoutSolanaToken(FEATURED_SOLANA_MINTS[0].mint), // JUP
        scoutSolanaToken(FEATURED_SOLANA_MINTS[4].mint), // USDC
      ]);
      return createSnapshot(
        [...new Set([...jupReport.endpoints, ...usdcReport.endpoints])],
        {
          tokens: [jupReport, usdcReport],
          prompt:
            'AUTHORITY DETECTIVE — Compare live CoinGecko on-chain security metadata for JUP and USDC on Solana. Why does a regulated stablecoin like USDC often keep Mint/Freeze authority active, whereas community tokens are expected to revoke them?',
          options: [
            {
              id: 'compliance_vs_community',
              label:
                'Stablecoin issuers need to mint/burn backed dollars & comply with law, while active mint authority on an unknown meme token lets the creator dilute holders',
              sublabel: 'Context matters when reading security flags',
            },
            {
              id: 'faster_speed',
              label: 'Active mint authority makes Solana transactions 10x faster',
              sublabel: 'Performance setting',
            },
            {
              id: 'always_scam',
              label: 'Any token with freeze authority is automatically a scam, including USDC',
              sublabel: 'Absolute rule',
            },
          ],
        },
        {
          type: 'exact',
          expected: 'compliance_vs_community',
          xpReward: 120,
          explanation:
            'Brilliant security thinking! Live CoinGecko security metadata shows JUP has both authorities revoked, while regulated stablecoins keep issuer controls. Never rely on a single red/green flag without context.',
          takeaway: 'Revoked mint & freeze authorities protect against surprise supply inflation or account freezing on community tokens.',
        } satisfies AnswerKey
      );
    }

    case 'w5-q2': {
      const jupReport = await scoutSolanaToken(FEATURED_SOLANA_MINTS[0].mint);
      const top10 = jupReport.top10Percentage ?? 50;
      return createSnapshot(
        jupReport.endpoints,
        {
          report: jupReport,
          prompt: `WHALE WATCHER — Live CoinGecko Solana holder data shows the Top 10 wallets of ${jupReport.name} (${jupReport.symbol}) currently hold ${top10.toFixed(1)}% of supply. What is the SMARTEST next step when you see high Top-10 concentration?`,
          options: [
            {
              id: 'check_vaults_and_context',
              label:
                'Check whether those top wallets are locked protocol treasuries, DEX pools, or exchange vaults — or unlabeled private wallets that could dump',
              sublabel: 'Investigate wallet labels & context',
            },
            {
              id: 'ignore_holders',
              label: 'Ignore holder concentration completely if the logo looks professional',
              sublabel: 'Design-first approach',
            },
            {
              id: 'buy_immediately',
              label: 'Buy immediately because high concentration guarantees the price will rise',
              sublabel: 'Momentum assumption',
            },
          ],
        },
        {
          type: 'exact',
          expected: 'check_vaults_and_context',
          xpReward: 120,
          explanation: `Exactly right! High top-10 concentration (${top10.toFixed(1)}% on ${jupReport.symbol}) always deserves a closer look: protocol treasuries or exchange cold wallets are very different from an anonymous whale holding 60% of a brand-new meme coin.`,
          takeaway: 'Holder concentration tells you how much price power sits in a small group of wallets.',
        } satisfies AnswerKey
      );
    }

    case 'w5-boss': {
      const bonkReport = await scoutSolanaToken(FEATURED_SOLANA_MINTS[1].mint); // BONK
      return createSnapshot(
        bonkReport.endpoints,
        {
          bossName: 'The Rug-Pull Golem',
          bossHp: 100,
          report: bonkReport,
          prompt: `BOSS TRIAL — Perform a full 4-signal security audit on ${bonkReport.name} (${bonkReport.symbol}) using live CoinGecko Token Info, Top Holders, Pools & Trades. Select ALL TRUE statements backed by the live report to shatter The Rug-Pull Golem!`,
          checklist: [
            {
              id: 'deep_liq',
              label: `Top pool liquidity exceeds $100,000 (${bonkReport.topPool ? fmtUsd(bonkReport.topPool.reserveUsd) : 'Check panel'})`,
              isTrue: (bonkReport.topPool?.reserveUsd ?? 0) > 100_000,
            },
            {
              id: 'mint_revoked',
              label: 'Mint authority is revoked (no new supply can be printed arbitrarily)',
              isTrue: bonkReport.mintAuthority === 'no',
            },
            {
              id: 'guaranteed_profit',
              label: 'A high GeckoTerminal score guarantees the token price will never go down',
              isTrue: false,
            },
            {
              id: 'active_market',
              label: 'Active 24h DEX trading volume is present on Solana',
              isTrue: (bonkReport.topPool?.h24VolumeUsd ?? 0) > 10_000,
            },
          ],
        },
        {
          type: 'audit_checklist',
          expected: [
            (bonkReport.topPool?.reserveUsd ?? 0) > 100_000 ? 'deep_liq' : null,
            bonkReport.mintAuthority === 'no' ? 'mint_revoked' : null,
            (bonkReport.topPool?.h24VolumeUsd ?? 0) > 10_000 ? 'active_market' : null,
          ].filter(Boolean),
          xpReward: 200,
          explanation: `THE RUG-PULL GOLEM SHATTERS! You combined liquidity, authority checks, and live DEX volume — and rejected the trap that any metric guarantees price profit. You've mastered the Token Scout workflow!`,
          takeaway: 'Real due diligence combines multiple independent signals — and never confuses safety checks with guaranteed profits.',
        } satisfies AnswerKey
      );
    }

    // ── WORLD 6: THE SOLANA FRONTIER & MAGICBLOCK ARENA ─────────────────────
    case 'w6-q1': {
      const pools = await getContrastingSolanaPools();
      const topTrending = pools.trendingPools[0] ?? pools.deepPool;
      return createSnapshot(
        pools.endpoints,
        {
          trendingPools: pools.trendingPools.slice(0, 4),
          prompt: `SOLANA TRENDING SCAN — CoinGecko's live Solana Trending Pools feed is streaming real-time DEX activity. Which of these trending Solana pools currently has the HIGHEST 24-hour trading volume?`,
          options: pools.trendingPools.slice(0, 4).map((p) => ({
            id: p.address,
            label: `${p.name} (${p.dex})`,
            sublabel: `Liquidity ${fmtUsd(p.reserveUsd)} · 24h Vol ${fmtUsd(p.h24VolumeUsd)}`,
          })),
          highlightPool: topTrending,
        },
        {
          type: 'exact',
          expected: [...pools.trendingPools.slice(0, 4)].sort(
            (a, b) => b.h24VolumeUsd - a.h24VolumeUsd
          )[0]?.address,
          xpReward: 120,
          explanation:
            'Nice eye! Tracking Solana trending pools lets you spot where real on-chain volume is flowing while checking liquidity right beside it.',
          takeaway: 'Solana’s low fees and high throughput power thousands of active DEX pools tracked live by CoinGecko.',
        } satisfies AnswerKey
      );
    }

    case 'w6-q2': {
      const fiat = await getMultiFiatPrices();
      const sol = fiat.quotes.find((q) => q.id === 'solana');
      return createSnapshot(
        fiat.endpoints,
        {
          solPriceUsd: sol?.usd ?? 0,
          typicalSolFeeSol: 0.000005,
          typicalSolFeeUsd: Number(((sol?.usd ?? 100) * 0.000005).toFixed(6)),
          prompt:
            'DEVNET TRANSACTION LAB — Connect/inspect your Privy Solana Devnet wallet, request free Devnet test SOL if needed, and verify why Solana fees are a fraction of a cent!',
        },
        {
          type: 'boolean_true',
          expected: true,
          xpReward: 130,
          explanation: `At SOL's live CoinGecko price of $${sol?.usd.toFixed(2)}, a standard 5,000-lamport (0.000005 SOL) Solana transaction costs roughly $${((sol?.usd ?? 100) * 0.000005).toFixed(5)}!`,
          takeaway: 'Devnet lets you practice real wallet signatures and on-chain programs using free test SOL before ever touching mainnet.',
        } satisfies AnswerKey
      );
    }

    case 'w6-boss': {
      const pools = await getContrastingSolanaPools();
      return createSnapshot(
        pools.endpoints,
        {
          bossName: 'The MagicBlock Warp Guardian',
          bossHp: 100,
          trendingCount: pools.trendingPools.length,
          prompt:
            'FINAL BOSS GATEWAY — Before you warp into the live MagicBlock Ephemeral Rollups Arena, confirm how Cryptoverse combines Solana L1 + MagicBlock ER for fast, popup-free on-chain duels:',
          options: [
            {
              id: 'er_lifecycle',
              label:
                'Delegate ArenaMatch PDA to MagicBlock ER for ~30ms gasless session-key answers, then Commit & Undelegate final scores permanently to Solana Devnet L1',
              sublabel: 'Real-time ER execution + permanent Solana settlement',
            },
            {
              id: 'offchain_only',
              label: 'Store everything in browser cookies and never touch Solana',
              sublabel: 'No on-chain state',
            },
            {
              id: 'oracle_inside_rust',
              label: 'Make HTTP requests directly from inside a Solana Rust smart contract',
              sublabel: 'Not possible on Solana validators',
            },
          ],
        },
        {
          type: 'exact',
          expected: 'er_lifecycle',
          xpReward: 200,
          explanation:
            'WARP GATE UNLOCKED! Your ArenaMatch PDA delegates to MagicBlock ER for sub-second, popup-free gameplay and settles permanently back to Solana Devnet L1. Head into the Arena now!',
          takeaway: 'Ephemeral Rollups unlock real-time on-chain games while keeping Solana L1 as the verifiable settlement layer.',
        } satisfies AnswerKey
      );
    }

    default:
      throw new Error(`Unknown quest ID: ${questId}`);
  }
}

/**
 * Evaluates a player's submission against the exact frozen CoinGecko snapshot
 * created when the quest started.
 */
export function evaluateQuestSubmission(
  snapshotId: string,
  submission: unknown
): EvaluationResponse {
  const stored = getStoredSnapshot<Record<string, unknown>, AnswerKey>(snapshotId);
  if (!stored) {
    throw new Error('Quest snapshot expired or not found. Refresh the quest to fetch a fresh CoinGecko snapshot.');
  }

  const key = stored.answerKey;
  let correct = false;

  switch (key.type) {
    case 'exact': {
      correct = String(submission) === String(key.expected);
      break;
    }
    case 'multi_map': {
      const expectedMap = key.expected as Record<string, string>;
      const submittedMap = (submission ?? {}) as Record<string, string>;
      const keys = Object.keys(expectedMap);
      correct =
        keys.length > 0 && keys.every((k) => submittedMap[k] === expectedMap[k]);
      break;
    }
    case 'threshold_slippage': {
      const cfg = key.expected as { maxSlippagePct: number; reserveUsd: number };
      const tradeUsd = Number((submission as { tradeUsd?: number })?.tradeUsd ?? 0);
      if (tradeUsd > 0 && cfg.reserveUsd > 0) {
        const estimatedSlippagePct = (tradeUsd / (cfg.reserveUsd + tradeUsd)) * 100;
        correct = estimatedSlippagePct <= cfg.maxSlippagePct;
      }
      break;
    }
    case 'audit_checklist': {
      const expectedIds = [...(key.expected as string[])].sort();
      const submittedIds = Array.isArray(submission)
        ? [...submission.map(String)].sort()
        : [];
      correct =
        expectedIds.length === submittedIds.length &&
        expectedIds.every((val, i) => val === submittedIds[i]);
      break;
    }
    case 'boolean_true': {
      correct = Boolean(submission);
      break;
    }
  }

  return {
    correct,
    score: correct ? 100 : 0,
    xpEarned: correct ? key.xpReward : 0,
    headline: correct ? 'Quest Clear! Cyber-Gecko Approves!' : 'Not quite — check the live CoinGecko clues!',
    explanation: correct
      ? key.explanation
      : 'Take another look at the live numbers in the CoinGecko data panel and try again. Every detail you need is right on screen!',
    takeaway: key.takeaway,
    snapshotId,
  };
}
