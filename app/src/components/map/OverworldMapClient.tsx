'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Compass,
  Database,
  Lock,
  Play,
  Radar,
  Shield,
  Sparkles,
  Swords,
  Unlock,
  X,
} from 'lucide-react';
import { CoinGeckoAttribution } from '@/components/coingecko/CoinGeckoAttribution';
import { CyberGecko } from '@/components/mascot/CyberGecko';
import { useProgress } from '@/components/providers/AppProviders';
import { getQuestsForWorld } from '@/content/quests';
import { COMING_SOON_WORLDS, PLAYABLE_WORLDS } from '@/content/worlds';
import { getRankForXp } from '@/engine/progress-store';
import type { WorldDefinition } from '@/engine/types';

export function OverworldMapClient() {
  const { progress, toggleExplorerUnlockMode } = useProgress();
  const [previewWorld, setPreviewWorld] = useState<WorldDefinition | null>(null);

  const rank = getRankForXp(progress.xp);
  const xpIntoRank = progress.xp - rank.minXp;
  const xpSpan = Math.max(1, rank.nextXp - rank.minXp);
  const xpPct = Math.min(100, Math.round((xpIntoRank / xpSpan) * 100));

  const isWorldUnlocked = (worldId: number) => {
    if (progress.explorerUnlockMode) return true;
    if (worldId === 1) return true;
    return progress.completedWorldIds.includes(worldId - 1);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      {/* ── TOP EXPLORER HUD ── */}
      <div className="cv-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <CyberGecko
              completedWorldIds={progress.completedWorldIds}
              mood={progress.completedWorldIds.length >= 6 ? 'proud' : 'excited'}
              size="lg"
              showGearTray
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/35">
                  Lv.{rank.level} · {rank.title}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  {progress.completedWorldIds.length}/6 Playable Worlds Cleared
                </span>
              </div>
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
                The Cryptoverse Galaxy Map
              </h1>
              <div className="w-full max-w-xs space-y-1 pt-1">
                <div className="flex justify-between text-[11px] font-mono text-slate-300">
                  <span>{progress.xp} XP</span>
                  <span>Next Rank: {rank.nextXp} XP</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-500"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={toggleExplorerUnlockMode}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                progress.explorerUnlockMode
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                  : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-emerald-400/40 hover:text-white'
              }`}
              title="Judge & Explorer convenience toggle: jump straight into any of Worlds 1-6 without waiting"
            >
              {progress.explorerUnlockMode ? (
                <Unlock className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <Lock className="h-3.5 w-3.5 text-slate-400" />
              )}
              <span>
                {progress.explorerUnlockMode
                  ? 'Explorer Unlock: ALL 6 OPEN'
                  : 'Explorer / Judge Unlock'}
              </span>
            </button>

            <Link
              href="/scout"
              className="inline-flex items-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20"
            >
              <Radar className="h-4 w-4" />
              <span>Token Scout</span>
            </Link>

            <Link
              href="/arena"
              className="cv-violet-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs"
            >
              <Swords className="h-4 w-4" />
              <span>MagicBlock Arena</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── INTERACTIVE OVERWORLD PATH (WORLDS 1–6 PLAYABLE) ── */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-emerald-400" />
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
              Act I · Playable Territories (Worlds 1–6)
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Click any unlocked territory to battle quests powered by live CoinGecko API data
          </span>
        </div>

        {/* Visual Galactic Path Banner (Desktop) */}
        <div className="cv-card relative hidden overflow-hidden rounded-3xl p-6 lg:block">
          <svg
            viewBox="0 0 1000 220"
            className="h-56 w-full"
            aria-label="Interactive Cryptoverse World Map"
          >
            <defs>
              <linearGradient id="starPath" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10F5A8" />
                <stop offset="50%" stopColor="#22D3EE" />
                <stop offset="100%" stopColor="#9945FF" />
              </linearGradient>
            </defs>

            {/* Connecting cosmic trail between Worlds 1-6 */}
            <path
              d="M 85 150 Q 170 45, 250 75 T 415 155 T 580 72 T 745 152 T 915 72"
              fill="none"
              stroke="url(#starPath)"
              strokeWidth="4"
              strokeDasharray="10 8"
              opacity="0.55"
            />

            {PLAYABLE_WORLDS.map((w, i) => {
              const positions = [
                { cx: 85, cy: 150 },
                { cx: 250, cy: 75 },
                { cx: 415, cy: 155 },
                { cx: 580, cy: 72 },
                { cx: 745, cy: 152 },
                { cx: 915, cy: 72 },
              ];
              const pos = positions[i];
              const cleared = progress.completedWorldIds.includes(w.id);
              const unlocked = isWorldUnlocked(w.id);

              return (
                <g key={w.id}>
                  <circle
                    cx={pos.cx}
                    cy={pos.cy}
                    r={unlocked ? 34 : 26}
                    fill={cleared ? 'rgba(16,245,168,0.16)' : unlocked ? 'rgba(34,211,238,0.14)' : 'rgba(15,23,42,0.8)'}
                    stroke={cleared ? '#10F5A8' : unlocked ? w.accentFrom : '#334155'}
                    strokeWidth={unlocked ? 3 : 2}
                  />
                  <text
                    x={pos.cx}
                    y={pos.cy - 3}
                    textAnchor="middle"
                    fill={unlocked ? '#FFFFFF' : '#64748B'}
                    fontSize="13"
                    fontWeight="700"
                  >
                    W{w.id}
                  </text>
                  <text
                    x={pos.cx}
                    y={pos.cy + 14}
                    textAnchor="middle"
                    fill={cleared ? '#10F5A8' : unlocked ? '#CBD5E1' : '#475569'}
                    fontSize="9"
                    fontWeight="600"
                  >
                    {cleared ? 'CLEARED' : unlocked ? 'PLAY' : 'LOCKED'}
                  </text>
                  <text
                    x={pos.cx}
                    y={pos.cy + (i % 2 === 0 ? 52 : -44)}
                    textAnchor="middle"
                    fill="#E2E8F0"
                    fontSize="11"
                    fontWeight="700"
                  >
                    {w.title}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Playable World Cards Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PLAYABLE_WORLDS.map((w) => {
            const worldQuests = getQuestsForWorld(w.id);
            const doneCount = worldQuests.filter((q) =>
              progress.completedQuestIds.includes(q.id)
            ).length;
            const cleared = progress.completedWorldIds.includes(w.id);
            const onchainCleared = progress.onchainClearedWorldIds.includes(w.id);
            const unlocked = isWorldUnlocked(w.id);

            return (
              <motion.div
                key={w.id}
                whileHover={unlocked ? { y: -3 } : undefined}
                className={`cv-card relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 transition ${
                  cleared
                    ? 'border-emerald-400/45'
                    : unlocked
                    ? 'border-cyan-400/35'
                    : 'border-slate-800/90 opacity-75'
                }`}
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-1"
                  style={{
                    background: `linear-gradient(90deg, ${w.accentFrom}, ${w.accentTo})`,
                  }}
                />

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-400">
                      World {w.id} · {w.territoryName}
                    </span>
                    {cleared ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {onchainCleared ? 'On-Chain ✓' : 'Cleared'}
                      </span>
                    ) : unlocked ? (
                      <span className="rounded-full bg-cyan-400/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200">
                        {doneCount}/{worldQuests.length} Quests
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-400">
                        <Lock className="h-3 w-3" /> Locked
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-bold text-white">
                    {w.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-300">{w.tagline}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {w.coingeckoEndpoints.slice(0, 2).map((ep) => (
                      <span
                        key={ep}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-400/20 bg-emerald-950/40 px-2 py-0.5 font-mono text-[10px] text-emerald-200"
                      >
                        <Database className="h-2.5 w-2.5" />
                        {ep.replace('GET ', '')}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
                  <div className="text-xs">
                    <span className="block text-slate-400">Boss: {w.bossName}</span>
                    <span className="font-semibold text-emerald-300">
                      Gear: {w.gearReward.name}
                    </span>
                  </div>

                  {unlocked ? (
                    <Link
                      href={`/worlds/${w.id}`}
                      className="cv-glow-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>{cleared ? 'Replay' : 'Enter'}</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={toggleExplorerUnlockMode}
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-[11px] font-semibold text-slate-300 hover:border-amber-400/50 hover:text-amber-200"
                    >
                      Unlock via Explorer
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ── ACT II: EXPANSION TERRITORIES (WORLDS 7–12 COMING SOON) ── */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-violet-400" />
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
              Act II · Mist-Shrouded Territories (Worlds 7–12 · Coming Soon)
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Click any territory to preview its planned CoinGecko API curriculum
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COMING_SOON_WORLDS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setPreviewWorld(w)}
              className="group relative rounded-2xl border border-dashed border-slate-700/80 bg-slate-950/55 p-5 text-left transition hover:border-violet-400/50 hover:bg-slate-900/70"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-slate-400">
                  WORLD {w.id} · {w.territoryName}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                  <Lock className="h-2.5 w-2.5" /> Coming Soon
                </span>
              </div>
              <h3 className="mt-2 text-lg font-bold text-slate-200 group-hover:text-white">
                {w.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{w.tagline}</p>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                <span>Boss: {w.bossName}</span>
                <span className="font-semibold text-violet-300 group-hover:underline">
                  Preview →
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <CoinGeckoAttribution />

      {/* ── COMING SOON PREVIEW MODAL ── */}
      {previewWorld && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={() => setPreviewWorld(null)}
        >
          <div
            className="cv-card relative w-full max-w-lg rounded-3xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewWorld(null)}
              className="absolute right-4 top-4 rounded-xl border border-slate-700 bg-slate-900 p-1.5 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-300">
              <Shield className="h-3.5 w-3.5" />
              World {previewWorld.id} · Expansion Territory (Coming Soon)
            </span>

            <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold text-white">
              {previewWorld.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {previewWorld.description}
            </p>

            <div className="mt-4 space-y-2 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Planned CoinGecko API Endpoints
              </p>
              <div className="flex flex-wrap gap-1.5">
                {previewWorld.coingeckoEndpoints.map((ep) => (
                  <code
                    key={ep}
                    className="rounded-md border border-emerald-500/25 bg-emerald-950/50 px-2 py-0.5 font-mono text-[11px] text-emerald-200"
                  >
                    {ep}
                  </code>
                ))}
              </div>
              <p className="pt-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                What You’ll Master
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">
                {previewWorld.learningOutcomes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewWorld(null)}
                className="cv-glow-btn rounded-xl px-5 py-2 text-xs"
              >
                Back to Map
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
