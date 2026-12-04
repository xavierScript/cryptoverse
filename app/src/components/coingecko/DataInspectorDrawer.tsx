'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Database, ExternalLink } from 'lucide-react';

interface DataInspectorDrawerProps {
  endpoints: string[];
  fetchedAt?: string;
  snapshotId?: string;
  snapshotHash?: string;
}

/**
 * Subtle collapsible provenance pill. Keeps the UI clean for beginners while letting
 * hackathon judges verify the exact live CoinGecko Analyst endpoints powering every screen.
 */
export function DataInspectorDrawer({
  endpoints,
  fetchedAt,
  snapshotId,
  snapshotHash,
}: DataInspectorDrawerProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-emerald-400/20 bg-slate-950/70 text-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition hover:bg-emerald-500/5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Database className="h-3.5 w-3.5 text-emerald-400" />
          <span className="font-semibold text-emerald-300">Powered by CoinGecko API</span>
          <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 font-mono text-[10px] text-emerald-200">
            {endpoints.length} live {endpoints.length === 1 ? 'endpoint' : 'endpoints'}
          </span>
          {fetchedAt && (
            <span className="text-slate-400">
              · {new Date(fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 text-slate-400">
          <span className="hidden sm:inline">{open ? 'Hide provenance' : 'Inspect API'}</span>
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </div>
      </button>

      {open && (
        <div className="space-y-2 border-t border-slate-800/80 px-3.5 py-3 text-slate-300">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Live CoinGecko Endpoints Queried Server-Side
            </p>
            <div className="flex flex-wrap gap-1.5">
              {endpoints.map((ep) => (
                <code
                  key={ep}
                  className="rounded-md border border-emerald-500/25 bg-emerald-950/50 px-2 py-0.5 font-mono text-[11px] text-emerald-200"
                >
                  {ep}
                </code>
              ))}
            </div>
          </div>

          {(snapshotId || snapshotHash) && (
            <div className="flex flex-wrap gap-4 pt-1 font-mono text-[10px] text-slate-400">
              {snapshotId && <span>Snapshot ID: {snapshotId}</span>}
              {snapshotHash && <span>SHA-256: {snapshotHash.slice(0, 16)}…</span>}
            </div>
          )}

          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
            <span>API key protected server-side · Snapshot-locked evaluation</span>
            <a
              href="https://www.coingecko.com/en/api"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-emerald-300 hover:underline"
            >
              CoinGecko API <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
