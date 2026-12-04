'use client';

import React from 'react';
import { Compass, Eye, Radar, ShieldCheck, Waves, Zap } from 'lucide-react';
import { PLAYABLE_WORLDS } from '@/content/worlds';

interface CyberGeckoProps {
  completedWorldIds: number[];
  mood?: 'curious' | 'excited' | 'alert' | 'proud';
  size?: 'sm' | 'md' | 'lg';
  showGearTray?: boolean;
}

const GEAR_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Compass,
  ShieldCheck,
  Eye,
  Waves,
  Radar,
  Zap,
};

const MOOD_RING: Record<NonNullable<CyberGeckoProps['mood']>, string> = {
  curious: 'ring-cyan-400/60 shadow-[0_0_24px_rgba(34,211,238,0.35)]',
  excited: 'ring-emerald-400/70 shadow-[0_0_28px_rgba(16,245,168,0.45)]',
  alert: 'ring-rose-400/70 shadow-[0_0_28px_rgba(244,63,94,0.45)]',
  proud: 'ring-violet-400/80 shadow-[0_0_30px_rgba(153,69,255,0.5)]',
};

const SIZE_CLASSES: Record<NonNullable<CyberGeckoProps['size']>, string> = {
  sm: 'h-12 w-12',
  md: 'h-16 w-16',
  lg: 'h-24 w-24',
};

export function CyberGecko({
  completedWorldIds,
  mood = 'excited',
  size = 'md',
  showGearTray = false,
}: CyberGeckoProps) {
  const hasWarpAura = completedWorldIds.includes(6);

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="relative">
        {hasWarpAura && (
          <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-tr from-emerald-400 via-cyan-400 to-violet-500 opacity-50 blur-md animate-pulse" />
        )}
        <div
          className={`relative overflow-hidden rounded-2xl ring-2 ${MOOD_RING[mood]} ${SIZE_CLASSES[size]} bg-slate-900`}
        >
          <img
            src="/art/cyber-gecko-avatar.jpg"
            alt="Cyber-Gecko Explorer Mascot"
            className="h-full w-full object-cover"
          />
        </div>
        <span className="absolute -bottom-1.5 -right-1.5 rounded-full border border-slate-900 bg-emerald-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
          {completedWorldIds.length}/6
        </span>
      </div>

      {showGearTray && (
        <div className="flex flex-wrap justify-center gap-1.5">
          {PLAYABLE_WORLDS.map((w) => {
            const unlocked = completedWorldIds.includes(w.id);
            const Icon = GEAR_ICONS[w.gearReward.iconName] ?? Zap;
            return (
              <div
                key={w.gearReward.id}
                title={
                  unlocked
                    ? `Equipped: ${w.gearReward.name} (${w.gearReward.description})`
                    : `Locked Gear: Beat World ${w.id} (${w.title}) to unlock ${w.gearReward.name}`
                }
                className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                  unlocked
                    ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-800 bg-slate-900/60 text-slate-500 opacity-60'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span className="hidden sm:inline">{w.gearReward.name}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
