# DarkAIs-Santa-Radar — Real Santa Claus Rally (1950–2026) vs. Santa Memecoin Rug-Pulls

> **75-Year Quantitative Seasonality Myth-Buster (S&P 500, Nasdaq, Gold, Bitcoin & ATHEX) + Live DexScreener Anti-Rug Scanner for Seasonal "Santa" Crypto Tokens (€0/month Open-Source)**  
> **Author:** [Dimitris Karydas (DarkAIs)](https://www.linkedin.com/in/dimitris-karydas-04638362/) • [Portfolio](https://karidasd.github.io/)

[![Live Radar](https://img.shields.io/badge/Live%20Radar-GitHub%20Pages-38bdf8?style=flat-square)](https://karidasd.github.io/DarkAIs-Santa-Radar/)
[![Languages](https://img.shields.io/badge/UI-EN%20%26%20%CE%95%CE%9B-10b981?style=flat-square)](https://karidasd.github.io/DarkAIs-Santa-Radar/)
[![License](https://img.shields.io/badge/License-MIT-fbbf24?style=flat-square)](LICENSE)

---

## Why This Exists
Every December, two very different things happen:
1. **The Real Santa Claus Rally (Yale Hirsch, 1972):** The last 5 trading days of December + first 2 trading days of January on institutional markets (`S&P 500`, `Nasdaq`, `Gold`, `Bitcoin`, `ATHEX`). We backtest **75 years of real Yahoo Finance data** with a **Welch t-test (p-value)** against random 7-day windows and test Yale Hirsch's next-year indicator.
2. **Seasonal "Santa / Xmas" Memecoin Traps:** Hundreds of freshly minted tokens (`SANTA`, `XMAS`, `RIZZMAS`, etc.) launch with thin liquidity and sniper wallets — and **98%+ crash -90% to -99.9%** right after Christmas.

## What Is Included
- **Tab 1 — Real Santa Rally (1950–2026):** Interactive Win Rate %, Avg 7D Return vs Random 7D Baseline, Welch t-test p-value, Yale Hirsch Next-Year test, Live 2026/27 Window tracker & 40-year bar chart across **S&P 500, Nasdaq, Gold, Bitcoin & ATHEX (Greece)**.
- **Tab 2 — Live Santa Memecoin Rug-Risk Radar:** Built on the free **DexScreener API** (reusing patterns from [`solana-insider-detector`](https://github.com/karidasd/solana-insider-detector)) — scores live `SANTA` / `XMAS` tokens `0–100` on liquidity, FDV/Liquidity ratio, pair age, 24h crashes & wash volume, plus a **custom token address inspector**.
- **Tab 3 — Myth vs. Reality & Free Code:** Copy-paste TradingView Pine Script v5 indicator ([`pine/darkais_santa_rally_v5.pine`](pine/darkais_santa_rally_v5.pine)) & Python pipeline ([`pipeline/update_santa_data.py`](pipeline/update_santa_data.py)).
- **Automated GitHub Actions** ([`.github/workflows/update-radar.yml`](.github/workflows/update-radar.yml)): Auto-runs on push & daily during Dec–Jan to refresh `docs/data/santa_snapshot.json` at €0/month.

## Disclaimer
**Educational & anti-scam research purposes only.** Nothing in this repository constitutes investment, financial, or trading advice.
