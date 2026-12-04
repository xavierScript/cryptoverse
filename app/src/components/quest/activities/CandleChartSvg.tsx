'use client';

import React, { useState } from 'react';
import type { OhlcCandle } from '@/server/coingecko/market.service';

interface CandleChartSvgProps {
  candles: OhlcCandle[];
  symbol: string;
}

export function CandleChartSvg({ candles, symbol }: CandleChartSvgProps) {
  const [selectedIdx, setSelectedIdx] = useState<number>(Math.max(0, candles.length - 1));

  if (!candles.length) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
        No OHLC candles available for this snapshot.
      </div>
    );
  }

  const minLow = Math.min(...candles.map((c) => c.low));
  const maxHigh = Math.max(...candles.map((c) => c.high));
  const span = Math.max(0.0001, maxHigh - minLow);
  const pad = span * 0.1;
  const yMin = minLow - pad;
  const yMax = maxHigh + pad;

  const width = 560;
  const height = 210;
  const stepX = width / candles.length;
  const toY = (price: number) => height - ((price - yMin) / (yMax - yMin)) * (height - 28) - 14;

  const active = candles[selectedIdx] ?? candles[candles.length - 1];
  const isUp = active.close >= active.open;

  return (
    <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-white">Live 7-Day {symbol} OHLC Candlesticks</span>
        <div className="flex flex-wrap gap-3 font-mono text-[11px]">
          <span className="text-slate-400">
            O: <strong className="text-white">${active.open.toFixed(2)}</strong>
          </span>
          <span className="text-slate-400">
            H: <strong className="text-emerald-300">${active.high.toFixed(2)}</strong>
          </span>
          <span className="text-slate-400">
            L: <strong className="text-rose-300">${active.low.toFixed(2)}</strong>
          </span>
          <span className="text-slate-400">
            C:{' '}
            <strong className={isUp ? 'text-emerald-300' : 'text-rose-300'}>
              ${active.close.toFixed(2)}
            </strong>
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-48 w-full select-none"
        role="img"
        aria-label={`Live ${symbol} candlestick chart`}
      >
        {[0.2, 0.5, 0.8].map((ratio) => {
          const y = height * ratio;
          const labelPrice = yMax - ratio * (yMax - yMin);
          return (
            <g key={ratio}>
              <line
                x1={0}
                x2={width}
                y1={y}
                y2={y}
                stroke="rgba(148,163,184,0.12)"
                strokeDasharray="4 4"
              />
              <text x={4} y={y - 4} fill="#64748B" fontSize="9" fontFamily="monospace">
                ${labelPrice.toFixed(2)}
              </text>
            </g>
          );
        })}

        {candles.map((c, idx) => {
          const cx = idx * stepX + stepX / 2;
          const green = c.close >= c.open;
          const color = green ? '#10F5A8' : '#F43F5E';
          const bodyTop = toY(Math.max(c.open, c.close));
          const bodyBottom = toY(Math.min(c.open, c.close));
          const bodyHeight = Math.max(3, bodyBottom - bodyTop);
          const isSelected = idx === selectedIdx;

          return (
            <g
              key={c.timestamp}
              className="cursor-pointer"
              onMouseEnter={() => setSelectedIdx(idx)}
              onClick={() => setSelectedIdx(idx)}
            >
              {isSelected && (
                <rect
                  x={idx * stepX + 1}
                  y={0}
                  width={stepX - 2}
                  height={height}
                  fill="rgba(34,211,238,0.08)"
                  rx={4}
                />
              )}
              <line
                x1={cx}
                x2={cx}
                y1={toY(c.high)}
                y2={toY(c.low)}
                stroke={color}
                strokeWidth={2}
              />
              <rect
                x={cx - Math.max(4, stepX * 0.28)}
                y={bodyTop}
                width={Math.max(8, stepX * 0.56)}
                height={bodyHeight}
                fill={color}
                rx={2}
              />
            </g>
          );
        })}
      </svg>

      <p className="text-[11px] text-slate-400">
        Hover or tap any candle to inspect its exact Open, High, Low, and Close values from
        CoinGecko.
      </p>
    </div>
  );
}
