import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Github, RotateCcw, Star, Wallet, Zap } from 'lucide-react';
import { ASSETS, SCENARIOS, createInitialCandles, stepCandlePrice } from './engine/marketFeed';
import { evaluatePositionTick } from './engine/riskEngine';
import ChartTerminal from './components/ChartTerminal';
import OrderBookPanel from './components/OrderBookPanel';
import OrderTicket from './components/OrderTicket';
import PositionsAndOrders from './components/PositionsAndOrders';
import AnalyticsPanel from './components/AnalyticsPanel';
import AuthAndDeployModal from './components/AuthAndDeployModal';

const STORAGE_KEY = 'gittradepro_state_v1';

export default function App() {
  const [selectedSymbol, setSelectedSymbol] = useState('BTCUSDT');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [watchlist, setWatchlist] = useState(['BTCUSDT', 'ETHUSDT', 'NVDA', 'BBRI.JK']);
  const [scenario, setScenario] = useState('NORMAL');
  const [currency, setCurrency] = useState('USD');
  const [usdToIdr, setUsdToIdr] = useState(16000);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [toast, setToast] = useState(null);

  const [user, setUser] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.user || { username: 'farelbayone', role: 'Paper Trader' };
    } catch {
      return { username: 'farelbayone', role: 'Paper Trader' };
    }
  });

  const [balanceUsd, setBalanceUsd] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return typeof saved.balanceUsd === 'number' ? saved.balanceUsd : 10000;
    } catch {
      return 10000;
    }
  });

  const [positions, setPositions] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.positions || [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.orders || [];
    } catch {
      return [];
    }
  });

  const [closedTrades, setClosedTrades] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.closedTrades || [];
    } catch {
      return [];
    }
  });

  const [equityHistory, setEquityHistory] = useState([10000]);
  const [limitPriceInput, setLimitPriceInput] = useState('');

  const [candlesBySymbol, setCandlesBySymbol] = useState(() => {
    const map = {};
    ASSETS.forEach((a) => {
      map[a.symbol] = createInitialCandles(a.basePrice, 75);
    });
    return map;
  });

  const prices = useMemo(() => {
    const map = {};
    ASSETS.forEach((a) => {
      const list = candlesBySymbol[a.symbol] || [];
      map[a.symbol] = list.length ? list[list.length - 1].close : a.basePrice;
    });
    return map;
  }, [candlesBySymbol]);

  const currentAsset = ASSETS.find((a) => a.symbol === selectedSymbol) || ASSETS[0];
  const currentPrice = prices[currentAsset.symbol] ?? currentAsset.basePrice;

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  const formatUsd = useCallback(
    (amountUsd) => {
      if (currency === 'IDR') {
        return `Rp ${Math.round(amountUsd * usdToIdr).toLocaleString('id-ID')}`;
      }
      return `$${Number(amountUsd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    [currency, usdToIdr]
  );

  const formatPrice = useCallback(
    (priceVal, item) => {
      if (item?.isIdrNative) {
        if (currency === 'USD') {
          return `$${(priceVal / usdToIdr).toFixed(4)}`;
        }
        return `Rp ${Math.round(priceVal).toLocaleString('id-ID')}`;
      }
      if (currency === 'IDR') {
        return `Rp ${Math.round(priceVal * usdToIdr).toLocaleString('id-ID')}`;
      }
      const digits = priceVal >= 100 ? 2 : priceVal >= 1 ? 4 : 5;
      return `$${Number(priceVal).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
    },
    [currency, usdToIdr]
  );

  useEffect(() => {
    const ws = new WebSocket('wss://stream.binance.com:9443/ws/btcusdt@ticker/ethusdt@ticker/solusdt@ticker');
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const sym = data.s;
        const livePrice = Number(data.c);
        if (!sym || !livePrice) return;
        setCandlesBySymbol((prev) => {
          const list = prev[sym];
          if (!list || !list.length) return prev;
          const last = list[list.length - 1];
          const updatedLast = {
            ...last,
            close: livePrice,
            high: Math.max(last.high, livePrice),
            low: Math.min(last.low, livePrice),
          };
          return { ...prev, [sym]: [...list.slice(0, -1), updatedLast] };
        });
      } catch {
        // ignore malformed tick
      }
    };
    return () => ws.close();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCandlesBySymbol((prev) => {
        const nextMap = { ...prev };
        ASSETS.forEach((asset) => {
          const list = nextMap[asset.symbol] || [];
          const prevPrice = list.length ? list[list.length - 1].close : asset.basePrice;
          const nextPrice = stepCandlePrice(prevPrice, asset, scenario);
          const last = list[list.length - 1];
          const newTick = {
            time: (last?.time || Math.floor(Date.now() / 1000)) + 5,
            open: prevPrice,
            high: Math.max(prevPrice, nextPrice),
            low: Math.min(prevPrice, nextPrice),
            close: nextPrice,
            volume: Math.round(10 + Math.random() * 120),
          };
          nextMap[asset.symbol] = [...list.slice(-79), newTick];
        });
        return nextMap;
      });
    }, 1500);
    return () => clearInterval(timer);
  }, [scenario]);

  useEffect(() => {
    if (!positions.length && !orders.length) return;

    const triggeredOrders = [];
    const remainingOrders = [];
    orders.forEach((ord) => {
      const px = prices[ord.symbol];
      if (!px) {
        remainingOrders.push(ord);
        return;
      }
      const hit =
        (ord.side === 'LONG' && px <= ord.price) ||
        (ord.side === 'SHORT' && px >= ord.price);
      if (hit) triggeredOrders.push({ ...ord, price: px });
      else remainingOrders.push(ord);
    });

    if (triggeredOrders.length) {
      setOrders(remainingOrders);
      setPositions((prev) => [...prev, ...triggeredOrders.map((o) => ({ ...o, id: crypto.randomUUID(), margin: o.marginUsd }))]);
      notify(`Limit order ${triggeredOrders[0].symbol} tereksekusi!`);
    }

    const stillOpen = [];
    const newlyClosed = [];
    let refundMarginUsd = 0;

    positions.forEach((pos) => {
      const px = prices[pos.symbol];
      if (!px) {
        stillOpen.push(pos);
        return;
      }
      const res = evaluatePositionTick(pos, px);
      if (res.status === 'OPEN') {
        stillOpen.push(pos);
      } else {
        const rawPnl = pos.side === 'LONG' ? (res.closePrice - pos.entryPrice) * pos.qty : (pos.entryPrice - res.closePrice) * pos.qty;
        const pnlUsd = res.status === 'LIQUIDATED' ? -(pos.margin || pos.marginUsd || 0) : pos.isIdrNative ? rawPnl / usdToIdr : rawPnl;
        refundMarginUsd += (pos.margin || pos.marginUsd || 0) + pnlUsd;
        newlyClosed.push({
          id: crypto.randomUUID(),
          time: new Date().toISOString(),
          symbol: pos.symbol,
          side: pos.side,
          leverage: pos.leverage,
          qty: pos.qty,
          entryPrice: pos.entryPrice,
          closePrice: res.closePrice,
          status: res.status,
          pnlUsd,
        });
      }
    });

    if (newlyClosed.length) {
      setPositions(stillOpen);
      setClosedTrades((prev) => [...newlyClosed, ...prev]);
      setBalanceUsd((b) => Math.max(0, b + refundMarginUsd));
      notify(`${newlyClosed[0].symbol} ditutup (${newlyClosed[0].status})`);
    }
  }, [prices]);

  const unrealizedUsd = useMemo(() => {
    return positions.reduce((acc, pos) => {
      const px = prices[pos.symbol] ?? pos.entryPrice;
      const diff = pos.side === 'LONG' ? px - pos.entryPrice : pos.entryPrice - px;
      const pnl = pos.isIdrNative ? (diff * pos.qty) / usdToIdr : diff * pos.qty;
      return acc + pnl;
    }, 0);
  }, [positions, prices, usdToIdr]);

  const lockedMarginUsd = useMemo(
    () => positions.reduce((acc, pos) => acc + (pos.margin || pos.marginUsd || 0), 0),
    [positions]
  );

  const equityUsd = Math.max(0, balanceUsd + lockedMarginUsd + unrealizedUsd);

  useEffect(() => {
    setEquityHistory((prev) => [...prev.slice(-39), Number(equityUsd.toFixed(2))]);
  }, [equityUsd]);

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ user, balanceUsd, positions, orders, closedTrades })
    );
  }, [user, balanceUsd, positions, orders, closedTrades]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowAuthModal(false);
      if (e.key.toLowerCase() === 'f' && document.activeElement.tagName !== 'INPUT') {
        setIsFocusMode((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handlePlaceOrder = (payload) => {
    if (payload.marginUsd > balanceUsd) {
      notify('Saldo margin tidak mencukupi.');
      return;
    }
    setBalanceUsd((b) => b - payload.marginUsd);

    if (payload.orderType === 'LIMIT') {
      setOrders((prev) => [{ ...payload, id: crypto.randomUUID() }, ...prev]);
      notify(`Limit ${payload.side} ${payload.symbol} dipasang.`);
      return;
    }

    setPositions((prev) => [
      { ...payload, id: crypto.randomUUID(), entryPrice: payload.price, margin: payload.marginUsd },
      ...prev,
    ]);
    notify(`Posisi ${payload.side} ${payload.symbol} terbuka.`);
  };

  const handleClosePosition = (posId, ratio = 1) => {
    const pos = positions.find((p) => p.id === posId);
    if (!pos) return;
    const px = prices[pos.symbol] ?? pos.entryPrice;
    const closedQty = pos.qty * ratio;
    const closedMargin = (pos.margin || pos.marginUsd || 0) * ratio;
    const rawDiff = pos.side === 'LONG' ? px - pos.entryPrice : pos.entryPrice - px;
    const pnlUsd = pos.isIdrNative ? (rawDiff * closedQty) / usdToIdr : rawDiff * closedQty;

    setBalanceUsd((b) => b + closedMargin + pnlUsd);
    setClosedTrades((prev) => [
      {
        id: crypto.randomUUID(),
        time: new Date().toISOString(),
        symbol: pos.symbol,
        side: pos.side,
        leverage: pos.leverage,
        qty: Number(closedQty.toFixed(4)),
        entryPrice: pos.entryPrice,
        closePrice: px,
        status: ratio < 1 ? 'PARTIAL_CLOSE' : 'MANUAL_CLOSE',
        pnlUsd,
      },
      ...prev,
    ]);

    if (ratio >= 1) {
      setPositions((prev) => prev.filter((p) => p.id !== posId));
    } else {
      setPositions((prev) =>
        prev.map((p) =>
          p.id === posId ? { ...p, qty: Number((p.qty - closedQty).toFixed(4)), margin: (p.margin || p.marginUsd) - closedMargin } : p
        )
      );
    }
  };

  const handleResetAccount = () => {
    setBalanceUsd(10000);
    setPositions([]);
    setOrders([]);
    setClosedTrades([]);
    setEquityHistory([10000]);
    notify('Akun di-reset ke $10,000.00');
  };

  const filteredAssets = ASSETS.filter((a) => {
    if (categoryFilter === 'WATCHLIST') return watchlist.includes(a.symbol);
    if (categoryFilter === 'ALL') return true;
    return a.category === categoryFilter;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 bg-emerald-500 text-slate-950 font-semibold text-xs px-4 py-2.5 rounded-xl shadow-lg">
          {toast}
        </div>
      )}

      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-extrabold text-sm tracking-tight text-emerald-400">
            <Zap className="w-4 h-4" /> GitTradePro
          </div>
          <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
            {currentAsset.symbol}
          </span>
          <span className="text-sm font-mono font-bold text-white">
            {formatPrice(currentPrice, currentAsset)}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          <div className="hidden md:flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5">
            <Wallet className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-400">Equity:</span>
            <span className="font-mono font-bold">{formatUsd(equityUsd)}</span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-400">uPnL:</span>
            <span className={`font-mono font-semibold ${unrealizedUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {unrealizedUsd >= 0 ? '+' : ''}
              {formatUsd(unrealizedUsd)}
            </span>
          </div>

          <select
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs"
          >
            {Object.entries(SCENARIOS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>

          <button
            onClick={() => setCurrency((c) => (c === 'USD' ? 'IDR' : 'USD'))}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 font-mono font-semibold"
          >
            {currency}
          </button>

          {currency === 'IDR' && (
            <input
              type="number"
              value={usdToIdr}
              onChange={(e) => setUsdToIdr(Math.max(1000, Number(e.target.value || 16000)))}
              title="Kurs USD/IDR"
              className="w-20 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 font-mono"
            />
          )}

          <button
            onClick={handleResetAccount}
            title="Reset Account"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setShowAuthModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/20 border border-indigo-500/40 text-indigo-200 hover:bg-indigo-500/30 font-medium"
          >
            <Github className="w-3.5 h-3.5" /> @{user?.username || 'guest'}
          </button>
        </div>
      </header>

      <main className="flex-1 p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 max-w-[1600px] w-full mx-auto">
        {!isFocusMode && (
          <aside className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 flex flex-col gap-2">
            <div className="flex gap-1 flex-wrap">
              {['ALL', 'WATCHLIST', 'CRYPTO', 'US_STOCK', 'IDX_STOCK'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                    categoryFilter === cat ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {cat.replace('_STOCK', '')}
                </button>
              ))}
            </div>

            <div className="space-y-1 overflow-y-auto max-h-[560px]">
              {filteredAssets.map((a) => {
                const active = a.symbol === currentAsset.symbol;
                const starred = watchlist.includes(a.symbol);
                return (
                  <div
                    key={a.symbol}
                    onClick={() => setSelectedSymbol(a.symbol)}
                    className={`flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer text-xs ${
                      active ? 'bg-slate-800 border border-emerald-500/40' : 'hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setWatchlist((w) => (w.includes(a.symbol) ? w.filter((x) => x !== a.symbol) : [...w, a.symbol]));
                        }}
                        className="text-amber-400"
                      >
                        <Star className={`w-3 h-3 ${starred ? 'fill-amber-400' : ''}`} />
                      </button>
                      <div className="truncate">
                        <div className="font-semibold truncate">{a.symbol}</div>
                        <div className="text-[10px] text-slate-400 truncate">{a.name}</div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-200 ml-1">
                      {formatPrice(prices[a.symbol] ?? a.basePrice, a)}
                    </span>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        <section className={`${isFocusMode ? 'lg:col-span-9' : 'lg:col-span-7'} flex flex-col gap-3`}>
          <ChartTerminal
            asset={currentAsset}
            candles={candlesBySymbol[currentAsset.symbol] || []}
            currentPrice={currentPrice}
            openPositions={positions}
            formatPrice={formatPrice}
            isFocusMode={isFocusMode}
            onToggleFocus={() => setIsFocusMode((v) => !v)}
          />

          <PositionsAndOrders
            positions={positions}
            orders={orders}
            prices={prices}
            usdToIdr={usdToIdr}
            formatUsd={formatUsd}
            formatPrice={formatPrice}
            onClosePosition={handleClosePosition}
            onUpdateTpSl={(id, tp, sl) =>
              setPositions((prev) => prev.map((p) => (p.id === id ? { ...p, tp, sl } : p)))
            }
            onAddMargin={(id, addUsd) => {
              if (addUsd <= 0 || addUsd > balanceUsd) {
                notify('Margin tambahan tidak valid atau melebihi saldo.');
                return;
              }
              setBalanceUsd((b) => b - addUsd);
              setPositions((prev) =>
                prev.map((p) => (p.id === id ? { ...p, margin: (p.margin || p.marginUsd || 0) + addUsd } : p))
              );
              notify('Margin posisi berhasil ditambah.');
            }}
            onCancelOrder={(id) => setOrders((prev) => prev.filter((o) => o.id !== id))}
            onCancelAllOrders={() => setOrders([])}
          />

          <AnalyticsPanel
            closedTrades={closedTrades}
            equityHistory={equityHistory}
            formatUsd={formatUsd}
          />
        </section>

        <aside className="lg:col-span-3 flex flex-col gap-3">
          <OrderTicket
            asset={currentAsset}
            currentPrice={currentPrice}
            balanceUsd={balanceUsd}
            equityUsd={equityUsd}
            usdToIdr={usdToIdr}
            formatUsd={formatUsd}
            formatPrice={formatPrice}
            limitPriceInput={limitPriceInput}
            onLimitPriceChange={setLimitPriceInput}
            onPlaceOrder={handlePlaceOrder}
          />

          <OrderBookPanel
            asset={currentAsset}
            currentPrice={currentPrice}
            formatPrice={formatPrice}
            onSelectPrice={(px) => setLimitPriceInput(String(px))}
          />
        </aside>
      </main>

      {showAuthModal && (
        <AuthAndDeployModal
          user={user}
          onLoginSimulated={(username) => {
            setUser({ username, role: 'Paper Trader' });
            notify(`Masuk sebagai @${username}`);
          }}
          onLogout={() => setUser(null)}
          onClose={() => setShowAuthModal(false)}
        />
      )}
    </div>
  );
}
