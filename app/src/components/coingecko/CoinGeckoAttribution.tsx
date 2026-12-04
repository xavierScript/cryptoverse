import React from 'react';
import { ExternalLink } from 'lucide-react';

interface CoinGeckoAttributionProps {
  compact?: boolean;
  timestamp?: string;
}

export function CoinGeckoAttribution({ compact = false, timestamp }: CoinGeckoAttributionProps) {
  const formattedTime = timestamp
    ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  if (compact) {
    return (
      <a
        href="https://www.coingecko.com/en/api"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 transition hover:border-emerald-400/50 hover:bg-emerald-500/20"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
        <span>Data provided by CoinGecko</span>
        {formattedTime && <span className="text-slate-400">· {formattedTime}</span>}
        <ExternalLink className="h-3 w-3 opacity-70" />
      </a>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/20 bg-slate-950/60 px-4 py-2.5 text-xs text-slate-300">
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <span>
          Live cryptocurrency &amp; Solana on-chain market data{' '}
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-emerald-300 underline decoration-emerald-400/40 underline-offset-2 hover:text-emerald-200"
          >
            provided by CoinGecko API
          </a>
          .
        </span>
      </div>
      {formattedTime && (
        <span className="font-mono text-[11px] text-slate-400">Snapshot: {formattedTime}</span>
      )}
    </div>
  );
}
