'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Flame,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { Keypair, PublicKey, Transaction } from '@solana/web3.js';
import { CoinGeckoAttribution } from '@/components/coingecko/CoinGeckoAttribution';
import { DataInspectorDrawer } from '@/components/coingecko/DataInspectorDrawer';
import { CyberGecko } from '@/components/mascot/CyberGecko';
import { useCryptoverseWallet, useProgress } from '@/components/providers/AppProviders';
import type { ArenaRoomPublic } from '@/engine/types';
import { explorerTxUrl } from '@/solana/config';
import {
  buildCreateArenaMatchIx,
  buildDelegateArenaMatchIx,
  buildInitializePlayerIx,
  buildSettlePlayerArenaIx,
  fetchPlayerProfile,
  finalizeArenaMatchOnEr,
  submitArenaAnswerOnEr,
} from '@/solana/program-client';

interface ErTxLog {
  step: string;
  sig: string;
  cluster: 'devnet' | 'er';
  latencyMs?: number;
}

export function ArenaClient() {
  const { progress, recordArenaResult } = useProgress();
  const { walletAddress, loginWithPrivy, sendDevnetTransaction } = useCryptoverseWallet();

  const [room, setRoom] = useState<ArenaRoomPublic | null>(null);
  const [role, setRole] = useState<'p1' | 'p2'>('p1');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [roundStartTs, setRoundStartTs] = useState<number>(Date.now());
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect: boolean;
    explanation: string;
    gainedScore: number;
  } | null>(null);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // MagicBlock Ephemeral Rollup on-chain session state
  const sessionKeypairRef = useRef<Keypair | null>(null);
  const [erEnabled, setErEnabled] = useState(false);
  const [erBusy, setErBusy] = useState(false);
  const [erStatusMsg, setErStatusMsg] = useState<string | null>(null);
  const [txLogs, setTxLogs] = useState<ErTxLog[]>([]);
  const [recordedWin, setRecordedWin] = useState(false);

  // Poll PvP room state so both browser tabs stay synced in real time
  useEffect(() => {
    if (!room || room.mode !== 'PvpDuel' || room.status === 'Finished') return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/arena/rooms/${room.code}`, { cache: 'no-store' });
        if (res.ok) {
          const updated: ArenaRoomPublic = await res.json();
          setRoom(updated);
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [room]);

  const startRoom = async (mode: 'SoloBlitz' | 'PvpDuel') => {
    setLoading(true);
    setError(null);
    setLastFeedback(null);
    setTxLogs([]);
    setErEnabled(false);
    setErStatusMsg(null);
    setRecordedWin(false);

    try {
      const playerLabel = walletAddress
        ? `${walletAddress.slice(0, 4)}…${walletAddress.slice(-4)}`
        : 'Guest Cyber-Gecko';
      const res = await fetch('/api/arena/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, playerOne: playerLabel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to forge CoinGecko Arena room');
      setRole('p1');
      setRoom(data);
      setRoundStartTs(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start Arena room');
    } finally {
      setLoading(false);
    }
  };

  const joinRoom = async () => {
    const code = joinCodeInput.trim().toUpperCase();
    if (code.length !== 4) {
      setError('Enter a 4-letter PvP Room Code.');
      return;
    }
    setLoading(true);
    setError(null);
    setLastFeedback(null);
    setTxLogs([]);
    setErEnabled(false);
    setRecordedWin(false);

    try {
      const playerLabel = walletAddress
        ? `${walletAddress.slice(0, 4)}…${walletAddress.slice(-4)}`
        : 'Challenger Gecko';
      const res = await fetch(`/api/arena/rooms/${code}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', playerTwo: playerLabel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not join room');
      setRole('p2');
      setRoom(data);
      setRoundStartTs(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join PvP room');
    } finally {
      setLoading(false);
    }
  };

  /**
   * 1-Click MagicBlock Ephemeral Rollup Activation:
   * Creates ArenaMatch PDA on Solana Devnet L1 bound to the live CoinGecko SHA-256 snapshotHash
   * + a browser-ephemeral Session Keypair, then delegates the PDA to MagicBlock ER (~30ms, zero popups).
   */
  const activateMagicBlockEr = async () => {
    if (!room) return;
    if (!walletAddress) {
      loginWithPrivy();
      return;
    }
    setErBusy(true);
    setErStatusMsg('Creating ArenaMatch PDA & delegating to MagicBlock ER on Solana Devnet…');
    try {
      const authority = new PublicKey(walletAddress);
      const sessionKp = Keypair.generate();
      sessionKeypairRef.current = sessionKp;

      const createIx = await buildCreateArenaMatchIx({
        playerOne: authority,
        matchIdHex: room.matchIdHex,
        mode: room.mode,
        snapshotHashHex: room.snapshotHash,
        sessionKey: sessionKp.publicKey,
      });
      const delegateIx = await buildDelegateArenaMatchIx({
        payer: authority,
        matchIdHex: room.matchIdHex,
      });

      const tx = new Transaction().add(createIx, delegateIx);
      const sig = await sendDevnetTransaction(tx);

      setErEnabled(true);
      setErStatusMsg(
        'Delegated to MagicBlock ER! Every round now signs silently via your ephemeral Session Key (~30ms, zero wallet popups).'
      );
      setTxLogs((prev) => [
        ...prev,
        { step: 'Create & Delegate ArenaMatch PDA (L1 → MagicBlock ER)', sig, cluster: 'devnet' },
      ]);

      await fetch(`/api/arena/rooms/${room.code}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'tx_meta', delegationTx: sig }),
      });
    } catch (err) {
      setErStatusMsg(
        err instanceof Error
          ? `ER activation note: ${err.message}. You can still complete the live CoinGecko duel below!`
          : 'Make sure you have Devnet SOL to delegate on-chain.'
      );
    } finally {
      setErBusy(false);
    }
  };

  const handleAnswer = useCallback(
    async (optionId: string) => {
      if (!room || submittingAnswer) return;
      const myRound = role === 'p1' ? room.p1Round : room.p2Round;
      if (myRound >= room.questions.length) return;

      setSubmittingAnswer(true);
      const elapsedMs = Math.max(250, Date.now() - roundStartTs);

      try {
        const res = await fetch(`/api/arena/rooms/${room.code}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'answer',
            playerRole: role,
            roundIndex: myRound,
            selectedOptionId: optionId,
            responseMs: elapsedMs,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Answer submission failed');

        setLastFeedback({
          isCorrect: json.isCorrect,
          explanation: json.explanation,
          gainedScore: json.gainedScore,
        });
        setRoom(json.room);
        setRoundStartTs(Date.now());

        // If MagicBlock ER is active, also fire the zero-popup ephemeral session-key tx to ER!
        if (erEnabled && sessionKeypairRef.current) {
          try {
            const erRes = await submitArenaAnswerOnEr({
              sessionKeypair: sessionKeypairRef.current,
              matchIdHex: room.matchIdHex,
              roundIndex: myRound,
              isCorrect: json.isCorrect,
              responseMs: elapsedMs,
            });
            setTxLogs((prev) => [
              ...prev,
              {
                step: `Round ${myRound + 1} Answer on MagicBlock ER (Session Key)`,
                sig: erRes.signature,
                cluster: 'er',
                latencyMs: erRes.latencyMs,
              },
            ]);
          } catch {
            // Keep duel flowing smoothly even if ER RPC has transient hiccup
          }
        }

        if (json.room.status === 'Finished' && !recordedWin) {
          const myScore = role === 'p1' ? json.room.p1Score : json.room.p2Score;
          const oppScore = role === 'p1' ? json.room.p2Score : json.room.p1Score;
          recordArenaResult(myScore, myScore >= oppScore);
          setRecordedWin(true);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to submit answer');
      } finally {
        setSubmittingAnswer(false);
      }
    },
    [room, role, roundStartTs, submittingAnswer, erEnabled, recordedWin, recordArenaResult]
  );

  const commitAndSettleToSolana = async () => {
    if (!room || !walletAddress) return;
    setErBusy(true);
    setErStatusMsg('Committing & undelegating ArenaMatch from MagicBlock ER back to Solana Devnet L1…');
    try {
      if (sessionKeypairRef.current) {
        const commitSig = await finalizeArenaMatchOnEr({
          sessionKeypair: sessionKeypairRef.current,
          matchIdHex: room.matchIdHex,
        });
        setTxLogs((prev) => [
          ...prev,
          { step: 'Commit & Undelegate ArenaMatch (ER → Solana Devnet L1)', sig: commitSig, cluster: 'er' },
        ]);
      }

      const authority = new PublicKey(walletAddress);
      const profile = await fetchPlayerProfile(authority);
      const settleTx = new Transaction();
      if (!profile) {
        settleTx.add(await buildInitializePlayerIx(authority));
      }
      settleTx.add(
        await buildSettlePlayerArenaIx({ authority, matchIdHex: room.matchIdHex })
      );
      const settleSig = await sendDevnetTransaction(settleTx);

      setTxLogs((prev) => [
        ...prev,
        { step: 'Settle Final Score into PlayerProfile PDA (Solana Devnet L1)', sig: settleSig, cluster: 'devnet' },
      ]);
      setErStatusMsg('Match committed & settled permanently onto Solana Devnet L1!');
    } catch (err) {
      setErStatusMsg(err instanceof Error ? err.message : 'Settlement error');
    } finally {
      setErBusy(false);
    }
  };

  const myRound = room ? (role === 'p1' ? room.p1Round : room.p2Round) : 0;
  const currentQuestion = room?.questions[myRound];
  const myScore = room ? (role === 'p1' ? room.p1Score : room.p2Score) : 0;
  const oppScore = room ? (role === 'p1' ? room.p2Score : room.p1Score) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* ── ARENA HEADER ── */}
      <div className="cv-card rounded-3xl p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <CyberGecko
              completedWorldIds={progress.completedWorldIds}
              mood={room?.status === 'Finished' ? 'proud' : 'excited'}
              size="md"
            />
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/20 px-3 py-0.5 text-[11px] font-bold text-violet-300 ring-1 ring-violet-400/35">
                <Zap className="h-3 w-3 text-emerald-400" />
                Anchor 1.1 × MagicBlock Ephemeral Rollups × CoinGecko Snapshot
              </div>
              <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
                Cryptoverse Speed Arena
              </h1>
              <p className="text-sm text-slate-300">
                5 rapid-fire rounds forged from a live CoinGecko snapshot. Race Solo Blitz or 1v1
                PvP with sub-second session-key execution on MagicBlock ER.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2 text-center">
              <span className="block text-[10px] text-slate-400">Arena Wins</span>
              <strong className="font-mono text-base text-emerald-300">{progress.arenaWins}</strong>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2 text-center">
              <span className="block text-[10px] text-slate-400">Best Score</span>
              <strong className="font-mono text-base text-cyan-300">
                {progress.bestArenaScore}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 p-4 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* ── MODE SELECTOR LOBBY ── */}
      {!room && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="cv-card flex flex-col justify-between rounded-3xl p-6 space-y-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-300">
                <Flame className="h-3.5 w-3.5" /> Instant Single-Player Mode
              </span>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white">
                Solo Blitz vs. Cyber-Bot
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                No second player required! Race through 5 live CoinGecko market, liquidity &amp;
                security rounds and optionally delegate your{' '}
                <code className="text-violet-300">ArenaMatch</code> PDA to MagicBlock ER right away.
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => startRoom('SoloBlitz')}
              className="cv-glow-btn inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm disabled:opacity-50"
            >
              {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Swords className="h-4 w-4" />}
              <span>{loading ? 'Forging Live CoinGecko Snapshot…' : 'Launch Solo Blitz'}</span>
            </button>
          </div>

          <div className="cv-card flex flex-col justify-between rounded-3xl p-6 space-y-5">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/20 px-3 py-1 text-xs font-bold text-violet-300">
                <Users className="h-3.5 w-3.5" /> Real-Time 1v1 Multiplayer
              </span>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white">
                1v1 Live PvP Duel
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Create a 4-letter Room Code and share it (or open a second browser tab!) so both
                players race on the exact same SHA-256-locked CoinGecko snapshot.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => startRoom('PvpDuel')}
                className="cv-violet-btn inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm disabled:opacity-50"
              >
                <Swords className="h-4 w-4" />
                <span>Create 1v1 PvP Room</span>
              </button>

              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="4-LETTER CODE"
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-center font-mono text-sm font-bold uppercase tracking-widest text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={joinRoom}
                  className="rounded-xl border border-violet-400/40 bg-violet-500/20 px-5 py-2.5 text-xs font-bold text-violet-100 hover:bg-violet-500/30"
                >
                  Join Duel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ACTIVE OR FINISHED ARENA ROOM ── */}
      {room && (
        <div className="space-y-5">
          {/* MagicBlock Ephemeral Rollup Telemetry Bar */}
          <div className="cv-card rounded-2xl border-violet-400/35 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="rounded-lg bg-violet-500/20 px-2.5 py-1 font-mono font-bold text-violet-200">
                  ROOM {room.code}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(room.code);
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
                >
                  <Copy className="h-3 w-3" />
                  {copiedCode ? 'Copied!' : 'Copy Code'}
                </button>
                <span className="font-mono text-[11px] text-slate-400">
                  Snapshot SHA-256: {room.snapshotHash.slice(0, 14)}…
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!erEnabled ? (
                  <button
                    type="button"
                    disabled={erBusy}
                    onClick={activateMagicBlockEr}
                    className="cv-violet-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs disabled:opacity-50"
                  >
                    <Zap className="h-3.5 w-3.5 text-emerald-300" />
                    <span>
                      {erBusy
                        ? 'Delegating PDA to ER…'
                        : walletAddress
                        ? 'Delegate Match to MagicBlock ER'
                        : 'Sign In to Enable MagicBlock ER'}
                    </span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    MagicBlock ER Active · Session Key Ready
                  </span>
                )}
              </div>
            </div>

            {erStatusMsg && <p className="text-xs text-slate-200">{erStatusMsg}</p>}
          </div>

          {/* Live Scoreboard & HP Bars */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="cv-card rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-300">
                  {room.playerOne} {role === 'p1' ? '(You)' : ''}
                </span>
                <span className="font-mono text-lg font-extrabold text-white">
                  {room.p1Score} pts
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
                  style={{ width: `${room.p1Hp}%` }}
                />
              </div>
              <div className="flex justify-between font-mono text-[11px] text-slate-400">
                <span>HP: {room.p1Hp}/100</span>
                <span>Round {Math.min(5, room.p1Round)}/5</span>
              </div>
            </div>

            <div className="cv-card rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-violet-300">
                  {room.playerTwo ?? 'Waiting for Player 2…'} {role === 'p2' ? '(You)' : ''}
                </span>
                <span className="font-mono text-lg font-extrabold text-white">
                  {room.p2Score} pts
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-rose-400 transition-all duration-300"
                  style={{ width: `${room.p2Hp}%` }}
                />
              </div>
              <div className="flex justify-between font-mono text-[11px] text-slate-400">
                <span>HP: {room.p2Hp}/100</span>
                <span>Round {Math.min(5, room.p2Round)}/5</span>
              </div>
            </div>
          </div>

          {/* Waiting for Player 2 (PvP) */}
          {room.status === 'Waiting' ? (
            <div className="cv-card rounded-3xl p-8 text-center space-y-3">
              <RefreshCw className="mx-auto h-7 w-7 animate-spin text-violet-400" />
              <h3 className="text-xl font-bold text-white">
                Share Room Code <span className="font-mono text-emerald-300">{room.code}</span>
              </h3>
              <p className="text-sm text-slate-300">
                Open a second browser window on <code>/arena</code> and enter{' '}
                <strong className="font-mono text-white">{room.code}</strong> to launch the live 1v1
                duel on this exact CoinGecko snapshot!
              </p>
            </div>
          ) : room.status === 'Finished' || !currentQuestion ? (
            /* Victory / Settlement Card */
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="cv-card rounded-3xl border-emerald-400/40 p-7 text-center space-y-4"
            >
              <Trophy className="mx-auto h-12 w-12 text-amber-300" />
              <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">
                {myScore >= oppScore ? 'Arena Victory!' : 'Duel Complete!'}
              </h2>
              <p className="text-sm text-slate-300">
                Final Score: <strong className="font-mono text-emerald-300">{myScore} pts</strong>{' '}
                vs. <strong className="font-mono text-violet-300">{oppScore} pts</strong>
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {erEnabled && walletAddress && (
                  <button
                    type="button"
                    disabled={erBusy}
                    onClick={commitAndSettleToSolana}
                    className="cv-violet-btn inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm disabled:opacity-50"
                  >
                    <Shield className="h-4 w-4" />
                    <span>
                      {erBusy ? 'Settling to Solana L1…' : 'Commit ER & Settle on Solana Devnet'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setRoom(null)}
                  className="cv-glow-btn inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Play Another Match</span>
                </button>
              </div>
            </motion.div>
          ) : (
            /* Live Round Question Card */
            <div className="cv-card rounded-3xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-400/15 px-3 py-1 font-mono text-xs font-bold text-emerald-300">
                  ROUND {myRound + 1} / 5 · {currentQuestion.category}
                </span>
                <span className="font-mono text-[11px] text-cyan-300">
                  {currentQuestion.contextMetric}
                </span>
              </div>

              <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-white sm:text-2xl">
                {currentQuestion.prompt}
              </h3>

              <div className="grid gap-3">
                {currentQuestion.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={submittingAnswer}
                    onClick={() => handleAnswer(opt.id)}
                    className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 text-left transition hover:border-emerald-400 hover:bg-emerald-400/10 disabled:opacity-50"
                  >
                    <p className="text-sm font-bold text-white">{opt.label}</p>
                    {opt.sublabel && (
                      <p className="mt-1 font-mono text-xs text-slate-400">{opt.sublabel}</p>
                    )}
                  </button>
                ))}
              </div>

              {lastFeedback && (
                <div
                  className={`rounded-xl border px-4 py-3 text-xs ${
                    lastFeedback.isCorrect
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                  }`}
                >
                  <strong>
                    {lastFeedback.isCorrect
                      ? `Direct Hit! +${lastFeedback.gainedScore} pts — `
                      : 'Missed! -20 HP — '}
                  </strong>
                  {lastFeedback.explanation}
                </div>
              )}
            </div>
          )}

          {/* On-Chain L1 & MagicBlock ER Transaction Audit Trail */}
          {txLogs.length > 0 && (
            <div className="cv-card rounded-2xl p-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-violet-300">
                Live On-Chain Solana Devnet &amp; MagicBlock ER Execution Log
              </p>
              <div className="space-y-1.5">
                {txLogs.map((log, i) => (
                  <div
                    key={`${log.sig}-${i}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 text-xs"
                  >
                    <span className="text-slate-200">
                      {log.step}
                      {log.latencyMs !== undefined && (
                        <span className="ml-2 rounded bg-emerald-400/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                          {log.latencyMs}ms ER
                        </span>
                      )}
                    </span>
                    <a
                      href={explorerTxUrl(log.sig, log.cluster)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-cyan-300 hover:underline"
                    >
                      {log.sig.slice(0, 8)}… <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          <DataInspectorDrawer
            endpoints={room.endpoints}
            fetchedAt={room.fetchedAt}
            snapshotId={room.snapshotId}
            snapshotHash={room.snapshotHash}
          />
        </div>
      )}

      <CoinGeckoAttribution timestamp={room?.fetchedAt} />
    </div>
  );
}
