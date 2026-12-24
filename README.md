![Santa Won't Save Your Portfolio — Animated Snow Banner](docs/santa-snow-banner.svg)

# DarkAIs-Santa-Radar — Santa Won't Save Your Portfolio ❄️🚨

> **"Santa Claus doesn't hand out free alpha — seasonal 'Santa' memecoins hand your money to Block-0 snipers. Check 75 years of hard quant data before you get rekt."**  
> **Author:** [Dimitris Karydas (DarkAIs)](https://www.linkedin.com/in/dimitris-karydas-04638362/) • [Portfolio](https://karidasd.github.io/)

[![Live Radar](https://img.shields.io/badge/Live%20Radar-GitHub%20Pages-ef4444?style=flat-square)](https://karidasd.github.io/DarkAIs-Santa-Radar/)
[![Languages](https://img.shields.io/badge/UI-EN%20%26%20%CE%95%CE%9B-10b981?style=flat-square)](https://karidasd.github.io/DarkAIs-Santa-Radar/)
[![Cost](https://img.shields.io/badge/Hosting-%E2%82%AC0%2Fmonth-38bdf8?style=flat-square)](https://karidasd.github.io/DarkAIs-Santa-Radar/)
[![License](https://img.shields.io/badge/License-MIT-fbbf24?style=flat-square)](LICENSE)

---

## Stop Believing in Santa Claus — Look at the Math

Every December, retail traders fall for the exact same fairy tale in two different ways:

1. **The Real Santa Claus Rally (Yale Hirsch, 1972):** The last 5 trading days of December + first 2 trading days of January on institutional markets (`S&P 500`, `Nasdaq`, `Gold`, `Bitcoin`, `ATHEX`). We don't repeat Wall Street folklore — we run a **75-year Yahoo Finance backtest** with a **Welch t-test (`p-value`)** against random 7-day windows and test whether a negative Santa actually warns of a brutal year ahead.
2. **The "Santa" Memecoin Slaughterhouse:** Every December, hundreds of garbage `SANTA` / `XMAS` / `RIZZMAS` tokens launch with `<$10K` liquidity and Block-0 insider wallets. **98%+ bleed -90% to -99.9%** the second Christmas hype fades. Santa isn't bringing gifts — you're the exit liquidity.

---

## What Is Inside This Repo

- **Tab 1 — Real Santa Rally (1950–2026):** Win Rate %, Avg 7D Return vs. Random 7D Baseline, **Welch t-test p-value**, Yale Hirsch Next-Year test, Live 2026/27 Window tracker & 40-year bar chart across **S&P 500, Nasdaq, Gold, Bitcoin & ATHEX (Greece)**.
- **Tab 2 — Live Santa Memecoin Rug-Risk Radar:** Built on the free **DexScreener API** (reusing patterns from [`solana-insider-detector`](https://github.com/karidasd/solana-insider-detector)) — live-scans `SANTA` / `XMAS` tokens and flags `<$5K Liquidity`, extreme `FDV/Liquidity`, brand-new pairs, `-40%` crashes & wash volume with a `0–100` Rug-Risk Score + **Custom Token Address Inspector**.
- **Tab 3 — Myth vs. Reality & Free Code:** Copy-paste TradingView Pine Script v5 indicator ([`pine/darkais_santa_rally_v5.pine`](pine/darkais_santa_rally_v5.pine)) & Python pipeline ([`pipeline/update_santa_data.py`](pipeline/update_santa_data.py)).
- **Automated GitHub Actions** ([`.github/workflows/update-radar.yml`](.github/workflows/update-radar.yml)): Auto-runs on push & daily during Dec–Jan to refresh `docs/data/santa_snapshot.json` at €0/month.

## Disclaimer
**Educational & anti-scam research purposes only.** Nothing in this repository constitutes investment, financial, or trading advice.
