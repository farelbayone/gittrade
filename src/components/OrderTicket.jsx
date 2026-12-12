import React, { useEffect, useState } from 'react';
import { ShieldAlert, Calculator } from 'lucide-react';
import { calculateLiquidationPrice, calculatePositionSize } from '../engine/riskEngine';

export default function OrderTicket({
  asset,
  currentPrice,
  balanceUsd,
  equityUsd,
  usdToIdr,
  formatUsd,
  formatPrice,
  limitPriceInput,
  onLimitPriceChange,
  onPlaceOrder,
}) {
  const [orderType, setOrderType] = useState('MARKET');
  const [side, setSide] = useState('LONG');
  const [leverage, setLeverage] = useState(1);
  const [qty, setQty] = useState('0.05');
  const [tp, setTp] = useState('');
  const [sl, setSl] = useState('');
  const [riskPct, setRiskPct] = useState('2');

  useEffect(() => {
    if (!limitPriceInput) {
      onLimitPriceChange(String(currentPrice));
    }
  }, [asset.symbol]);

  const effectivePrice = orderType === 'MARKET' ? currentPrice : Number(limitPriceInput || currentPrice);
  const numericQty = Math.max(0, Number(qty || 0));
  const notionalUsd = asset.isIdrNative ? (numericQty * effectivePrice) / usdToIdr : numericQty * effectivePrice;
  const marginRequiredUsd = notionalUsd / Math.max(1, leverage);
  const liqPrice = calculateLiquidationPrice({ side, entryPrice: effectivePrice, leverage });

  const slNumeric = Number(sl || 0);
  const calcResult = calculatePositionSize({
    equity: equityUsd,
    riskPercent: Number(riskPct || 0),
    entryPrice: asset.isIdrNative ? effectivePrice / usdToIdr : effectivePrice,
    stopLossPrice: asset.isIdrNative && slNumeric ? slNumeric / usdToIdr : slNumeric,
    leverage,
  });

  const handleApplyRiskQty = () => {
    if (calcResult.qty > 0) {
      setQty(String(Number(calcResult.qty.toFixed(asset.category === 'CRYPTO' ? 4 : 2))));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (numericQty <= 0) return;
    onPlaceOrder({
      symbol: asset.symbol,
      category: asset.category,
      isIdrNative: Boolean(asset.isIdrNative),
      orderType,
      side,
      leverage,
      qty: numericQty,
      price: effectivePrice,
      marginUsd: marginRequiredUsd,
      tp: tp ? Number(tp) : null,
      sl: sl ? Number(sl) : null,
      liquidationPrice: liqPrice,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Order Ticket</span>
        <span className="text-[11px] text-slate-400">Avail: {formatUsd(balanceUsd)}</span>
      </div>

      <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
        {['MARKET', 'LIMIT'].map((type) => (
          <button
            type="button"
            key={type}
            onClick={() => setOrderType(type)}
            className={`py-1 text-xs rounded-md font-medium ${
              orderType === type ? 'bg-slate-800 text-white' : 'text-slate-400'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setSide('LONG')}
          className={`py-1.5 text-xs rounded-lg font-bold border ${
            side === 'LONG'
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
              : 'bg-slate-950 text-slate-400 border-slate-800'
          }`}
        >
          BUY / LONG
        </button>
        <button
          type="button"
          onClick={() => setSide('SHORT')}
          className={`py-1.5 text-xs rounded-lg font-bold border ${
            side === 'SHORT'
              ? 'bg-rose-500/20 text-rose-300 border-rose-500/50'
              : 'bg-slate-950 text-slate-400 border-slate-800'
          }`}
        >
          SELL / SHORT
        </button>
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1">
          <span className="text-slate-400">Leverage</span>
          <span className="font-mono font-semibold text-amber-400">{leverage}x</span>
        </div>
        <input
          type="range"
          min="1"
          max="50"
          step="1"
          value={leverage}
          onChange={(e) => setLeverage(Number(e.target.value))}
          className="w-full accent-amber-400"
        />
        <div className="flex justify-between text-[10px] text-slate-500">
          {[1, 5, 10, 25, 50].map((lv) => (
            <button type="button" key={lv} onClick={() => setLeverage(lv)} className="hover:text-slate-200">
              {lv}x
            </button>
          ))}
        </div>
      </div>

      {orderType === 'LIMIT' && (
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Limit Price</label>
          <input
            type="number"
            step="any"
            value={limitPriceInput}
            onChange={(e) => onLimitPriceChange(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
          />
        </div>
      )}

      <div>
        <label className="block text-[11px] text-slate-400 mb-1">Quantity ({asset.symbol.replace('USDT', '')})</label>
        <input
          type="number"
          step="any"
          min="0"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white"
        />
        <div className="grid grid-cols-4 gap-1 mt-1.5">
          {[0.25, 0.5, 0.75, 1].map((pct) => (
            <button
              type="button"
              key={pct}
              onClick={() => {
                const maxNotionalUsd = balanceUsd * leverage;
                const priceInUsd = asset.isIdrNative ? effectivePrice / usdToIdr : effectivePrice;
                const nextQty = (maxNotionalUsd * pct) / Math.max(1e-9, priceInUsd);
                setQty(String(Number(nextQty.toFixed(asset.category === 'CRYPTO' ? 4 : 2))));
              }}
              className="py-1 text-[10px] rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              {pct * 100}%
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-emerald-400 mb-1">Take Profit</label>
          <input
            type="number"
            step="any"
            placeholder="Optional"
            value={tp}
            onChange={(e) => setTp(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs font-mono text-white"
          />
        </div>
        <div>
          <label className="block text-[11px] text-rose-400 mb-1">Stop Loss</label>
          <input
            type="number"
            step="any"
            placeholder="Optional"
            value={sl}
            onChange={(e) => setSl(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs font-mono text-white"
          />
        </div>
      </div>

      <div className="bg-slate-950/90 border border-slate-800 rounded-lg p-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-slate-300 font-semibold">
          <span className="flex items-center gap-1">
            <Calculator className="w-3.5 h-3.5 text-sky-400" /> Risk Calculator
          </span>
          <button
            type="button"
            onClick={handleApplyRiskQty}
            disabled={!slNumeric}
            className="px-2 py-0.5 text-[10px] rounded bg-sky-500/20 text-sky-300 disabled:opacity-40"
          >
            Apply Qty
          </button>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span className="text-slate-400">Risk %:</span>
          <input
            type="number"
            step="0.5"
            min="0.1"
            max="50"
            value={riskPct}
            onChange={(e) => setRiskPct(e.target.value)}
            className="w-16 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs font-mono"
          />
          <span className="text-slate-400 ml-auto">Est. Risk: {formatUsd(calcResult.riskAmount)}</span>
        </div>
      </div>

      <div className="text-[11px] space-y-1 border-t border-slate-800 pt-2">
        <div className="flex justify-between">
          <span className="text-slate-400">Required Margin</span>
          <span className="font-mono text-slate-200">{formatUsd(marginRequiredUsd)}</span>
        </div>
        {liqPrice && (
          <div className="flex justify-between">
            <span className="text-slate-400">Est. Liquidation</span>
            <span className="font-mono text-orange-400">{formatPrice(liqPrice, asset)}</span>
          </div>
        )}
      </div>

      {leverage >= 20 && (
        <div className="flex items-center gap-1.5 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>Leverage tinggi ({leverage}x) memperbesar risiko likuidasi cepat.</span>
        </div>
      )}

      <button
        type="submit"
        className={`w-full py-2.5 rounded-lg text-xs font-bold tracking-wide transition ${
          side === 'LONG'
            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            : 'bg-rose-500 hover:bg-rose-400 text-white'
        }`}
      >
        {orderType === 'MARKET' ? `Execute ${side}` : `Place ${side} Limit`}
      </button>
    </form>
  );
}
