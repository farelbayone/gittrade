# GitTradePro

Terminal simulasi *trading* kripto & saham (*paper trading*) berbasis React + Vite + Tailwind CSS yang siap di-*deploy* ke GitHub Pages maupun Vercel.

## Fitur Utama
- **Live & Simulated Market Data:** Stream harga kripto (`BTCUSDT`, `ETHUSDT`, `SOLUSDT`, `BNBUSDT`, `XRPUSDT`, `DOGEUSDT`) serta simulasi saham AS (`NVDA`, `AAPL`, `TSLA`) dan IDX (`BBRI.JK`, `BBCA.JK`, `TLKM.JK`) dengan *Market Scenario Simulator*.
- **Interactive Charting:** Candlestick / Line, MA7, MA25, RSI(14), *drawing tools* (*Trendline*, *Ray*, *Fib*, *Ruler*), garis *Entry / TP / SL / Liquidation*, serta *Focus Mode* (`F`).
- **Order Ticket & Risk Engine:** Market & Limit order, Long/Short dengan *leverage* `1x–50x`, TP/SL otomatis, likuidasi otomatis, serta *Position Risk Calculator* (`Apply Qty`).
- **Positions, Orders & Analytics:** Kelola posisi terbuka (edit TP/SL, tambah margin, *partial close* 50%, *close*), kelola *limit order*, pantau *Win Rate / Realized PnL / Profit Factor / Equity Curve*, dan *export* CSV.
- **Multi-Currency (USD / IDR):** Konversi tampilan harga, saldo, dan PnL ke Rupiah dengan kurs yang bisa diatur.

## Menjalankan Lokal
```bash
npm install
npm run dev
```

## Deploy ke GitHub Pages
1. Push kode ke *branch* `main` di repositori GitHub.
2. Buka **Settings > Pages** pada repositori, lalu pilih **Source: GitHub Actions**.
3. Workflow `.github/workflows/deploy.yml` akan otomatis mem-*build* dan mem-*publish* folder `dist/`.
