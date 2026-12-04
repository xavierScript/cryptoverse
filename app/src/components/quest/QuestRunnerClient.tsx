'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ExternalLink,
  Heart,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { PublicKey, Transaction } from '@solana/web3.js';
import { CoinGeckoAttribution } from '@/components/coingecko/CoinGeckoAttribution';
import { DataInspectorDrawer } from '@/components/coingecko/DataInspectorDrawer';
import { CyberGecko } from '@/components/mascot/CyberGecko';
import { useCryptoverseWallet, useProgress } from '@/components/providers/AppProviders';
import { getQuestsForWorld } from '@/content/quests';
import { getWorldById } from '@/content/worlds';
import type { EvaluationResponse, SnapshotEnvelope } from '@/engine/types';
import { explorerTxUrl } from '@/solana/config';
import {
  buildInitializePlayerIx,
  buildRecordWorldClearIx,
  fetchPlayerProfile,
} from '@/solana/program-client';
import { QuestActivityPanel } from './activities/QuestActivityPanel';

interface QuestRunnerClientProps {
  worldId: number;
}

export function QuestRunnerClient({ worldId }: QuestRunnerClientProps) {
  const world = getWorldById(worldId);
  const quests = getQuestsForWorld(worldId);

  const { progress, completeQuest, markWorldOnchainCleared } = useProgress();
  const { walletAddress, loginWithPrivy, sendDevnetTransaction } = useCryptoverseWallet();

  const [activeIndex, setActiveIndex] = useState(0);
  const [snapshot, setSnapshot] = useState<SnapshotEnvelope<Record<string, unknown>> | null>(null);
  const [loadingSnapshot, setLoadingSnapshot] = useState(true);
  const [snapshotError, setSnapshotError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResponse | null>(null);
  const [bossHp, setBossHp] = useState(100);
  const [hearts, setHearts] = useState(3);

  const [onchainBusy, setOnchainBusy] = useState(false);
  const [onchainTx, setOnchainTx] = useState<string | null>(null);
  const [onchainError, setOnchainError] = useState<string | null>(null);

  const activeQuest = quests[activeIndex];

  const loadSnapshot = useCallback(async (questId: string) => {
    setLoadingSnapshot(true);
    setSnapshotError(null);
    setEvaluation(null);
    setBossHp(100);
    setHearts(3);
    try {
      const res = await fetch(`/api/quests/${questId}/snapshot`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load live CoinGecko data');
      setSnapshot(json);
    } catch (err) {
      setSnapshotError(err instanceof Error ? err.message : 'Unable to reach CoinGecko API');
    } finally {
      setLoadingSnapshot(false);
    }
  }, []);

  useEffect(() => {
    if (activeQuest?.id) {
      loadSnapshot(activeQuest.id);
    }
  }, [activeQuest?.id, loadSnapshot]);

  if (!world || world.status === 'coming_soon' || quests.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">
          {world ? `World ${world.id}: ${world.title} (Coming Soon)` : 'Territory Not Found'}
        </h1>
        <p className="text-sm text-slate-300">
          Worlds 1–6 are fully playable today with live CoinGecko data. Return to the Galaxy Map to
          explore!
        </p>
        <Link href="/map" className="cv-glow-btn inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm">
          <ArrowLeft className="h-4 w-4" /> Back to World Map
        </Link>
      </div>
    );
  }

  const handleEvaluate = async (submission: unknown) => {
    if (!snapshot || !activeQuest) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/quests/${activeQuest.id}/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshotId: snapshot.snapshotId, submission }),
      });
      const result: EvaluationResponse = await res.json();
      if (!res.ok) throw new Error((result as unknown as { error?: string }).error || 'Evaluation failed');
      setEvaluation(result);

      if (result.correct) {
        if (activeQuest.isBoss) setBossHp(0);
        completeQuest(activeQuest.id, world.id, result.xpEarned, activeQuest.isBoss);
      } else {
        setHearts((h) => Math.max(1, h - 1));
      }
    } catch (err) {
      setSnapshotError(err instanceof Error ? err.message : 'Evaluation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordOnChain = async () => {
    if (!walletAddress) {
      loginWithPrivy();
      return;
    }
    setOnchainBusy(true);
    setOnchainError(null);
    try {
      const authority = new PublicKey(walletAddress);
      const existing = await fetchPlayerProfile(authority);
      const tx = new Transaction();
      if (!existing) {
        tx.add(await buildInitializePlayerIx(authority));
      }
      tx.add(await buildRecordWorldClearIx(authority, world.id));
      const sig = await sendDevnetTransaction(tx);
      setOnchainTx(sig);
      markWorldOnchainCleared(world.id);
    } catch (err) {
      setOnchainError(
        err instanceof Error
          ? err.message
          : 'Make sure you have Devnet SOL (grab free SOL in World 6 or faucet.solana.com).'
      );
    } finally {
      setOnchainBusy(false);
    }
  };

  const worldCleared = progress.completedWorldIds.includes(world.id);
  const nextWorldId = world.id < 6 ? world.id + 1 : null;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* ── TERRITORY HEADER & CHAPTER STEPPER ── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/map"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-slate-600 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Map
          </Link>
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-emerald-400">
              World {world.id} · {world.territoryName}
            </p>
            <h1 className="font-[family-name:var(--font-display)] text-xl font-bold text-white sm:text-2xl">
              {world.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {quests.map((q, idx) => {
            const done = progress.completedQuestIds.includes(q.id);
            const isCurrent = idx === activeIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  isCurrent
                    ? q.isBoss
                      ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                      : 'border-emerald-400 bg-emerald-400/20 text-emerald-200'
                    : done
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                    : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : q.isBoss ? (
                  <Skull className="h-3.5 w-3.5" />
                ) : (
                  <span>Q{idx + 1}</span>
                )}
                <span>{q.isBoss ? 'Boss Trial' : `Quest ${idx + 1}`}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── BOSS BATTLE HP HUD ── */}
      {activeQuest.isBoss && (
        <div className="cv-card flex flex-col items-center justify-between gap-4 rounded-2xl border-rose-500/35 p-4 sm:flex-row">
          <div className="flex items-center gap-4">
            {world.bossArt ? (
              <img
                src={world.bossArt}
                alt={world.bossName}
                className="h-16 w-16 rounded-2xl border border-rose-400/50 object-cover shadow-[0_0_24px_rgba(244,63,94,0.35)]"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/15 text-rose-300">
                <Skull className="h-7 w-7" />
              </div>
            )}
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-widest text-rose-400">
                Boss Battle · {world.bossTitle}
              </p>
              <h2 className="text-lg font-extrabold text-white">{world.bossName}</h2>
              <div className="h-2.5 w-52 overflow-hidden rounded-full bg-slate-900 ring-1 ring-rose-500/40">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-500"
                  style={{ width: `${bossHp}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              {[1, 2, 3].map((n) => (
                <Heart
                  key={n}
                  className={`h-5 w-5 ${
                    n <= hearts ? 'fill-emerald-400 text-emerald-400' : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
            <span className="rounded-lg bg-amber-400/15 px-3 py-1 font-mono text-xs font-bold text-amber-300">
              Reward: +{activeQuest.xpReward} XP + {world.gearReward.name}
            </span>
          </div>
        </div>
      )}

      {/* ── MAIN SPLIT CRYPTOZOMBIES-STYLE WORKSPACE ── */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Story Dialogue, Concept Brief & API Provenance */}
        <div className="space-y-4 lg:col-span-5">
          <div className="cv-card rounded-3xl p-5 space-y-4">
            <div className="flex items-start gap-4">
              <CyberGecko
                completedWorldIds={progress.completedWorldIds}
                mood={evaluation?.correct ? 'proud' : activeQuest.dialogue.mood}
                size="md"
              />
              <div className="space-y-1">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                  {activeQuest.chapter}
                </span>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
                  {activeQuest.title}
                </h2>
                <span className="inline-block rounded-md bg-emerald-400/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                  +{activeQuest.xpReward} XP
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-cyan-400/20 bg-slate-950/75 p-4 text-sm leading-relaxed text-slate-200">
              <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                {activeQuest.dialogue.speaker} says:
              </p>
              “{activeQuest.dialogue.text}”
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Plain-English Field Guide
              </p>
              <p className="text-sm leading-relaxed text-slate-300">{activeQuest.conceptBrief}</p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300">
              <strong className="text-white">Mission Objective:</strong> {activeQuest.objective}
            </div>
          </div>

          {snapshot && (
            <DataInspectorDrawer
              endpoints={snapshot.endpoints}
              fetchedAt={snapshot.fetchedAt}
              snapshotId={snapshot.snapshotId}
              snapshotHash={snapshot.snapshotHash}
            />
          )}

          {/* World Clear On-Chain Mastery Card */}
          {worldCleared && (
            <div className="cv-card rounded-2xl border-emerald-400/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-emerald-300">
                <Award className="h-5 w-5" />
                <span className="text-sm font-bold">
                  World {world.id} Cleared — {world.gearReward.name} Equipped!
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Want verifiable proof on Solana Devnet? Record your World {world.id} clear bit in
                your on-chain <code className="text-violet-300">PlayerProfile</code> PDA.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={onchainBusy}
                  onClick={handleRecordOnChain}
                  className="cv-violet-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-50"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>
                    {onchainBusy
                      ? 'Confirming on Devnet…'
                      : progress.onchainClearedWorldIds.includes(world.id)
                      ? 'Recorded On-Chain ✓'
                      : 'Record World Clear On-Chain'}
                  </span>
                </button>
                {onchainTx && (
                  <a
                    href={explorerTxUrl(onchainTx, 'devnet')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 underline"
                  >
                    Solana Explorer <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              {onchainError && <p className="text-xs text-amber-300">{onchainError}</p>}
            </div>
          )}
        </div>

        {/* Right Column: Live CoinGecko Interactive Challenge */}
        <div className="space-y-4 lg:col-span-7">
          <div className="cv-card rounded-3xl p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Interactive Live-Data Mission Lab
              </span>
              <button
                type="button"
                onClick={() => loadSnapshot(activeQuest.id)}
                disabled={loadingSnapshot}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-emerald-400/40 hover:text-white"
              >
                <RefreshCw className={`h-3 w-3 ${loadingSnapshot ? 'animate-spin' : ''}`} />
                <span>Fresh Snapshot</span>
              </button>
            </div>

            {loadingSnapshot ? (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <RefreshCw className="h-7 w-7 animate-spin text-emerald-400" />
                <p className="text-sm font-semibold text-white">
                  Fetching live market snapshot from CoinGecko API…
                </p>
                <p className="font-mono text-xs text-slate-400">
                  {activeQuest.coingeckoEndpoints.join(' · ')}
                </p>
              </div>
            ) : snapshotError ? (
              <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-5 space-y-3 text-sm text-amber-100">
                <p className="font-bold">Unable to fetch live CoinGecko data</p>
                <p className="text-xs text-amber-200/90">{snapshotError}</p>
                <button
                  type="button"
                  onClick={() => loadSnapshot(activeQuest.id)}
                  className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950"
                >
                  Retry Live Fetch
                </button>
              </div>
            ) : snapshot ? (
              <QuestActivityPanel
                key={snapshot.snapshotId}
                activityType={activeQuest.activityType}
                data={snapshot.data}
                submitting={submitting}
                onSubmit={handleEvaluate}
              />
            ) : null}

            {/* Evaluation Feedback Banner */}
            {evaluation && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-5 rounded-2xl border p-4 space-y-2 ${
                  evaluation.correct
                    ? 'border-emerald-400/50 bg-emerald-500/15'
                    : 'border-rose-400/50 bg-rose-500/15'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`font-bold ${
                      evaluation.correct ? 'text-emerald-200' : 'text-rose-200'
                    }`}
                  >
                    {evaluation.headline}
                  </p>
                  {evaluation.correct && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-2.5 py-0.5 text-xs font-extrabold text-slate-950">
                      <Sparkles className="h-3 w-3" /> +{evaluation.xpEarned} XP
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-100">{evaluation.explanation}</p>
                <p className="text-xs text-slate-300">
                  <strong>Key Takeaway:</strong> {evaluation.takeaway}
                </p>

                {evaluation.correct && (
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    {activeIndex < quests.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setActiveIndex((i) => i + 1)}
                        className="cv-glow-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                      >
                        <span>Next Quest</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : world.id === 5 ? (
                      <>
                        <Link
                          href="/scout"
                          className="cv-glow-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                        >
                          <span>Launch Free-Play Token Scout</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href="/worlds/6"
                          className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:border-emerald-400/50"
                        >
                          Continue to World 6 →
                        </Link>
                      </>
                    ) : world.id === 6 ? (
                      <Link
                        href="/arena"
                        className="cv-violet-btn inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs"
                      >
                        <Swords className="h-4 w-4" />
                        <span>Enter MagicBlock ER Arena!</span>
                      </Link>
                    ) : nextWorldId ? (
                      <Link
                        href={`/worlds/${nextWorldId}`}
                        className="cv-glow-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                      >
                        <span>Travel to World {nextWorldId}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : null}
                  </div>
                )}
              </motion.div>
            )}
          </div>

          <CoinGeckoAttribution timestamp={snapshot?.fetchedAt} />
        </div>
      </div>
    </div>
  );
}
