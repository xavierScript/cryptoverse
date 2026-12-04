'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  Database,
  Lock,
  Radar,
  ShieldCheck,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { CoinGeckoAttribution } from '@/components/coingecko/CoinGeckoAttribution';
import { CyberGecko } from '@/components/mascot/CyberGecko';
import { useCryptoverseWallet, useProgress } from '@/components/providers/AppProviders';
import { COMING_SOON_WORLDS, PLAYABLE_WORLDS } from '@/content/worlds';
import type { GlobalPulseData } from '@/server/coingecko/market.service';

function fmtCompactUsd(n: number): string {
  if (n >= 1_000_000_000_000) return `$${(n / 1_000_000_000_000).toFixed(2)}T`;
  if (n >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  return `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export function LandingClient() {
  const { progress } = useProgress();
  const { authenticated, loginWithPrivy } = useCryptoverseWallet();
  const [pulse, setPulse] = useState<GlobalPulseData | null>(null);
  const [pulseError, setPulseError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/coingecko/pulse')
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Unable to load live pulse');
        if (active) setPulse(data);
      })
      .catch((err) => {
        if (active) setPulseError(err instanceof Error ? err.message : 'CoinGecko pulse offline');
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="relative">
      {/* ── HERO SECTION (CryptoZombies-Inspired Cosmic Adventure Stage) ── */}
      <section className="relative overflow-hidden border-b border-slate-800/70">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="space-y-6 lg:col-span-6"
          >
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Powered by CoinGecko Analyst API × Solana × MagicBlock</span>
            </div>

            <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Master Crypto &amp; Solana by Playing With{' '}
              <span className="bg-gradient-to-r from-emerald-300 via-cyan-300 to-violet-400 bg-clip-text text-transparent">
                Live Markets
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Meet <strong className="text-emerald-300">Cyber-Gecko</strong>. Conquer 6 interactive
              worlds powered by real CoinGecko prices, Solana DEX pools, and token security data —
              no wallet required to start, zero jargon, and real-time on-chain Arena duels on{' '}
              <strong className="text-violet-300">MagicBlock Ephemeral Rollups</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/map"
                className="cv-glow-btn inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm sm:text-base"
              >
                <Compass className="h-4 w-4" />
                <span>
                  {progress.completedQuestIds.length > 0
                    ? 'Continue Adventure'
                    : 'Start Adventure Free'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/scout"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/80 px-5 py-3.5 text-sm font-semibold text-white transition hover:border-emerald-400/50 hover:bg-slate-800/80 sm:text-base"
              >
                <Radar className="h-4 w-4 text-emerald-400" />
                <span>Try Token Scout</span>
              </Link>

              {!authenticated && (
                <button
                  type="button"
                  onClick={loginWithPrivy}
                  className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-3 text-sm font-semibold text-slate-300 underline decoration-slate-600 underline-offset-4 transition hover:text-emerald-300"
                >
                  Sign in with Privy (auto Solana Devnet wallet)
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Zero funds risked — 100% Devnet &amp; live data
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-4 w-4 text-cyan-400" />
                14 live CoinGecko Analyst endpoints
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-violet-400" />
                ~30ms MagicBlock ER Boss Duels
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55 }}
            className="relative lg:col-span-6"
          >
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-emerald-400/20 via-cyan-400/10 to-violet-500/25 blur-2xl" />
            <div className="relative overflow-hidden rounded-3xl border border-emerald-400/25 bg-[#06071a] shadow-2xl">
              <img
                src="/art/cyber-gecko-hero.jpg"
                alt="Cyber-Gecko Explorer at the Cryptoverse Citadel Gate"
                className="h-auto w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#06071a] via-[#06071a]/75 to-transparent p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                      Your Evolving Companion
                    </p>
                    <p className="text-sm font-bold text-white">
                      Beat 6 Worlds → Unlock 6 Artifacts &amp; Mint Verifiable Solana Mastery
                    </p>
                  </div>
                  <Link
                    href="/arena"
                    className="cv-violet-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
                  >
                    <Swords className="h-3.5 w-3.5" />
                    <span>Enter Arena</span>
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── LIVE COINGECKO PULSE BAR ── */}
      <section className="border-b border-slate-800/80 bg-slate-950/75">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Market Pulse
              </span>

              {pulse ? (
                <>
                  <span className="text-slate-300">
                    Global Cap:{' '}
                    <strong className="font-mono text-white">
                      {fmtCompactUsd(pulse.totalMarketCapUsd)}
                    </strong>
                  </span>
                  <span className="text-slate-300">
                    BTC Dom:{' '}
                    <strong className="font-mono text-cyan-300">
                      {pulse.btcDominancePct.toFixed(1)}%
                    </strong>
                  </span>
                  {pulse.topAssets.slice(0, 4).map((coin) => (
                    <span
                      key={coin.id}
                      className="hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1 font-mono text-xs md:inline-flex"
                    >
                      <span className="font-bold text-white">{coin.symbol}</span>
                      <span className="text-slate-200">
                        ${coin.currentPrice < 1 ? coin.currentPrice.toFixed(4) : coin.currentPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </span>
                      <span
                        className={
                          coin.priceChange24hPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }
                      >
                        {coin.priceChange24hPct >= 0 ? '+' : ''}
                        {coin.priceChange24hPct.toFixed(1)}%
                      </span>
                    </span>
                  ))}
                </>
              ) : pulseError ? (
                <span className="text-amber-300">
                  Configure <code>COINGECKO_PRO_API_KEY</code> in <code>app/.env.local</code> to
                  stream live data.
                </span>
              ) : (
                <span className="text-slate-400">Connecting to CoinGecko Analyst API…</span>
              )}
            </div>

            <CoinGeckoAttribution compact timestamp={pulse?.fetchedAt} />
          </div>
        </div>
      </section>

      {/* ── THREE PILLARS: LEARN · SCOUT · DUEL ── */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              Not Another Passive Crypto Course
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
              Real CoinGecko Data Is the Gameplay
            </h2>
          </div>
          <Link
            href="/map"
            className="text-sm font-semibold text-emerald-300 hover:text-emerald-200"
          >
            Explore all 12 territories →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="cv-card rounded-2xl p-6">
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/30">
              <Compass className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-white">1. Conquer 6 Playable Worlds</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Investigate live global market caps, read real 7-day SOL candlesticks, compare Solana
              DEX pools pulled via CoinGecko Megafilter, and defeat Bosses with HP bars.
            </p>
          </div>

          <div className="cv-card rounded-2xl p-6">
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-rose-400/15 text-rose-300 ring-1 ring-rose-400/30">
              <Radar className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-white">2. Everyday Token Scout</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Paste any Solana token mint before you ever swap. Get plain-English verdicts on
              liquidity, pool age, mint/freeze authority, top-10 holders, and live buy/sell
              pressure.
            </p>
          </div>

          <div className="cv-card rounded-2xl p-6">
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-violet-400/15 text-violet-300 ring-1 ring-violet-400/30">
              <Swords className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-white">3. MagicBlock ER Speed Arena</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Race Solo Blitz or 1v1 PvP on a live 5-round CoinGecko snapshot. Your{' '}
              <code className="text-violet-300">ArenaMatch</code> PDA delegates to MagicBlock ER for
              ~30ms popup-free answers, then settles permanently to Solana Devnet.
            </p>
          </div>
        </div>
      </section>

      {/* ── 12-WORLD ROADMAP PREVIEW + EVOLVING CYBER-GECKO ── */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="cv-card rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 border-b border-slate-800/80 pb-6 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <CyberGecko completedWorldIds={progress.completedWorldIds} size="md" />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-cyan-300">
                  12-World Expandable Universe
                </p>
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white">
                  6 Worlds Live Today · 6 Territories Coming Soon
                </h2>
              </div>
            </div>
            <Link
              href="/map"
              className="cv-glow-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
            >
              <span>Open Interactive Map</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PLAYABLE_WORLDS.map((w) => (
              <Link
                key={w.id}
                href={`/worlds/${w.id}`}
                className="group rounded-2xl border border-slate-800 bg-slate-950/60 p-4 transition hover:border-emerald-400/50 hover:bg-slate-900/80"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-emerald-400/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                    WORLD {w.id} · LIVE
                  </span>
                  <span className="text-[11px] text-slate-400">{w.difficulty}</span>
                </div>
                <h3 className="mt-2 text-base font-bold text-white group-hover:text-emerald-300">
                  {w.title}
                </h3>
                <p className="mt-1 text-xs text-slate-400">{w.tagline}</p>
                <p className="mt-2.5 text-[11px] font-medium text-cyan-300">
                  Gear Reward: {w.gearReward.name}
                </p>
              </Link>
            ))}
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {COMING_SOON_WORLDS.map((w) => (
              <Link
                key={w.id}
                href="/map"
                className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-3 opacity-75 transition hover:border-slate-600 hover:opacity-100"
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>WORLD {w.id}</span>
                  <Lock className="h-3 w-3" />
                </div>
                <p className="mt-1 text-xs font-bold text-slate-200">{w.title}</p>
                <p className="mt-0.5 text-[10px] text-slate-500">Coming Soon</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-8">
          <CoinGeckoAttribution timestamp={pulse?.fetchedAt} />
        </div>
      </section>
    </div>
  );
}
