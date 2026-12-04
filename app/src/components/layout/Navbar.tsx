'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, LogOut, Radar, Shield, Swords, Wallet } from 'lucide-react';
import { useCryptoverseWallet, useProgress } from '@/components/providers/AppProviders';
import { getRankForXp } from '@/engine/progress-store';

const NAV_ITEMS = [
  { href: '/map', label: 'World Map', icon: Compass },
  { href: '/scout', label: 'Token Scout', icon: Radar },
  { href: '/arena', label: 'MagicBlock Arena', icon: Swords },
];

export function Navbar() {
  const pathname = usePathname();
  const { progress } = useProgress();
  const { authenticated, walletAddress, userEmail, loginWithPrivy, logoutWallet } =
    useCryptoverseWallet();

  const rank = getRankForXp(progress.xp);
  const shortWallet = walletAddress
    ? `${walletAddress.slice(0, 4)}…${walletAddress.slice(-4)}`
    : userEmail
    ? userEmail.split('@')[0]
    : null;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#06071a]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="relative h-9 w-9 overflow-hidden rounded-xl ring-2 ring-emerald-400/60 transition group-hover:ring-emerald-300">
            <img
              src="/art/cyber-gecko-avatar.jpg"
              alt="Cryptoverse"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-white">
              CRYPTO<span className="text-emerald-400">VERSE</span>
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-widest text-slate-400 sm:block">
              CoinGecko × Solana Adventure
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  active
                    ? 'bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-400/35'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/map"
            className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs sm:flex"
          >
            <Shield className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-bold text-white">Lv.{rank.level}</span>
            <span className="font-mono text-emerald-300">{progress.xp} XP</span>
          </Link>

          {authenticated ? (
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/35 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-200">
                <Wallet className="h-3.5 w-3.5 text-emerald-400" />
                <span className="font-mono">{shortWallet ?? 'Devnet Ready'}</span>
              </span>
              <button
                type="button"
                onClick={() => logoutWallet()}
                title="Sign out"
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-slate-400 transition hover:border-slate-700 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={loginWithPrivy}
              className="cv-glow-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Bottom-Compact Nav Bar */}
      <div className="flex items-center justify-around border-t border-slate-800/70 px-2 py-1.5 md:hidden">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                active ? 'bg-emerald-400/15 text-emerald-300' : 'text-slate-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </header>
  );
}
