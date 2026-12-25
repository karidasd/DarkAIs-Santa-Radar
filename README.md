![Santa Won't Save Your Portfolio — Animated Snow Banner](docs/santa-snow-banner.svg)

# DarkAIs-Santa-Radar (Gifts Edition) — Santa Won't Save Your Portfolio 🎅🎁❄️

> **"Santa Claus doesn't hand out free alpha — seasonal 'Santa' memecoins hand your money to Block-0 snipers. Check 76 years of hard quant data & 6-Gate on-chain filters before you get rekt."**  
> **Author:** [Dimitris Karydas (DarkAIs)](https://www.linkedin.com/in/dimitris-karydas-04638362/) • [Portfolio](https://karidasd.github.io/)

[![Live Radar](https://img.shields.io/badge/Live%20Radar-GitHub%20Pages-ef4444?style=flat-square)](https://karidasd.github.io/DarkAIs-Santa-Radar/)
[![Edition](https://img.shields.io/badge/Edition-Gifts%20%26%206--Gate%20Lab-fbbf24?style=flat-square)](https://karidasd.github.io/DarkAIs-Santa-Radar/)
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
- **Tab 2 — Live Santa Memecoin Rug-Risk Radar (Active Dec 22 – Jan 7):** Built on the free **DexScreener API** (reusing patterns from [`solana-insider-detector`](https://github.com/karidasd/solana-insider-detector)) — interactive **SVG Blip Radar**, 7 holiday keyword pills (`SANTA`, `XMAS`, `RIZZMAS`, etc.), `0–100` Rug-Risk Score, **Token Forensic Modal** & **$100 Exit-Liquidity Stress Test**.
- **Tab 3 — Myth vs. Reality & Free Code:** Copy-paste TradingView Pine Script v5 indicator ([`pine/darkais_santa_rally_v5.pine`](pine/darkais_santa_rally_v5.pine)) & Python pipeline ([`pipeline/update_santa_data.py`](pipeline/update_santa_data.py)).
- **Tab 4 — 🎁 Santa's Quant Gifts (Experimental Lab):**
  - **Animated Chimney Gift Boxes:** Santa drops wrapped gifts down the chimney with `2x / 10x / 100x` target FDV tags, confetti burst & chime on unwrap!
  - **3 Algorithmic Gift Tiers + S&P 500 Benchmark:** *Gift 1 — Survival Tier* (#1 Quant Score), *Gift 2 — Momentum Balance Tier*, *Gift 3 — High-Risk Lottery Tier* (explicit extreme-risk warning), and *Gift 4 — Real 76-Year S&P 500 Santa Rally*.
  - **Strict 6-Gate Hard Filter + Live `RugCheck.xyz`:** Checks Mint/Freeze/LP, Top 10 Holders `<30%`, Liquidity `≥ $100K`, Age `≥ 7d`, Organic Orderflow & Multi-Timeframe Trend + **📊 2x / 10x / 100x Reality Meter**.
  - **🧪 $100 Paper-Trading Experiment Log:** Forward-test any gift with €0 real money and live DexScreener price updates.
- **Festive Experience & Automation:** Live snowfall, twinkling lights, always-on royalty-free Web Audio Christmas music (`🔔`), full mobile responsiveness & **GitHub Actions** ([`.github/workflows/update-radar.yml`](.github/workflows/update-radar.yml)) refreshing data at €0/month.

## Disclaimer
**Educational & anti-scam research purposes only.** Nothing in this repository constitutes investment, financial, or trading advice.
