export const ASSETS = [
  { symbol: 'BTCUSDT', name: 'Bitcoin', category: 'CRYPTO', binanceSymbol: 'btcusdt', basePrice: 96400 },
  { symbol: 'ETHUSDT', name: 'Ethereum', category: 'CRYPTO', binanceSymbol: 'ethusdt', basePrice: 3480 },
  { symbol: 'SOLUSDT', name: 'Solana', category: 'CRYPTO', binanceSymbol: 'solusdt', basePrice: 218 },
  { symbol: 'BNBUSDT', name: 'BNB', category: 'CRYPTO', binanceSymbol: 'bnbusdt', basePrice: 712 },
  { symbol: 'XRPUSDT', name: 'Ripple', category: 'CRYPTO', binanceSymbol: 'xrpusdt', basePrice: 2.38 },
  { symbol: 'DOGEUSDT', name: 'Dogecoin', category: 'CRYPTO', binanceSymbol: 'dogeusdt', basePrice: 0.41 },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', category: 'US_STOCK', basePrice: 138.5 },
  { symbol: 'AAPL', name: 'Apple Inc.', category: 'US_STOCK', basePrice: 246.2 },
  { symbol: 'TSLA', name: 'Tesla Inc.', category: 'US_STOCK', basePrice: 418.0 },
  { symbol: 'BBRI.JK', name: 'Bank Rakyat Indonesia', category: 'IDX_STOCK', basePrice: 4680, isIdrNative: true },
  { symbol: 'BBCA.JK', name: 'Bank Central Asia', category: 'IDX_STOCK', basePrice: 10250, isIdrNative: true },
  { symbol: 'TLKM.JK', name: 'Telkom Indonesia', category: 'IDX_STOCK', basePrice: 2790, isIdrNative: true },
];

export const SCENARIOS = {
  NORMAL: { label: 'Normal Market', drift: 0.0001, volatility: 0.0022 },
  BULL_BREAKOUT: { label: 'Bullish Breakout', drift: 0.0028, volatility: 0.0035 },
  FLASH_CRASH: { label: 'Flash Crash', drift: -0.0032, volatility: 0.0045 },
  VOLATILITY_SPIKE: { label: 'Volatility Spike', drift: 0.0, volatility: 0.0075 },
  SIDEWAYS: { label: 'Sideways Range', drift: 0.0, volatility: 0.0008 },
};

export function createInitialCandles(basePrice, count = 80) {
  const candles = [];
  let prevClose = basePrice * (0.98 + Math.random() * 0.04);
  const now = Math.floor(Date.now() / 1000) - count * 60;

  for (let i = 0; i < count; i++) {
    const open = prevClose;
    const change = (Math.random() - 0.49) * basePrice * 0.0045;
    const close = Math.max(basePrice * 0.2, open + change);
    const high = Math.max(open, close) + Math.random() * basePrice * 0.0025;
    const low = Math.min(open, close) - Math.random() * basePrice * 0.0025;
    candles.push({
      time: now + i * 60,
      open,
      high,
      low,
      close,
      volume: Math.round(50 + Math.random() * 450),
    });
    prevClose = close;
  }
  return candles;
}

export function stepCandlePrice(prevPrice, asset, scenarioKey = 'NORMAL') {
  const cfg = SCENARIOS[scenarioKey] || SCENARIOS.NORMAL;
  const shock = (Math.random() - 0.5) * 2 * cfg.volatility + cfg.drift;
  const rawNext = prevPrice * (1 + shock);
  if (asset.category === 'IDX_STOCK') {
    return Math.max(50, Math.round(rawNext / 10) * 10);
  }
  const decimals = prevPrice >= 100 ? 2 : prevPrice >= 1 ? 4 : 5;
  return Math.max(0.0001, Number(rawNext.toFixed(decimals)));
}

export function buildOrderBook(midPrice, isIdrNative = false) {
  const step = isIdrNative
    ? Math.max(10, Math.round(midPrice * 0.0015 / 10) * 10)
    : midPrice >= 100
      ? Number((midPrice * 0.0008).toFixed(2))
      : Number((midPrice * 0.0015).toFixed(4));

  const asks = [];
  const bids = [];
  let askCum = 0;
  let bidCum = 0;

  for (let i = 6; i >= 1; i--) {
    const price = Number((midPrice + i * step).toFixed(isIdrNative ? 0 : 4));
    const size = Number((0.4 + Math.random() * 8.5).toFixed(3));
    askCum += size;
    asks.push({ price, size, total: Number(askCum.toFixed(3)) });
  }

  for (let i = 1; i <= 6; i++) {
    const price = Math.max(1, Number((midPrice - i * step).toFixed(isIdrNative ? 0 : 4)));
    const size = Number((0.4 + Math.random() * 8.5).toFixed(3));
    bidCum += size;
    bids.push({ price, size, total: Number(bidCum.toFixed(3)) });
  }

  return { asks: asks.reverse(), bids };
}
