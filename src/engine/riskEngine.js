export function calculatePositionSize({
  equity,
  riskPercent,
  entryPrice,
  stopLossPrice,
  leverage = 1,
}) {
  const riskAmount = Math.max(0, equity * (Number(riskPercent || 0) / 100));
  const priceDiff = Math.abs(Number(entryPrice || 0) - Number(stopLossPrice || 0));
  if (!entryPrice || !stopLossPrice || priceDiff <= 0) {
    return { qty: 0, riskAmount, notional: 0, marginRequired: 0 };
  }
  const qty = riskAmount / priceDiff;
  const notional = qty * entryPrice;
  const marginRequired = notional / Math.max(1, Number(leverage || 1));
  return { qty, riskAmount, notional, marginRequired };
}

export function calculateLiquidationPrice({ side, entryPrice, leverage, mmr = 0.005 }) {
  if (!leverage || leverage <= 1) return null;
  if (side === 'LONG') {
    return entryPrice * (1 - 1 / leverage + mmr);
  }
  return entryPrice * (1 + 1 / leverage - mmr);
}

export function evaluatePositionTick(position, currentPrice) {
  const { side, entryPrice, qty, margin, tp, sl, liquidationPrice } = position;
  const pnl =
    side === 'LONG'
      ? (currentPrice - entryPrice) * qty
      : (entryPrice - currentPrice) * qty;

  if (liquidationPrice) {
    const hitLiq =
      (side === 'LONG' && currentPrice <= liquidationPrice) ||
      (side === 'SHORT' && currentPrice >= liquidationPrice);
    if (hitLiq) {
      return { status: 'LIQUIDATED', pnl: -margin, closePrice: liquidationPrice };
    }
  }

  if (tp && ((side === 'LONG' && currentPrice >= tp) || (side === 'SHORT' && currentPrice <= tp))) {
    return { status: 'CLOSED_TP', pnl, closePrice: tp };
  }

  if (sl && ((side === 'LONG' && currentPrice <= sl) || (side === 'SHORT' && currentPrice >= sl))) {
    return { status: 'CLOSED_SL', pnl, closePrice: sl };
  }

  return { status: 'OPEN', pnl };
}
