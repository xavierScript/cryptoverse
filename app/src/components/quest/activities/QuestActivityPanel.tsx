'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Coins,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { ActivityType, TokenScoutReport } from '@/engine/types';
import type { MultiFiatQuote, NormalizedMarketCoin, OhlcCandle } from '@/server/coingecko/market.service';
import type { NormalizedPoolTrade, NormalizedSolanaPool } from '@/server/coingecko/onchain.service';
import { useCryptoverseWallet } from '@/components/providers/AppProviders';
import { buildInitializePlayerIx } from '@/solana/program-client';
import { explorerTxUrl } from '@/solana/config';
import { PublicKey, Transaction } from '@solana/web3.js';
import { CandleChartSvg } from './CandleChartSvg';

interface QuestActivityPanelProps {
  activityType: ActivityType;
  data: Record<string, unknown>;
  submitting: boolean;
  onSubmit: (submission: unknown) => void;
}

function fmtUsd(n: number): string {
  if (n >= 1_000_000_000_000) return `$${(n / 1_000_000_000_000).toFixed(2)}T`;
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

interface OptionItem {
  id: string;
  label: string;
  sublabel?: string;
}

export function QuestActivityPanel({
  activityType,
  data,
  submitting,
  onSubmit,
}: QuestActivityPanelProps) {
  const { authenticated, walletAddress, loginWithPrivy, sendDevnetTransaction } =
    useCryptoverseWallet();

  const [selectedOption, setSelectedOption] = useState<string>('');
  const [sortSelections, setSortSelections] = useState<Record<string, string>>({});
  const [checklistIds, setChecklistIds] = useState<string[]>([]);
  const [simTradeUsd, setSimTradeUsd] = useState<number>(3500);
  const [devnetStatus, setDevnetStatus] = useState<string | null>(null);
  const [devnetTx, setDevnetTx] = useState<string | null>(null);
  const [devnetBusy, setDevnetBusy] = useState(false);

  const prompt = String(data.prompt ?? '');
  const options = (data.options ?? []) as OptionItem[];

  // ── 1. Coin vs Token Multi-Sort (World 1 Quest 2) ─────────────────────────
  if (activityType === 'coin_vs_token_sort') {
    const assets = (data.assets ?? []) as NormalizedMarketCoin[];
    const allChosen = assets.length > 0 && assets.every((a) => Boolean(sortSelections[a.id]));

    return (
      <div className="space-y-5">
        <p className="text-sm font-medium leading-relaxed text-slate-200">{prompt}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {assets.map((asset) => {
            const picked = sortSelections[asset.id];
            return (
              <div
                key={asset.id}
                className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {asset.image && (
                      <img src={asset.image} alt={asset.symbol} className="h-8 w-8 rounded-full" />
                    )}
                    <div>
                      <p className="font-bold text-white">{asset.name}</p>
                      <p className="font-mono text-xs text-slate-400">
                        {asset.symbol} · ${asset.currentPrice < 1 ? asset.currentPrice.toFixed(4) : asset.currentPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-emerald-300">
                    {fmtUsd(asset.marketCap)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {(['coin', 'token', 'stablecoin'] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() =>
                        setSortSelections((prev) => ({ ...prev, [asset.id]: kind }))
                      }
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold capitalize transition ${
                        picked === kind
                          ? 'border-emerald-400 bg-emerald-400/20 text-emerald-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      {kind === 'coin' ? 'Native Coin' : kind === 'token' ? 'SPL Token' : 'Stablecoin'}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          disabled={!allChosen || submitting}
          onClick={() => onSubmit(sortSelections)}
          className="cv-glow-btn w-full rounded-xl py-3 text-sm disabled:cursor-not-allowed disabled:opacity-45"
        >
          {submitting ? 'Evaluating against CoinGecko Snapshot…' : 'Verify Classifications'}
        </button>
      </div>
    );
  }

  // ── 2. Slippage & Swap Simulator (World 4 Quest 2) ────────────────────────
  if (activityType === 'slippage_simulator') {
    const pool = data.pool as NormalizedSolanaPool;
    const reserve = Math.max(1000, pool?.reserveUsd ?? 15000);
    const maxSlider = Math.round(Math.min(25_000, reserve * 0.45));
    const clampedTrade = Math.min(simTradeUsd, maxSlider);
    const slippagePct = (clampedTrade / (reserve + clampedTrade)) * 100;
    const safeZone = slippagePct <= 2.0;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
          <span className="font-bold">SIMULATED PRACTICE SWAP</span>
          <span>Live reserve data from CoinGecko · Zero real funds spent</span>
        </div>

        <p className="text-sm font-medium leading-relaxed text-slate-200">{prompt}</p>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Live Solana Pool</p>
              <p className="text-lg font-bold text-white">
                {pool?.name} <span className="text-xs font-normal text-cyan-300">({pool?.dex})</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Live Pool Liquidity</p>
              <p className="font-mono text-lg font-bold text-emerald-300">{fmtUsd(reserve)}</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">Simulated Swap Size (USD)</span>
              <span className="font-mono text-base font-bold text-white">
                ${clampedTrade.toLocaleString()}
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={Math.max(500, maxSlider)}
              step={25}
              value={clampedTrade}
              onChange={(e) => setSimTradeUsd(Number(e.target.value))}
              className="w-full accent-emerald-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[11px] text-slate-400">Estimated Price Impact</p>
              <p
                className={`mt-1 font-mono text-xl font-extrabold ${
                  safeZone ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {slippagePct.toFixed(2)}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[11px] text-slate-400">Execution Verdict</p>
              <p
                className={`mt-1 text-sm font-bold ${
                  safeZone ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {safeZone ? 'Healthy (< 2% Slippage)' : 'Too Large! High Slippage'}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={() => onSubmit({ tradeUsd: clampedTrade })}
          className="cv-glow-btn w-full rounded-xl py-3 text-sm disabled:opacity-45"
        >
          {submitting ? 'Simulating Swap…' : 'Execute Simulated Practice Swap'}
        </button>
      </div>
    );
  }

  // ── 3. Rug-Pull Golem Multi-Signal Checklist Boss (World 5 Boss) ──────────
  if (activityType === 'rugpull_boss') {
    const report = data.report as TokenScoutReport;
    const checklist = (data.checklist ?? []) as Array<{ id: string; label: string }>;

    const toggleItem = (id: string) => {
      setChecklistIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    };

    return (
      <div className="space-y-5">
        <p className="text-sm font-medium leading-relaxed text-slate-200">{prompt}</p>

        {report && (
          <div className="rounded-2xl border border-rose-400/25 bg-slate-950/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {report.imageUrl && (
                  <img src={report.imageUrl} alt={report.symbol} className="h-9 w-9 rounded-full" />
                )}
                <div>
                  <p className="font-bold text-white">
                    {report.name} ({report.symbol})
                  </p>
                  <p className="font-mono text-[11px] text-slate-400">
                    {report.mintAddress.slice(0, 8)}…{report.mintAddress.slice(-6)}
                  </p>
                </div>
              </div>
              <span className="rounded-lg bg-emerald-400/15 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300">
                GT Score: {report.gtScore ? report.gtScore.toFixed(1) : 'N/A'}
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {report.signals.map((sig) => (
                <div
                  key={sig.key}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">{sig.label}</span>
                    <span
                      className={`font-mono font-bold ${
                        sig.status === 'healthy'
                          ? 'text-emerald-300'
                          : sig.status === 'warning'
                          ? 'text-rose-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {sig.valueDisplay}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          {checklist.map((item) => {
            const checked = checklistIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition ${
                  checked
                    ? 'border-emerald-400 bg-emerald-400/15 text-white'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    checked
                      ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                      : 'border-slate-600'
                  }`}
                >
                  {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={checklistIds.length === 0 || submitting}
          onClick={() => onSubmit(checklistIds)}
          className="cv-glow-btn w-full rounded-xl py-3 text-sm disabled:opacity-45"
        >
          {submitting ? 'Auditing Signals…' : 'Strike The Rug-Pull Golem!'}
        </button>
      </div>
    );
  }

  // ── 4. Devnet Practice Lab (World 6 Quest 2) ──────────────────────────────
  if (activityType === 'devnet_tx_lab') {
    const solPriceUsd = Number(data.solPriceUsd ?? 0);
    const feeUsd = Number(data.typicalSolFeeUsd ?? 0);

    const requestAirdrop = async () => {
      if (!walletAddress) return;
      setDevnetBusy(true);
      setDevnetStatus(null);
      try {
        const res = await fetch('/api/solana/airdrop', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ address: walletAddress }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        setDevnetTx(json.signature);
        setDevnetStatus('0.5 Devnet test SOL requested! Confirmation arrives in seconds.');
      } catch (err) {
        setDevnetStatus(err instanceof Error ? err.message : 'Faucet rate-limited.');
      } finally {
        setDevnetBusy(false);
      }
    };

    const initOnchainProfile = async () => {
      if (!walletAddress) return;
      setDevnetBusy(true);
      setDevnetStatus(null);
      try {
        const ix = await buildInitializePlayerIx(new PublicKey(walletAddress));
        const tx = new Transaction().add(ix);
        const sig = await sendDevnetTransaction(tx);
        setDevnetTx(sig);
        setDevnetStatus('On-chain PlayerProfile PDA initialized on Solana Devnet!');
      } catch (err) {
        setDevnetStatus(
          err instanceof Error ? err.message : 'Unable to send Devnet transaction.'
        );
      } finally {
        setDevnetBusy(false);
      }
    };

    return (
      <div className="space-y-5">
        <p className="text-sm font-medium leading-relaxed text-slate-200">{prompt}</p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
            <p className="text-xs text-slate-400">Live SOL Price (CoinGecko)</p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-300">
              ${solPriceUsd.toFixed(2)}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
            <p className="text-xs text-slate-400">Standard Solana Tx Fee (0.000005 SOL)</p>
            <p className="mt-1 font-mono text-2xl font-bold text-cyan-300">
              ${feeUsd.toFixed(5)}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-violet-400/30 bg-violet-500/10 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Wallet className="h-4 w-4 text-emerald-400" />
              <span>Your Solana Devnet Wallet</span>
            </div>
            {walletAddress ? (
              <span className="font-mono text-xs text-emerald-300">
                {walletAddress.slice(0, 6)}…{walletAddress.slice(-6)}
              </span>
            ) : (
              <button
                type="button"
                onClick={loginWithPrivy}
                className="cv-glow-btn rounded-lg px-3 py-1.5 text-xs"
              >
                Sign In with Privy
              </button>
            )}
          </div>

          {walletAddress && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={devnetBusy}
                onClick={requestAirdrop}
                className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
              >
                Request 0.5 Devnet SOL
              </button>
              <button
                type="button"
                disabled={devnetBusy}
                onClick={initOnchainProfile}
                className="rounded-xl border border-violet-400/40 bg-violet-500/20 px-3.5 py-2 text-xs font-bold text-violet-100 hover:bg-violet-500/30 disabled:opacity-50"
              >
                Initialize On-Chain Profile PDA
              </button>
            </div>
          )}

          {devnetStatus && (
            <p className="text-xs text-slate-200">
              {devnetStatus}{' '}
              {devnetTx && (
                <a
                  href={explorerTxUrl(devnetTx, 'devnet')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-emerald-300 underline"
                >
                  View on Explorer <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={() => onSubmit(true)}
          className="cv-glow-btn w-full rounded-xl py-3 text-sm"
        >
          {submitting ? 'Completing Lab…' : 'Complete Devnet Practice Lab (+130 XP)'}
        </button>
      </div>
    );
  }

  // ── 5. Rich Live-Data Panels + Multiple Choice Selection ──────────────────
  const quotes = (data.quotes ?? []) as MultiFiatQuote[];
  const scenarios = (data.scenarios ?? []) as Array<{
    id: string;
    title: string;
    message: string;
  }>;
  const candles = (data.candles ?? []) as OhlcCandle[];
  const poolA = data.poolA as NormalizedSolanaPool | undefined;
  const poolB = data.poolB as NormalizedSolanaPool | undefined;
  const trades = (data.trades ?? []) as NormalizedPoolTrade[];
  const tokens = (data.tokens ?? []) as TokenScoutReport[];
  const singleReport = data.report as TokenScoutReport | undefined;

  const choiceList: OptionItem[] =
    scenarios.length > 0
      ? scenarios.map((s) => ({ id: s.id, label: s.title, sublabel: s.message }))
      : options;

  return (
    <div className="space-y-5">
      {/* Live Global Pulse Widget (World 1 Quest 1) */}
      {activityType === 'global_pulse_check' && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
            <p className="text-[11px] text-slate-400">Global Market Cap</p>
            <p className="mt-1 font-mono text-xl font-bold text-white">
              {fmtUsd(Number(data.totalMarketCapUsd ?? 0))}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
            <p className="text-[11px] text-slate-400">Bitcoin Dominance</p>
            <p className="mt-1 font-mono text-xl font-bold text-emerald-300">
              {Number(data.btcDominancePct ?? 0).toFixed(1)}%
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
            <p className="text-[11px] text-slate-400">Active Cryptocurrencies</p>
            <p className="mt-1 font-mono text-xl font-bold text-cyan-300">
              {Number(data.activeCryptocurrencies ?? 0).toLocaleString()}
            </p>
          </div>
        </div>
      )}

      {/* Multi-Fiat Live Rate Cards (World 2 Quest 1) */}
      {activityType === 'fiat_wallet_lab' && quotes.length > 0 && (
        <div className="space-y-3">
          {walletAddress && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs">
              <span className="font-semibold text-emerald-200">
                Your Privy Solana Devnet Address
              </span>
              <code className="font-mono text-white">
                {walletAddress.slice(0, 8)}…{walletAddress.slice(-6)}
              </code>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            {quotes.map((q) => (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{q.symbol}</span>
                  <span
                    className={`font-mono ${
                      q.usd24hChange >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {q.usd24hChange >= 0 ? '+' : ''}
                    {q.usd24hChange.toFixed(1)}%
                  </span>
                </div>
                <p className="font-mono text-slate-200">USD: ${q.usd.toLocaleString()}</p>
                <p className="font-mono text-cyan-300">EUR: €{q.eur.toLocaleString()}</p>
                <p className="font-mono text-slate-300">GBP: £{q.gbp.toLocaleString()}</p>
                <p className="font-mono text-emerald-300">NGN: ₦{Math.round(q.ngn).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live 7-Day OHLC Candlestick Chart (World 3 Quest 2) */}
      {activityType === 'candle_reader' && (
        <CandleChartSvg candles={candles} symbol={String(data.symbol ?? 'SOL')} />
      )}

      {/* Contrasting Live Solana Megafilter Pools (World 4 Quest 1) */}
      {activityType === 'pool_detective' && poolA && poolB && (
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { tag: 'Pool A', pool: poolA },
            { tag: 'Pool B', pool: poolB },
          ].map(({ tag, pool }) => (
            <div
              key={pool.address}
              className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-cyan-400/15 px-2 py-0.5 font-mono font-bold text-cyan-300">
                  {tag} · {pool.dex}
                </span>
                {pool.ageDays !== null && (
                  <span className="text-slate-400">{pool.ageDays}d old</span>
                )}
              </div>
              <p className="text-base font-bold text-white">{pool.name}</p>
              <div className="flex justify-between pt-1">
                <span className="text-slate-400">Liquidity Reserve</span>
                <strong className="font-mono text-emerald-300">{fmtUsd(pool.reserveUsd)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">24h Volume</span>
                <strong className="font-mono text-white">{fmtUsd(pool.h24VolumeUsd)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live Pool Trades Tape (World 4 Boss) */}
      {activityType === 'sell_pressure_boss' && trades.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white">Live Recent On-Chain Solana Swaps</span>
            <span className="font-mono text-slate-400">Latest {trades.length} trades</span>
          </div>
          <div className="grid max-h-44 gap-1.5 overflow-y-auto pr-1">
            {trades.map((tr, idx) => (
              <div
                key={`${tr.txHash}-${idx}`}
                className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-900/70 px-3 py-1.5 text-xs"
              >
                <span
                  className={`inline-flex items-center gap-1 font-mono font-bold uppercase ${
                    tr.kind === 'buy' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {tr.kind === 'buy' ? (
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  )}
                  {tr.kind}
                </span>
                <span className="font-mono text-white">{fmtUsd(tr.volumeUsd)}</span>
                <span className="font-mono text-[10px] text-slate-400">
                  {new Date(tr.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Authority Comparison (World 5 Quest 1) */}
      {activityType === 'authority_detective' && tokens.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {tokens.map((tok) => (
            <div
              key={tok.mintAddress}
              className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-2 text-xs"
            >
              <div className="flex items-center gap-2">
                {tok.imageUrl && (
                  <img src={tok.imageUrl} alt={tok.symbol} className="h-7 w-7 rounded-full" />
                )}
                <div>
                  <p className="font-bold text-white">
                    {tok.name} ({tok.symbol})
                  </p>
                  <p className="font-mono text-[10px] text-slate-400">
                    GT Score: {tok.gtScore ? tok.gtScore.toFixed(1) : 'N/A'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-400">Mint Authority</span>
                <span
                  className={`inline-flex items-center gap-1 font-mono font-bold ${
                    tok.mintAuthority === 'no' ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {tok.mintAuthority === 'no' ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5" />
                  )}
                  {tok.mintAuthority === 'no' ? 'Revoked' : tok.mintAuthority ?? 'Unavailable'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Freeze Authority</span>
                <span
                  className={`font-mono font-bold ${
                    tok.freezeAuthority === 'no' ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {tok.freezeAuthority === 'no' ? 'Revoked' : tok.freezeAuthority ?? 'Unavailable'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live Whale Concentration Panel (World 5 Quest 2) */}
      {activityType === 'whale_watcher' && singleReport && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white">
              {singleReport.name} ({singleReport.symbol}) Top Holders
            </span>
            <span className="font-mono font-bold text-amber-300">
              Top 10 Hold: {singleReport.top10Percentage?.toFixed(1) ?? 'Beta N/A'}%
            </span>
          </div>
          {singleReport.topHolders.length > 0 ? (
            <div className="space-y-1.5">
              {singleReport.topHolders.slice(0, 4).map((h) => (
                <div key={h.address} className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-slate-300">
                      #{h.rank} {h.address.slice(0, 6)}…{h.address.slice(-4)}
                    </span>
                    <span className="text-cyan-300">{h.percentage.toFixed(2)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500"
                      style={{ width: `${Math.min(100, h.percentage * 2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400">
              Individual top-holder rows are currently unavailable for this token (beta coverage).
            </p>
          )}
        </div>
      )}

      <p className="text-sm font-medium leading-relaxed text-slate-100">{prompt}</p>

      <div className="space-y-2.5">
        {choiceList.map((opt) => {
          const active = selectedOption === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedOption(opt.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-emerald-400 bg-emerald-400/15 shadow-[0_0_20px_rgba(16,245,168,0.18)]'
                  : 'border-slate-800 bg-slate-950/70 hover:border-slate-600 hover:bg-slate-900/80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-white">{opt.label}</p>
                  {opt.sublabel && (
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{opt.sublabel}</p>
                  )}
                </div>
                {active && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />}
              </div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={!selectedOption || submitting}
        onClick={() => onSubmit(selectedOption)}
        className="cv-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm disabled:cursor-not-allowed disabled:opacity-45"
      >
        {activityType.includes('boss') ? (
          <AlertTriangle className="h-4 w-4" />
        ) : (
          <Sparkles className="h-4 w-4" />
        )}
        <span>
          {submitting
            ? 'Checking against live CoinGecko snapshot…'
            : activityType.includes('boss')
            ? 'Launch Boss Strike!'
            : 'Submit Answer'}
        </span>
      </button>

      {activityType === 'valuation_trap' && (
        <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
          <Coins className="h-3.5 w-3.5 text-cyan-400" />
          Hint: Market Cap = Unit Price × Circulating Supply.
        </p>
      )}
    </div>
  );
}
