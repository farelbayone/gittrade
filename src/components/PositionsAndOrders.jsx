import React, { useState } from 'react';
import { XCircle } from 'lucide-react';

export default function PositionsAndOrders({
  positions,
  orders,
  prices,
  usdToIdr,
  formatUsd,
  formatPrice,
  onClosePosition,
  onUpdateTpSl,
  onAddMargin,
  onCancelOrder,
  onCancelAllOrders,
}) {
  const [activeTab, setActiveTab] = useState('POSITIONS');
  const [editingId, setEditingId] = useState(null);
  const [tpInput, setTpInput] = useState('');
  const [slInput, setSlInput] = useState('');
  const [marginAddInput, setMarginAddInput] = useState('100');

  const startEdit = (pos) => {
    setEditingId(pos.id);
    setTpInput(pos.tp ? String(pos.tp) : '');
    setSlInput(pos.sl ? String(pos.sl) : '');
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-3">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('POSITIONS')}
            className={`px-3 py-1 text-xs rounded-lg font-medium ${
              activeTab === 'POSITIONS' ? 'bg-slate-800 text-white' : 'text-slate-400'
            }`}
          >
            Open Positions ({positions.length})
          </button>
          <button
            onClick={() => setActiveTab('ORDERS')}
            className={`px-3 py-1 text-xs rounded-lg font-medium ${
              activeTab === 'ORDERS' ? 'bg-slate-800 text-white' : 'text-slate-400'
            }`}
          >
            Open Orders ({orders.length})
          </button>
        </div>

        {activeTab === 'ORDERS' && orders.length > 0 && (
          <button
            onClick={onCancelAllOrders}
            className="text-xs text-rose-400 hover:text-rose-300 font-medium"
          >
            Cancel All
          </button>
        )}
      </div>

      {activeTab === 'POSITIONS' ? (
        positions.length === 0 ? (
          <div className="text-xs text-slate-400 py-6 text-center">Belum ada posisi terbuka.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-1.5 pr-2">Pair</th>
                  <th className="py-1.5 px-2">Side</th>
                  <th className="py-1.5 px-2">Qty</th>
                  <th className="py-1.5 px-2">Entry</th>
                  <th className="py-1.5 px-2">Mark</th>
                  <th className="py-1.5 px-2">TP / SL</th>
                  <th className="py-1.5 px-2">Unrealized PnL</th>
                  <th className="py-1.5 pl-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {positions.map((pos) => {
                  const mark = prices[pos.symbol] ?? pos.entryPrice;
                  const rawDiff = pos.side === 'LONG' ? mark - pos.entryPrice : pos.entryPrice - mark;
                  const pnlUsd = pos.isIdrNative ? (rawDiff * pos.qty) / usdToIdr : rawDiff * pos.qty;
                  return (
                    <React.Fragment key={pos.id}>
                      <tr>
                        <td className="py-2 pr-2 font-semibold">
                          {pos.symbol} <span className="text-[10px] text-amber-400">{pos.leverage}x</span>
                        </td>
                        <td className={`py-2 px-2 font-bold ${pos.side === 'LONG' ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {pos.side}
                        </td>
                        <td className="py-2 px-2 font-mono">{pos.qty}</td>
                        <td className="py-2 px-2 font-mono">{formatPrice(pos.entryPrice, pos)}</td>
                        <td className="py-2 px-2 font-mono">{formatPrice(mark, pos)}</td>
                        <td className="py-2 px-2 font-mono text-[11px]">
                          <span className="text-emerald-400">{pos.tp || '-'}</span> /{' '}
                          <span className="text-rose-400">{pos.sl || '-'}</span>
                        </td>
                        <td className={`py-2 px-2 font-mono font-semibold ${pnlUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {pnlUsd >= 0 ? '+' : ''}
                          {formatUsd(pnlUsd)}
                        </td>
                        <td className="py-2 pl-2 text-right space-x-1 whitespace-nowrap">
                          <button
                            onClick={() => startEdit(pos)}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px]"
                          >
                            Edit / Margin
                          </button>
                          <button
                            onClick={() => onClosePosition(pos.id, 1)}
                            className="px-2 py-1 rounded bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-[11px]"
                          >
                            Close
                          </button>
                        </td>
                      </tr>
                      {editingId === pos.id && (
                        <tr className="bg-slate-950/90">
                          <td colSpan={8} className="p-2.5">
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="text-slate-400">TP:</span>
                              <input
                                type="number"
                                step="any"
                                value={tpInput}
                                onChange={(e) => setTpInput(e.target.value)}
                                className="w-24 bg-slate-900 border border-slate-700 rounded px-2 py-1 font-mono"
                              />
                              <span className="text-slate-400">SL:</span>
                              <input
                                type="number"
                                step="any"
                                value={slInput}
                                onChange={(e) => setSlInput(e.target.value)}
                                className="w-24 bg-slate-900 border border-slate-700 rounded px-2 py-1 font-mono"
                              />
                              <button
                                onClick={() => {
                                  onUpdateTpSl(pos.id, tpInput ? Number(tpInput) : null, slInput ? Number(slInput) : null);
                                  setEditingId(null);
                                }}
                                className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 font-medium"
                              >
                                Save TP/SL
                              </button>
                              <span className="text-slate-400 ml-2">+Margin ($):</span>
                              <input
                                type="number"
                                min="1"
                                value={marginAddInput}
                                onChange={(e) => setMarginAddInput(e.target.value)}
                                className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-1 font-mono"
                              />
                              <button
                                onClick={() => {
                                  onAddMargin(pos.id, Number(marginAddInput || 0));
                                  setEditingId(null);
                                }}
                                className="px-2.5 py-1 rounded bg-sky-500/20 text-sky-300 font-medium"
                              >
                                Add Margin
                              </button>
                              <button
                                onClick={() => onClosePosition(pos.id, 0.5)}
                                className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 font-medium"
                              >
                                Close 50%
                              </button>
                              <button onClick={() => setEditingId(null)} className="text-slate-400 ml-auto">
                                Tutup
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : orders.length === 0 ? (
        <div className="text-xs text-slate-400 py-6 text-center">Belum ada limit order aktif.</div>
      ) : (
        <div className="space-y-1.5">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="flex items-center justify-between bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2">
                <span className="font-bold">{ord.symbol}</span>
                <span className={ord.side === 'LONG' ? 'text-emerald-400' : 'text-rose-400'}>{ord.side}</span>
                <span className="font-mono text-slate-300">
                  Qty {ord.qty} @ {formatPrice(ord.price, ord)}
                </span>
              </div>
              <button
                onClick={() => onCancelOrder(ord.id)}
                className="text-rose-400 hover:text-rose-300 flex items-center gap-1"
              >
                <XCircle className="w-3.5 h-3.5" /> Cancel
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
