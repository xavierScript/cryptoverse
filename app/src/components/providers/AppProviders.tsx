'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { PrivyProvider, usePrivy } from '@privy-io/react-auth';
import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import type { PlayerLocalProgress } from '@/engine/types';
import { DEFAULT_PROGRESS, loadProgress, saveProgress } from '@/engine/progress-store';
import { SOLANA_RPC_URL } from '@/solana/config';

// ── Progress Context ──────────────────────────────────────────────────────────

interface ProgressContextValue {
  progress: PlayerLocalProgress;
  completeQuest: (questId: string, worldId: number, xpEarned: number, isBoss: boolean) => void;
  markWorldOnchainCleared: (worldId: number) => void;
  recordArenaResult: (score: number, won: boolean) => void;
  toggleExplorerUnlockMode: () => void;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<PlayerLocalProgress>(DEFAULT_PROGRESS);

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const updateProgress = useCallback(
    (updater: (prev: PlayerLocalProgress) => PlayerLocalProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveProgress(next);
        return next;
      });
    },
    []
  );

  const completeQuest = useCallback(
    (questId: string, worldId: number, xpEarned: number, isBoss: boolean) => {
      updateProgress((prev) => {
        const alreadyDone = prev.completedQuestIds.includes(questId);
        const completedQuestIds = alreadyDone
          ? prev.completedQuestIds
          : [...prev.completedQuestIds, questId];
        const completedWorldIds =
          isBoss && !prev.completedWorldIds.includes(worldId)
            ? [...prev.completedWorldIds, worldId]
            : prev.completedWorldIds;

        return {
          ...prev,
          completedQuestIds,
          completedWorldIds,
          xp: alreadyDone ? prev.xp : prev.xp + xpEarned,
          lastActiveAt: new Date().toISOString(),
        };
      });
    },
    [updateProgress]
  );

  const markWorldOnchainCleared = useCallback(
    (worldId: number) => {
      updateProgress((prev) => ({
        ...prev,
        onchainClearedWorldIds: prev.onchainClearedWorldIds.includes(worldId)
          ? prev.onchainClearedWorldIds
          : [...prev.onchainClearedWorldIds, worldId],
        lastActiveAt: new Date().toISOString(),
      }));
    },
    [updateProgress]
  );

  const recordArenaResult = useCallback(
    (score: number, won: boolean) => {
      updateProgress((prev) => ({
        ...prev,
        bestArenaScore: Math.max(prev.bestArenaScore, score),
        arenaWins: prev.arenaWins + (won ? 1 : 0),
        xp: prev.xp + (won ? 150 : 50),
        lastActiveAt: new Date().toISOString(),
      }));
    },
    [updateProgress]
  );

  const toggleExplorerUnlockMode = useCallback(() => {
    updateProgress((prev) => ({
      ...prev,
      explorerUnlockMode: !prev.explorerUnlockMode,
    }));
  }, [updateProgress]);

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_PROGRESS);
    saveProgress(DEFAULT_PROGRESS);
  }, []);

  const value = useMemo(
    () => ({
      progress,
      completeQuest,
      markWorldOnchainCleared,
      recordArenaResult,
      toggleExplorerUnlockMode,
      resetProgress,
    }),
    [
      progress,
      completeQuest,
      markWorldOnchainCleared,
      recordArenaResult,
      toggleExplorerUnlockMode,
      resetProgress,
    ]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside AppProviders');
  return ctx;
}

// ── Unified Wallet Context (Privy Embedded Solana Devnet + External Phantom/Solflare) ──

interface InjectedSolanaProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  publicKey?: { toBase58: () => string };
  connect: () => Promise<{ publicKey: { toBase58: () => string } }>;
  disconnect: () => Promise<void>;
  signTransaction: (tx: Transaction) => Promise<Transaction>;
  signAndSendTransaction?: (tx: Transaction) => Promise<{ signature: string }>;
}

interface WalletContextValue {
  isPrivyConfigured: boolean;
  ready: boolean;
  authenticated: boolean;
  walletAddress: string | null;
  walletSource: 'privy' | 'external' | 'none';
  userEmail: string | null;
  loginWithPrivy: () => void;
  connectInjectedWallet: () => Promise<void>;
  logoutWallet: () => Promise<void>;
  sendDevnetTransaction: (tx: Transaction) => Promise<string>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function getInjectedProvider(): InjectedSolanaProvider | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    phantom?: { solana?: InjectedSolanaProvider };
    solflare?: InjectedSolanaProvider;
    solana?: InjectedSolanaProvider;
  };
  return w.phantom?.solana ?? w.solflare ?? w.solana ?? null;
}

