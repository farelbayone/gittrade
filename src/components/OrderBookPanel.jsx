import React, { useMemo } from 'react';
import { buildOrderBook } from '../engine/marketFeed';

export default function OrderBookPanel({ asset, currentPrice, formatPrice, onSelectPrice }) {
  const { asks, bids } = useMemo(
    () => buildOrderBook(currentPrice, asset.isIdrNative),
    [currentPrice, asset.isIdrNative]
  );

  const maxTotal = Math.max(
    ...asks.map((a) => a.total),
    ...bids.map((b) => b.total),
    1
  );

  const buyPressure = useMemo(() => {
    const bidSum = bids.reduce((acc, b) => acc + b.size, 0);
    const askSum = asks.reduce((acc, a) => acc + a.size, 0);
    return Math.round((bidSum / Math.max(0.001, bidSum + askSum)) * 100);
  }, [bids, asks]);

  const spread = asks.length && bids.length ? Math.max(0, asks[asks.length - 1].price - bids[0].price) : 0;

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Order Book</span>
        <span className="text-[11px] text-slate-400">Spread: {formatPrice(spread, asset)}</span>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-[11px] font-medium">
          <span className="text-emerald-400">Buy {buyPressure}%</span>
          <span className="text-rose-400">Sell {100 - buyPressure}%</span>
        </div>
        <div className="h-1.5 w-full bg-rose-500/40 rounded-full overflow-hidden flex">
          <div style={{ width: `${buyPressure}%` }} className="bg-emerald-500 h-full transition-all" />
        </div>
      </div>

      <div className="grid grid-cols-3 text-[10px] text-slate-400 px-1 pt-1">
        <span>Price</span>
        <span className="text-right">Size</span>
        <span className="text-right">Total</span>
      </div>

      <div className="space-y-0.5">
        {asks.map((row, i) => (
          <button
            key={`ask-${i}`}
            onClick={() => onSelectPrice(row.price)}
            className="relative w-full grid grid-cols-3 text-[11px] py-0.5 px-1 rounded hover:bg-slate-800/70 text-left overflow-hidden"
          >
            <span
              style={{ width: `${(row.total / maxTotal) * 100}%` }}
              className="absolute right-0 top-0 bottom-0 bg-rose-500/15 pointer-events-none"
            />
            <span className="text-rose-400 font-mono relative z-10">{formatPrice(row.price, asset)}</span>
            <span className="text-right text-slate-300 font-mono relative z-10">{row.size}</span>
            <span className="text-right text-slate-400 font-mono relative z-10">{row.total}</span>
          </button>
        ))}
      </div>

      <div className="py-1.5 px-2 rounded bg-slate-950 border border-slate-800 flex items-center justify-between">
        <span className="text-sm font-bold text-emerald-400 font-mono">{formatPrice(currentPrice, asset)}</span>
        <span className="text-[10px] text-slate-400">Klik baris untuk isi Limit</span>
      </div>

      <div className="space-y-0.5">
        {bids.map((row, i) => (
          <button
            key={`bid-${i}`}
            onClick={() => onSelectPrice(row.price)}
            className="relative w-full grid grid-cols-3 text-[11px] py-0.5 px-1 rounded hover:bg-slate-800/70 text-left overflow-hidden"
          >
            <span
              style={{ width: `${(row.total / maxTotal) * 100}%` }}
              className="absolute right-0 top-0 bottom-0 bg-emerald-500/15 pointer-events-none"
            />
            <span className="text-emerald-400 font-mono relative z-10">{formatPrice(row.price, asset)}</span>
            <span className="text-right text-slate-300 font-mono relative z-10">{row.size}</span>
            <span className="text-right text-slate-400 font-mono relative z-10">{row.total}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
