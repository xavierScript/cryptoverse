'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  HelpCircle,
  Radar,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { CoinGeckoAttribution } from '@/components/coingecko/CoinGeckoAttribution';
import { DataInspectorDrawer } from '@/components/coingecko/DataInspectorDrawer';
import { CyberGecko } from '@/components/mascot/CyberGecko';
import { useProgress } from '@/components/providers/AppProviders';
import type { TokenAuditSignal, TokenScoutReport } from '@/engine/types';
import type { NormalizedSolanaPool } from '@/server/coingecko/onchain.service';

const QUICK_MINTS = [
  { symbol: 'JUP', name: 'Jupiter', mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN' },
  { symbol: 'BONK', name: 'Bonk', mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263' },
  { symbol: 'WIF', name: 'dogwifhat', mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm' },
  { symbol: 'RAY', name: 'Raydium', mint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R' },
  { symbol: 'USDC', name: 'USD Coin', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' },
];

function fmtUsd(n: number): string {
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

function signalBadge(status: TokenAuditSignal['status']) {
  switch (status) {
    case 'healthy':
      return {
        cls: 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300',
        Icon: CheckCircle2,
      };
    case 'caution':
      return {
        cls: 'border-amber-400/35 bg-amber-500/10 text-amber-200',
        Icon: AlertTriangle,
      };
    case 'warning':
      return {
        cls: 'border-rose-400/40 bg-rose-500/15 text-rose-200',
        Icon: ShieldAlert,
      };
    default:
      return {
        cls: 'border-slate-700 bg-slate-900/70 text-slate-300',
        Icon: HelpCircle,
      };
  }
}

export function TokenScoutClient() {
  const { progress } = useProgress();
  const [mintInput, setMintInput] = useState(QUICK_MINTS[0].mint);
  const [report, setReport] = useState<TokenScoutReport | null>(null);
  const [trendingPools, setTrendingPools] = useState<NormalizedSolanaPool[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runScout = useCallback(async (mint: string) => {
    const clean = mint.trim();
    if (!clean) return;
    setMintInput(clean);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/coingecko/scout/${encodeURIComponent(clean)}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Token audit failed');
      setReport(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to scout this Solana token');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runScout(QUICK_MINTS[0].mint);
    fetch('/api/coingecko/trending')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.trendingPools)) {
          setTrendingPools(d.trendingPools.slice(0, 4));
        }
      })
      .catch(() => {});
  }, [runScout]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* ── HEADER & SEARCH INPUT ── */}
      <div className="cv-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <CyberGecko
              completedWorldIds={progress.completedWorldIds}
              mood={report ? 'curious' : 'excited'}
              size="md"
            />
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
                <Radar className="h-3 w-3" /> Everyday Pre-Swap Companion
              </div>
              <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
                Cryptoverse Token Scout
              </h1>
              <p className="text-sm text-slate-300">
                Paste any Solana token mint address for a plain-English liquidity, authority,
                holder, and trade-pressure check before you ever swap.
              </p>
            </div>
          </div>
          <CoinGeckoAttribution compact timestamp={report?.fetchedAt} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runScout(mintInput);
          }}
          className="flex flex-col gap-2.5 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={mintInput}
              onChange={(e) => setMintInput(e.target.value)}
              placeholder="Paste a Solana token mint address (e.g. JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN)"
              className="w-full rounded-2xl border border-slate-700 bg-slate-950/90 py-3.5 pl-10 pr-4 font-mono text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none sm:text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="cv-glow-btn inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm disabled:opacity-50"
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Radar className="h-4 w-4" />
            )}
            <span>{loading ? 'Scanning…' : 'Audit Token'}</span>
          </button>
        </form>

        {/* Quick-Pick Tokens & Live Trending Solana Pools */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-400">Popular Solana Mints:</span>
          {QUICK_MINTS.map((item) => (
            <button
              key={item.mint}
              type="button"
              onClick={() => runScout(item.mint)}
              className={`rounded-xl border px-3 py-1 font-semibold transition ${
                mintInput === item.mint
                  ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200'
                  : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-600 hover:text-white'
              }`}
            >
              {item.symbol}
            </button>
          ))}
          {trendingPools.length > 0 && (
            <>
              <span className="ml-2 inline-flex items-center gap-1 font-semibold text-cyan-300">
                <Sparkles className="h-3 w-3" /> Trending:
              </span>
              {trendingPools
                .filter((p) => p.baseTokenAddress)
                .slice(0, 3)
                .map((p) => (
                  <button
                    key={p.address}
                    type="button"
                    onClick={() => p.baseTokenAddress && runScout(p.baseTokenAddress)}
                    className="rounded-xl border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/20"
                  >
                    {p.name.split('/')[0].trim()}
                  </button>
                ))}
            </>
          )}
        </div>
      </div>

      {/* ── ERROR STATE ── */}
      {error && (
        <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-5 text-sm text-amber-100">
          <p className="font-bold">Could not audit this Solana address</p>
          <p className="mt-1 text-xs text-amber-200/90">{error}</p>
        </div>
      )}

      {/* ── REPORT BODY ── */}
      {report && !loading && (
        <div className="space-y-6">
          {/* Token Identity & Summary */}
          <div className="cv-card rounded-3xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
              <div className="flex items-center gap-3.5">
                {report.imageUrl ? (
                  <img
                    src={report.imageUrl}
                    alt={report.symbol}
                    className="h-12 w-12 rounded-2xl ring-2 ring-emerald-400/40"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800 font-bold text-white">
                    {report.symbol.slice(0, 3)}
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white">
                      {report.name}
                    </h2>
                    <span className="rounded-lg bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                      {report.symbol}
                    </span>
                    {report.gtScore !== null && (
                      <span className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-300">
                        GT Score {report.gtScore.toFixed(1)}/100
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-slate-400">{report.mintAddress}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-right">
                {report.priceUsd !== null && (
                  <div>
                    <p className="text-[11px] text-slate-400">Live Price</p>
                    <p className="font-mono text-xl font-bold text-white">
                      ${report.priceUsd < 0.01 ? report.priceUsd.toFixed(6) : report.priceUsd.toFixed(4)}
                    </p>
                  </div>
                )}
                {report.topPool && (
                  <div>
                    <p className="text-[11px] text-slate-400">Top Pool Liquidity</p>
                    <p className="font-mono text-xl font-bold text-emerald-300">
                      {fmtUsd(report.topPool.reserveUsd)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Cyber-Gecko Plain-English Summary */}
            <div className="rounded-2xl border border-cyan-400/25 bg-slate-950/75 p-4 text-sm text-slate-200">
              <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Cyber-Gecko Plain-English Briefing
              </p>
              <p className="leading-relaxed">{report.summaryPlainEnglish}</p>
            </div>

            {/* 5-Signal Plain-English Grid */}
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {report.signals.map((sig) => {
                const { cls, Icon } = signalBadge(sig.status);
                return (
                  <div key={sig.key} className={`rounded-2xl border p-4 space-y-2 ${cls}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                        <Icon className="h-4 w-4 shrink-0" />
                        {sig.label}
                      </span>
                      <span className="font-mono text-xs font-extrabold">{sig.valueDisplay}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-200/95">{sig.plainEnglish}</p>
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-400">{report.cautionDisclaimer}</p>
          </div>

          {/* Top Holders & Recent Trades */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="cv-card rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white">Top Solana Holders</h3>
                <span className="font-mono text-xs text-slate-400">
                  {report.holderCount
                    ? `${report.holderCount.toLocaleString()} total holders`
                    : 'Beta holder coverage'}
                </span>
              </div>
              {report.topHolders.length > 0 ? (
                <div className="space-y-2.5">
                  {report.topHolders.map((h) => (
                    <div key={h.address} className="space-y-1">
                      <div className="flex items-center justify-between font-mono text-xs">
                        <span className="text-slate-300">
                          #{h.rank} {h.address.slice(0, 6)}…{h.address.slice(-4)}
                          {h.label ? ` (${h.label})` : ''}
                        </span>
                        <span className="font-bold text-cyan-300">
                          {h.percentage.toFixed(2)}%
                          {h.valueUsd ? ` · ${fmtUsd(h.valueUsd)}` : ''}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                          style={{ width: `${Math.min(100, h.percentage * 2.5)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Top-holder breakdown was not returned for this mint (CoinGecko Solana holder data
                  is in beta). Missing data should never be assumed safe.
                </p>
              )}
            </div>

            <div className="cv-card rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white">Recent On-Chain Pool Swaps</h3>
                {report.topPool && (
                  <span className="font-mono text-xs text-emerald-300">
                    {report.topPool.name} ({report.topPool.dex})
                  </span>
                )}
              </div>
              {report.recentTrades.length > 0 ? (
                <div className="space-y-1.5">
                  {report.recentTrades.map((tr, i) => (
                    <div
                      key={`${tr.txHash}-${i}`}
                      className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/70 px-3 py-2 text-xs"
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
                      <span className="font-mono font-semibold text-white">
                        {fmtUsd(tr.volumeUsd)}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {new Date(tr.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  No recent DEX trades available for this token’s top pool.
                </p>
              )}
            </div>
          </div>

          <DataInspectorDrawer endpoints={report.endpoints} fetchedAt={report.fetchedAt} />
          <CoinGeckoAttribution timestamp={report.fetchedAt} />
        </div>
      )}
    </div>
  );
}