function WalletBridgeWithPrivy({ children }: { children: React.ReactNode }) {
  const { ready, authenticated, user, login, logout } = usePrivy();
  const [injectedAddress, setInjectedAddress] = useState<string | null>(null);

  const privySolanaAddress = useMemo(() => {
    const linked = (user?.linkedAccounts ?? []) as Array<{
      type?: string;
      chainType?: string;
      address?: string;
    }>;
    const solAccount = linked.find(
      (a) => a.type === 'wallet' && a.chainType === 'solana' && a.address
    );
    return solAccount?.address ?? null;
  }, [user]);

  const userEmail = useMemo(() => {
    return user?.email?.address ?? user?.google?.email ?? null;
  }, [user]);

  const connectInjectedWallet = useCallback(async () => {
    const provider = getInjectedProvider();
    if (!provider) {
      login();
      return;
    }
    const res = await provider.connect();
    setInjectedAddress(res.publicKey.toBase58());
  }, [login]);

  const logoutWallet = useCallback(async () => {
    setInjectedAddress(null);
    if (authenticated) {
      await logout();
    }
  }, [authenticated, logout]);

  const walletAddress = privySolanaAddress ?? injectedAddress;
  const walletSource: 'privy' | 'external' | 'none' = privySolanaAddress
    ? 'privy'
    : injectedAddress
    ? 'external'
    : 'none';

  const sendDevnetTransaction = useCallback(
    async (tx: Transaction): Promise<string> => {
      const conn = new Connection(SOLANA_RPC_URL, 'confirmed');
      const provider = getInjectedProvider();

      if (provider && walletAddress) {
        if (!provider.publicKey) {
          await provider.connect();
        }
        const payer = new PublicKey(provider.publicKey?.toBase58() ?? walletAddress);
        const { blockhash } = await conn.getLatestBlockhash('confirmed');
        tx.recentBlockhash = blockhash;
        tx.feePayer = payer;

        if (provider.signAndSendTransaction) {
          const { signature } = await provider.signAndSendTransaction(tx);
          await conn.confirmTransaction(signature, 'confirmed');
          return signature;
        }
        const signed = await provider.signTransaction(tx);
        const sig = await conn.sendRawTransaction(signed.serialize());
        await conn.confirmTransaction(sig, 'confirmed');
        return sig;
      }

      throw new Error(
        'Connect Phantom/Solflare or enable Solana signing in your Privy dashboard to broadcast Devnet transactions.'
      );
    },
    [walletAddress]
  );

  const value = useMemo<WalletContextValue>(
    () => ({
      isPrivyConfigured: true,
      ready,
      authenticated: authenticated || Boolean(injectedAddress),
      walletAddress,
      walletSource,
      userEmail,
      loginWithPrivy: () => login(),
      connectInjectedWallet,
      logoutWallet,
      sendDevnetTransaction,
    }),
    [
      ready,
      authenticated,
      injectedAddress,
      walletAddress,
      walletSource,
      userEmail,
      login,
      connectInjectedWallet,
      logoutWallet,
      sendDevnetTransaction,
    ]
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

function WalletBridgeFallback({ children }: { children: React.ReactNode }) {
  const [injectedAddress, setInjectedAddress] = useState<string | null>(null);

  const connectInjectedWallet = useCallback(async () => {
    const provider = getInjectedProvider();
    if (!provider) {
      throw new Error('No browser Solana wallet detected. Install Phantom/Solflare or configure NEXT_PUBLIC_PRIVY_APP_ID.');
    }
    const res = await provider.connect();
    setInjectedAddress(res.publicKey.toBase58());
  }, []);

  const logoutWallet = useCallback(async () => {
    setInjectedAddress(null);
  }, []);

  const sendDevnetTransaction = useCallback(
    async (tx: Transaction): Promise<string> => {
      const provider = getInjectedProvider();
      if (!provider) {
        throw new Error('Install Phantom or Solflare (or configure Privy) to sign Solana Devnet transactions.');
      }
      if (!provider.publicKey) {
        await provider.connect();
      }
      const conn = new Connection(SOLANA_RPC_URL, 'confirmed');
      const { blockhash } = await conn.getLatestBlockhash('confirmed');
      tx.recentBlockhash = blockhash;
      tx.feePayer = new PublicKey(provider.publicKey!.toBase58());
      const signed = await provider.signTransaction(tx);
      const sig = await conn.sendRawTransaction(signed.serialize());
      await conn.confirmTransaction(sig, 'confirmed');
      return sig;
    },
    []
  );

  const value = useMemo<WalletContextValue>(
    () => ({
      isPrivyConfigured: false,
      ready: true,
      authenticated: Boolean(injectedAddress),
      walletAddress: injectedAddress,
      walletSource: injectedAddress ? 'external' : 'none',
      userEmail: null,
      loginWithPrivy: () => {
        connectInjectedWallet().catch(() => {});
      },
      connectInjectedWallet,
      logoutWallet,
      sendDevnetTransaction,
    }),
    [injectedAddress, connectInjectedWallet, logoutWallet, sendDevnetTransaction]
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useCryptoverseWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useCryptoverseWallet must be used inside AppProviders');
  return ctx;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const privyAppId = process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim();
  const hasValidPrivy = Boolean(
    privyAppId && privyAppId !== 'your_privy_app_id_here' && privyAppId.length > 8
  );

  if (hasValidPrivy && privyAppId) {
    return (
      <PrivyProvider
        appId={privyAppId}
        config={{
          loginMethods: ['email', 'google', 'wallet'],
          appearance: {
            theme: 'dark',
            accentColor: '#10F5A8',
            walletChainType: 'solana-only',
            landingHeader: 'Enter the Cryptoverse',
          },
          embeddedWallets: {
            solana: {
              createOnLogin: 'users-without-wallets',
            },
          },
        }}
      >
        <ProgressProvider>
          <WalletBridgeWithPrivy>{children}</WalletBridgeWithPrivy>
        </ProgressProvider>
      </PrivyProvider>
    );
  }

  return (
    <ProgressProvider>
      <WalletBridgeFallback>{children}</WalletBridgeFallback>
    </ProgressProvider>
  );
}
