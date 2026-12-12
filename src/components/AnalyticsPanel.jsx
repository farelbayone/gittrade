import React, { useMemo } from 'react';
import { Download } from 'lucide-react';

export default function AnalyticsPanel({ closedTrades, equityHistory, formatUsd }) {
  const stats = useMemo(() => {
    if (!closedTrades.length) {
      return { winRate: 0, realizedUsd: 0, profitFactor: 0, bestTradeUsd: 0 };
    }
    const wins = closedTrades.filter((t) => t.pnlUsd > 0);
    const losses = closedTrades.filter((t) => t.pnlUsd < 0);
    const grossProfit = wins.reduce((acc, t) => acc + t.pnlUsd, 0);
    const grossLoss = Math.abs(losses.reduce((acc, t) => acc + t.pnlUsd, 0));
    const realizedUsd = closedTrades.reduce((acc, t) => acc + t.pnlUsd, 0);
    const bestTradeUsd = Math.max(...closedTrades.map((t) => t.pnlUsd));

    return {
      winRate: ((wins.length / closedTrades.length) * 100).toFixed(1),
      realizedUsd,
      profitFactor: grossLoss === 0 ? grossProfit.toFixed(2) : (grossProfit / grossLoss).toFixed(2),
      bestTradeUsd,
    };
  }, [closedTrades]);

  const handleExportCsv = () => {
    const headers = ['Timestamp,Symbol,Side,Leverage,Qty,EntryPrice,ClosePrice,Status,PnL_USD'];
    const rows = closedTrades.map((t) =>
      [t.time, t.symbol, t.side, t.leverage, t.qty, t.entryPrice, t.closePrice, t.status, t.pnlUsd.toFixed(2)].join(',')
    );
    const blob = new Blob([[...headers, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'gittradepro-trades.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const eqValues = equityHistory.length ? equityHistory : [10000];
  const minEq = Math.min(...eqValues);
  const maxEq = Math.max(...eqValues);

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Trader Analytics</span>
        <button
          onClick={handleExportCsv}
          className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[11px] text-slate-400">Win Rate</div>
          <div className="text-sm font-bold font-mono text-sky-400">{stats.winRate}%</div>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[11px] text-slate-400">Realized PnL</div>
          <div className={`text-sm font-bold font-mono ${stats.realizedUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {stats.realizedUsd >= 0 ? '+' : ''}
            {formatUsd(stats.realizedUsd)}
          </div>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[11px] text-slate-400">Profit Factor</div>
          <div className="text-sm font-bold font-mono text-amber-400">{stats.profitFactor}</div>
        </div>
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[11px] text-slate-400">Best Trade</div>
          <div className="text-sm font-bold font-mono text-emerald-300">{formatUsd(stats.bestTradeUsd)}</div>
        </div>
      </div>

      <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
        <div className="text-[11px] text-slate-400 mb-1">Equity Curve (USD)</div>
        <svg viewBox="0 0 400 70" className="w-full h-16">
          <polyline
            fill="none"
            stroke="#34d399"
            strokeWidth="2"
            points={eqValues
              .map((val, i) => {
                const x = (i / Math.max(1, eqValues.length - 1)) * 390 + 5;
                const y = 62 - ((val - minEq) / Math.max(1, maxEq - minEq)) * 54;
                return `${x},${y}`;
              })
              .join(' ')}
          />
        </svg>
      </div>
    </div>
  );
}
