import React, { useMemo, useState } from 'react';
import { Maximize2, Minimize2, Pencil, Trash2, Undo2 } from 'lucide-react';

function calcSMA(candles, period) {
  return candles.map((c, idx) => {
    if (idx + 1 < period) return null;
    const slice = candles.slice(idx + 1 - period, idx + 1);
    const sum = slice.reduce((acc, item) => acc + item.close, 0);
    return sum / period;
  });
}

function calcRSI(candles, period = 14) {
  return candles.map((c, idx) => {
    if (idx < period) return null;
    let gains = 0;
    let losses = 0;
    for (let i = idx - period + 1; i <= idx; i++) {
      const diff = candles[i].close - candles[i - 1].close;
      if (diff >= 0) gains += diff;
      else losses += Math.abs(diff);
    }
    if (losses === 0) return 100;
    const rs = gains / period / (losses / period);
    return 100 - 100 / (1 + rs);
  });
}

export default function ChartTerminal({
  asset,
  candles,
  currentPrice,
  openPositions,
  formatPrice,
  isFocusMode,
  onToggleFocus,
}) {
  const [chartType, setChartType] = useState('CANDLE');
  const [showMA7, setShowMA7] = useState(true);
  const [showMA25, setShowMA25] = useState(true);
  const [showRSI, setShowRSI] = useState(true);
  const [drawTool, setDrawTool] = useState('NONE');
  const [drawings, setDrawings] = useState([]);
  const [draftPoint, setDraftPoint] = useState(null);

  const visibleCandles = candles.slice(-55);
  const ma7 = useMemo(() => calcSMA(visibleCandles, 7), [visibleCandles]);
  const ma25 = useMemo(() => calcSMA(visibleCandles, 25), [visibleCandles]);
  const rsi = useMemo(() => calcRSI(visibleCandles, 14), [visibleCandles]);

  const assetPositions = useMemo(
    () => openPositions.filter((p) => p.symbol === asset.symbol),
    [openPositions, asset.symbol]
  );

  const { minPrice, maxPrice } = useMemo(() => {
    const prices = visibleCandles.flatMap((c) => [c.high, c.low, c.close]);
    assetPositions.forEach((p) => {
      prices.push(p.entryPrice);
      if (p.tp) prices.push(p.tp);
      if (p.sl) prices.push(p.sl);
      if (p.liquidationPrice) prices.push(p.liquidationPrice);
    });
    const min = Math.min(...prices, currentPrice);
    const max = Math.max(...prices, currentPrice);
    const pad = (max - min) * 0.08 || currentPrice * 0.01;
    return { minPrice: min - pad, maxPrice: max + pad };
  }, [visibleCandles, assetPositions, currentPrice]);

  const width = 820;
  const mainHeight = showRSI ? 310 : 390;
  const rsiTop = 330;
  const rsiHeight = 75;

  const toX = (idx) => 44 + (idx / Math.max(1, visibleCandles.length - 1)) * (width - 125);
  const toY = (price) => {
    const ratio = (price - minPrice) / Math.max(1e-9, maxPrice - minPrice);
    return 16 + (1 - ratio) * (mainHeight - 32);
  };

  const handleSvgClick = (e) => {
    if (drawTool === 'NONE') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * width;
    const y = ((e.clientY - rect.top) / rect.height) * (showRSI ? 415 : 405);
    if (y > mainHeight) return;
    const price = minPrice + (1 - (y - 16) / (mainHeight - 32)) * (maxPrice - minPrice);

    if (drawTool === 'RAY') {
      setDrawings((prev) => [...prev, { type: 'RAY', y, price }]);
      return;
    }

    if (!draftPoint) {
      setDraftPoint({ x, y, price });
    } else {
      setDrawings((prev) => [...prev, { type: drawTool, p1: draftPoint, p2: { x, y, price } }]);
      setDraftPoint(null);
    }
  };

  const candleWidth = Math.max(4, ((width - 135) / Math.max(1, visibleCandles.length)) * 0.62);

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setChartType('CANDLE')}
            className={`px-2.5 py-1 text-xs rounded-md font-medium ${
              chartType === 'CANDLE' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Candles
          </button>
          <button
            onClick={() => setChartType('LINE')}
            className={`px-2.5 py-1 text-xs rounded-md font-medium ${
              chartType === 'LINE' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Line
          </button>
          <button
            onClick={() => setShowMA7((v) => !v)}
            className={`px-2 py-1 text-xs rounded-md ${showMA7 ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800/60 text-slate-400'}`}
          >
            MA7
          </button>
          <button
            onClick={() => setShowMA25((v) => !v)}
            className={`px-2 py-1 text-xs rounded-md ${showMA25 ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-800/60 text-slate-400'}`}
          >
            MA25
          </button>
          <button
            onClick={() => setShowRSI((v) => !v)}
            className={`px-2 py-1 text-xs rounded-md ${showRSI ? 'bg-purple-500/20 text-purple-300' : 'bg-slate-800/60 text-slate-400'}`}
          >
            RSI(14)
          </button>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          <span className="text-[11px] text-slate-400 mr-1 flex items-center gap-1">
            <Pencil className="w-3 h-3" /> Tools:
          </span>
          {['TREND', 'RAY', 'FIB', 'RULER'].map((tool) => (
            <button
              key={tool}
              onClick={() => {
                setDrawTool((prev) => (prev === tool ? 'NONE' : tool));
                setDraftPoint(null);
              }}
              className={`px-2 py-1 text-[11px] rounded ${
                drawTool === tool ? 'bg-indigo-500 text-white font-semibold' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tool}
            </button>
          ))}
          <button
            onClick={() => {
              setDraftPoint(null);
              setDrawings((prev) => prev.slice(0, -1));
            }}
            title="Undo Drawing"
            className="p-1.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              setDraftPoint(null);
              setDrawings([]);
            }}
            title="Clear Drawings"
            className="p-1.5 rounded bg-slate-800 text-rose-300 hover:bg-slate-700"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onToggleFocus}
            title="Toggle Focus Mode (F)"
            className="p-1.5 rounded bg-slate-800 text-slate-200 hover:bg-slate-700 ml-1"
          >
            {isFocusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {drawTool !== 'NONE' && (
        <div className="text-[11px] text-indigo-300 bg-indigo-950/50 border border-indigo-500/30 rounded px-2.5 py-1">
          Mode <b>{drawTool}</b> aktif: {drawTool === 'RAY' ? 'klik pada chart untuk membuat garis horizontal.' : draftPoint ? 'klik titik kedua pada chart.' : 'klik titik awal pada chart (Esc untuk batal).'}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${showRSI ? 415 : 405}`}
        onClick={handleSvgClick}
        className={`w-full select-none rounded-lg bg-slate-950/90 border border-slate-800/70 ${
          drawTool !== 'NONE' ? 'cursor-crosshair' : 'cursor-default'
        }`}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = 16 + t * (mainHeight - 32);
          const priceVal = maxPrice - t * (maxPrice - minPrice);
          return (
            <g key={i}>
              <line x1={40} x2={width - 76} y1={y} y2={y} stroke="#1e293b" strokeDasharray="3 3" />
              <text x={width - 70} y={y + 3} fill="#94a3b8" fontSize="10">
                {formatPrice(priceVal, asset)}
              </text>
            </g>
          );
        })}

        {chartType === 'CANDLE' ? (
          visibleCandles.map((c, idx) => {
            const x = toX(idx);
            const isBull = c.close >= c.open;
            const color = isBull ? '#10b981' : '#f43f5e';
            const yOpen = toY(c.open);
            const yClose = toY(c.close);
            const yHigh = toY(c.high);
            const yLow = toY(c.low);
            return (
              <g key={c.time}>
                <line x1={x} x2={x} y1={yHigh} y2={yLow} stroke={color} strokeWidth="1.2" />
                <rect
                  x={x - candleWidth / 2}
                  y={Math.min(yOpen, yClose)}
                  width={candleWidth}
                  height={Math.max(2, Math.abs(yClose - yOpen))}
                  fill={color}
                />
              </g>
            );
          })
        ) : (
          <polyline
            fill="none"
            stroke="#34d399"
            strokeWidth="2"
            points={visibleCandles.map((c, idx) => `${toX(idx)},${toY(c.close)}`).join(' ')}
          />
        )}

        {showMA7 && (
          <polyline
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.3"
            points={ma7
              .map((val, idx) => (val !== null ? `${toX(idx)},${toY(val)}` : null))
              .filter(Boolean)
              .join(' ')}
          />
        )}

        {showMA25 && (
          <polyline
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.3"
            points={ma25
              .map((val, idx) => (val !== null ? `${toX(idx)},${toY(val)}` : null))
              .filter(Boolean)
              .join(' ')}
          />
        )}

        {assetPositions.map((pos) => (
          <g key={pos.id}>
            <line
              x1={40}
              x2={width - 76}
              y1={toY(pos.entryPrice)}
              y2={toY(pos.entryPrice)}
              stroke="#60a5fa"
              strokeDasharray="4 2"
            />
            {pos.tp && (
              <line
                x1={40}
                x2={width - 76}
                y1={toY(pos.tp)}
                y2={toY(pos.tp)}
                stroke="#10b981"
                strokeDasharray="2 2"
              />
            )}
            {pos.sl && (
              <line
                x1={40}
                x2={width - 76}
                y1={toY(pos.sl)}
                y2={toY(pos.sl)}
                stroke="#f43f5e"
                strokeDasharray="2 2"
              />
            )}
            {pos.liquidationPrice && (
              <line
                x1={40}
                x2={width - 76}
                y1={toY(pos.liquidationPrice)}
                y2={toY(pos.liquidationPrice)}
                stroke="#f97316"
                strokeWidth="1.4"
              />
            )}
          </g>
        ))}

        <line
          x1={40}
          x2={width - 76}
          y1={toY(currentPrice)}
          y2={toY(currentPrice)}
          stroke="#e2e8f0"
          strokeWidth="1"
          strokeDasharray="2 2"
        />
        <rect x={width - 74} y={toY(currentPrice) - 9} width={70} height={18} rx={3} fill="#059669" />
        <text x={width - 70} y={toY(currentPrice) + 3} fill="#ffffff" fontSize="10" fontWeight="bold">
          {formatPrice(currentPrice, asset)}
        </text>

        {drawings.map((d, idx) => {
          if (d.type === 'RAY') {
            return (
              <line
                key={idx}
                x1={40}
                x2={width - 76}
                y1={d.y}
                y2={d.y}
                stroke="#a78bfa"
                strokeWidth="1.5"
              />
            );
          }
          if (d.type === 'FIB' && d.p1 && d.p2) {
            const levels = [0, 0.382, 0.5, 0.618, 1];
            return (
              <g key={idx}>
                {levels.map((lv) => {
                  const y = d.p1.y + (d.p2.y - d.p1.y) * lv;
                  return (
                    <g key={lv}>
                      <line x1={d.p1.x} x2={d.p2.x} y1={y} y2={y} stroke="#c084fc" strokeDasharray="3 2" />
                      <text x={d.p2.x + 4} y={y + 3} fill="#d8b4fe" fontSize="9">
                        Fib {(lv * 100).toFixed(1)}%
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          }
          if (d.p1 && d.p2) {
            const pct = (((d.p2.price - d.p1.price) / d.p1.price) * 100).toFixed(2);
            return (
              <g key={idx}>
                <line
                  x1={d.p1.x}
                  y1={d.p1.y}
                  x2={d.p2.x}
                  y2={d.p2.y}
                  stroke={d.type === 'RULER' ? '#38bdf8' : '#f472b6'}
                  strokeWidth="1.8"
                />
                {d.type === 'RULER' && (
                  <text x={(d.p1.x + d.p2.x) / 2} y={Math.min(d.p1.y, d.p2.y) - 4} fill="#7dd3fc" fontSize="10">
                    {pct}%
                  </text>
                )}
              </g>
            );
          }
          return null;
        })}

        {showRSI && (
          <g>
            <line x1={40} x2={width - 76} y1={rsiTop} y2={rsiTop} stroke="#334155" />
            <text x={44} y={rsiTop + 11} fill="#c084fc" fontSize="10">
              RSI(14)
            </text>
            <line x1={40} x2={width - 76} y1={rsiTop + rsiHeight * 0.3} y2={rsiTop + rsiHeight * 0.3} stroke="#475569" strokeDasharray="2 2" />
            <line x1={40} x2={width - 76} y1={rsiTop + rsiHeight * 0.7} y2={rsiTop + rsiHeight * 0.7} stroke="#475569" strokeDasharray="2 2" />
            <polyline
              fill="none"
              stroke="#c084fc"
              strokeWidth="1.4"
              points={rsi
                .map((val, idx) => {
                  if (val === null) return null;
                  const y = rsiTop + 14 + (1 - val / 100) * (rsiHeight - 18);
                  return `${toX(idx)},${y}`;
                })
                .filter(Boolean)
                .join(' ')}
            />
          </g>
        )}
      </svg>
    </div>
  );
}
