"""DarkAIs-Santa-Radar:
1. Real historical Santa Claus Rally study (Last 5 trading days of Dec + First 2 trading days of Jan)
   across S&P 500 (^GSPC, 1950–2026), Nasdaq (^IXIC), Bitcoin (BTC-USD), Gold (GC=F), and ATHEX (GD.AT).
   Computes win rate, average return, best/worst years, Yale Hirsch next-year rule, and Welch t-test p-value.
2. Live DexScreener seasonal memecoin scanner (SANTA / XMAS / CHRISTMAS) with transparent
   quantitative Rug-Risk Score (0–100) and red-flag breakdown (reusing DexScreener pattern from
   solana-insider-detector).

Educational & research purposes only — not investment advice.
"""

from __future__ import annotations

import json
import logging
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import requests
import yfinance as yf
from scipy import stats

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger("darkais-santa-radar")

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "docs" / "data" / "santa_snapshot.json"

ASSETS = [
    {"id": "SP500", "ticker": "^GSPC", "name": "S&P 500", "start": "1950-01-01", "market": "US"},
    {"id": "NASDAQ", "ticker": "^IXIC", "name": "Nasdaq Composite", "start": "1971-01-01", "market": "US"},
    {"id": "GOLD", "ticker": "GC=F", "name": "Gold Futures (XAU)", "start": "2000-01-01", "market": "Commodity"},
    {"id": "BTC", "ticker": "BTC-USD", "name": "Bitcoin (BTC)", "start": "2014-01-01", "market": "Crypto"},
    {"id": "ATHEX", "ticker": "GD.AT", "aliases": ["^ATG"], "name": "ATHEX General (Greece)", "start": "2000-01-01", "market": "Greece"},
]

MEME_QUERIES = ["SANTA", "XMAS", "CHRISTMAS"]


def _r(val: float | None, ndigits: int = 2) -> float | None:
    if val is None or np.isnan(val) or np.isinf(val):
        return None
    return round(float(val), ndigits)


def fetch_history(ticker: str, start: str, aliases: list[str] | None = None) -> tuple[str, pd.Series]:
    for sym in [ticker] + (aliases or []):
        try:
            df = yf.Ticker(sym).history(start=start, auto_adjust=True)
            if df is not None and not df.empty and len(df) > 60:
                s = df["Close"].dropna()
                s.index = pd.to_datetime(s.index).tz_localize(None)
                return sym, s
        except Exception as exc:
            log.warning("yfinance failed for %s: %s", sym, exc)
    return ticker, pd.Series(dtype=float)


def analyze_santa_rally(close: pd.Series, meta: dict[str, Any]) -> dict[str, Any]:
    """Compute exact 7-trading-day Santa Rally (last 5 Dec + first 2 Jan) per year."""
    if close.empty:
        return {"id": meta["id"], "name": meta["name"], "ticker": meta["ticker"], "years": []}

    years_avail = sorted(set(close.index.year))
    records: list[dict[str, Any]] = []

    for y in years_avail:
        dec = close[(close.index.year == y) & (close.index.month == 12)]
        jan = close[(close.index.year == y + 1) & (close.index.month == 1)]
        if len(dec) < 6 or len(jan) < 2:
            continue

        # Entry at close of the 6th-to-last trading day of Dec -> covers last 5 trading days of Dec + first 2 of Jan
        start_price = float(dec.iloc[-6])
        end_price = float(jan.iloc[1])
        if start_price <= 0:
            continue
        santa_ret = (end_price / start_price - 1.0) * 100.0

        # Next full calendar year return (y+1) to test Yale Hirsch's indicator
        next_y = close[close.index.year == y + 1]
        next_y_ret = None
        if len(next_y) > 40:
            next_y_ret = (float(next_y.iloc[-1]) / float(next_y.iloc[0]) - 1.0) * 100.0

        records.append({
            "year": y,
            "label": f"{y}/{str(y + 1)[-2:]}",
            "ret": _r(santa_ret, 2),
            "next_year_ret": _r(next_y_ret, 2),
            "start_date": dec.index[-6].strftime("%Y-%m-%d"),
            "end_date": jan.index[1].strftime("%Y-%m-%d"),
        })

    # Live current-year partial window (if we are in late December)
    now = datetime.now(timezone.utc)
    cur_y = now.year
    dec_cur = close[(close.index.year == cur_y) & (close.index.month == 12)]
    live_window = None
    if len(dec_cur) >= 6:
        # Take Dec 18-ish or last <=5 bars available
        base_idx = max(0, len(dec_cur) - min(6, len(dec_cur)))
        p0 = float(dec_cur.iloc[base_idx])
        p1 = float(dec_cur.iloc[-1])
        live_window = {
            "label": f"{cur_y}/{str(cur_y + 1)[-2:]} (Live)",
            "start_date": dec_cur.index[base_idx].strftime("%Y-%m-%d"),
            "latest_date": dec_cur.index[-1].strftime("%Y-%m-%d"),
            "latest_price": _r(p1, 2),
            "ret_so_far": _r((p1 / p0 - 1.0) * 100.0, 2) if p0 > 0 else 0.0,
        }

    rets = np.array([r["ret"] for r in records if r["ret"] is not None], dtype=float)
    win_rate = float((rets > 0).mean() * 100.0) if len(rets) else 0.0
    avg_ret = float(rets.mean()) if len(rets) else 0.0
    med_ret = float(np.median(rets)) if len(rets) else 0.0

    # Compare against ALL rolling 7-trading-day windows in the entire history (Welch t-test)
    all_7d = ((close / close.shift(7)) - 1.0).dropna().values * 100.0
    p_value = None
    baseline_7d = None
    if len(rets) >= 5 and len(all_7d) > 30:
        baseline_7d = float(np.mean(all_7d))
        _, pval = stats.ttest_ind(rets, all_7d, equal_var=False)
        p_value = _r(float(pval), 4)

    # Yale Hirsch rule: Next-year avg return after positive vs negative Santa Rally
    pos_next = [r["next_year_ret"] for r in records if r["ret"] is not None and r["ret"] > 0 and r["next_year_ret"] is not None]
    neg_next = [r["next_year_ret"] for r in records if r["ret"] is not None and r["ret"] <= 0 and r["next_year_ret"] is not None]

    best = max(records, key=lambda x: x["ret"]) if records else None
    worst = min(records, key=lambda x: x["ret"]) if records else None

    return {
        "id": meta["id"],
        "ticker": meta["ticker"],
        "name": meta["name"],
        "market": meta["market"],
        "sample_years": len(records),
        "win_rate_pct": _r(win_rate, 1),
        "avg_ret_pct": _r(avg_ret, 2),
        "median_ret_pct": _r(med_ret, 2),
        "baseline_7d_pct": _r(baseline_7d, 2),
        "p_value": p_value,
        "significant_5pct": bool(p_value is not None and p_value < 0.05),
        "next_yr_after_pos_pct": _r(float(np.mean(pos_next)), 2) if pos_next else None,
        "next_yr_after_neg_pct": _r(float(np.mean(neg_next)), 2) if neg_next else None,
        "best": best,
        "worst": worst,
        "live": live_window,
        "years": records[-40:],  # last up to 40 years for crisp charting
    }


def score_memecoin_rug_risk(pair: dict[str, Any]) -> dict[str, Any]:
    """Compute transparent 0–100 Rug-Risk Score for a DexScreener pair."""
    liq = float((pair.get("liquidity") or {}).get("usd") or 0.0)
    fdv = float(pair.get("fdv") or pair.get("marketCap") or 0.0)
    vol24 = float((pair.get("volume") or {}).get("h24") or 0.0)
    chg1 = float((pair.get("priceChange") or {}).get("h1") or 0.0)
    chg6 = float((pair.get("priceChange") or {}).get("h6") or 0.0)
    chg24 = float((pair.get("priceChange") or {}).get("h24") or 0.0)
    price = float(pair.get("priceUsd") or 0.0)
    created_ms = pair.get("pairCreatedAt")
    age_days = None
    if created_ms:
        age_days = max(0.0, (time.time() * 1000.0 - float(created_ms)) / 86_400_000.0)

    txns = (pair.get("txns") or {}).get("h24") or {}
    buys = int(txns.get("buys") or 0)
    sells = int(txns.get("sells") or 0)

    risk = 0
    flags: list[str] = []

    if liq < 5_000:
        risk += 35
        flags.append("Critical Liquidity (<$5K)")
    elif liq < 25_000:
        risk += 22
        flags.append("Low Liquidity (<$25K)")
    elif liq < 75_000:
        risk += 10
        flags.append("Thin Liquidity")

    if liq > 0 and fdv > 0:
        ratio = fdv / liq
        if ratio > 25:
            risk += 25
            flags.append(f"Extreme FDV/Liq ({ratio:.0f}x)")
        elif ratio > 10:
            risk += 14
            flags.append(f"High FDV/Liq ({ratio:.0f}x)")

    if age_days is not None:
        if age_days < 3:
            risk += 20
            flags.append(f"Brand-New Pair ({age_days:.1f}d)")
        elif age_days < 14:
            risk += 12
            flags.append(f"Fresh Seasonal Pair ({age_days:.0f}d)")

    if chg24 <= -40:
        risk += 20
        flags.append(f"Severe 24h Crash ({chg24:.0f}%)")
    elif chg24 <= -20:
        risk += 10
        flags.append(f"Heavy 24h Drop ({chg24:.0f}%)")
    elif chg24 >= 200:
        risk += 15
        flags.append(f"Parabolic Pump ({chg24:+.0f}%)")

    if liq > 0 and vol24 / liq > 15:
        risk += 10
        flags.append("Wash/Bot Volume Spike")

    if buys + sells < 15:
        risk += 10
        flags.append("Dead/Illiquid Book")

    if 0 < fdv < 1_000_000:
        risk += 12
        flags.append("Micro-Cap (<$1M)")

    score = min(100, risk)
    level = "CRITICAL" if score >= 75 else ("HIGH" if score >= 50 else ("MEDIUM" if score >= 25 else "MODERATE"))
    base = pair.get("baseToken") or {}

    return {
        "symbol": str(base.get("symbol") or "???")[:16],
        "name": str(base.get("name") or "Unknown")[:36],
        "address": str(base.get("address") or ""),
        "chain": str(pair.get("chainId") or "unknown"),
        "dex": str(pair.get("dexId") or "dex"),
        "price_usd": price,
        "liquidity_usd": round(liq, 2),
        "fdv_usd": round(fdv, 2),
        "volume_24h": round(vol24, 2),
        "change_1h": _r(chg1, 1),
        "change_6h": _r(chg6, 1),
        "change_24h": _r(chg24, 1),
        "age_days": _r(age_days, 1) if age_days is not None else None,
        "buys_24h": buys,
        "sells_24h": sells,
        "rug_score": score,
        "risk_level": level,
        "flags": flags[:4],
        "url": str(pair.get("url") or ""),
    }


def scan_santa_memecoins(limit: int = 30) -> list[dict[str, Any]]:
    seen_addr: set[str] = set()
    scored: list[dict[str, Any]] = []
    for q in MEME_QUERIES:
        try:
            resp = requests.get(f"https://api.dexscreener.com/latest/dex/search?q={q}", timeout=12)
            if not resp.ok:
                continue
            for pair in (resp.json().get("pairs") or []):
                base = pair.get("baseToken") or {}
                sym = (base.get("symbol") or "").upper()
                name = (base.get("name") or "").upper()
                addr = base.get("address") or ""
                if not addr or addr in seen_addr:
                    continue
                if not any(k in sym or k in name for k in ("SANTA", "XMAS", "CHRISTMAS", "CLAUS", "RIZZMAS")):
                    continue
                seen_addr.add(addr)
                scored.append(score_memecoin_rug_risk(pair))
        except Exception as exc:
            log.warning("DexScreener query %s failed: %s", q, exc)
        time.sleep(0.4)

    scored.sort(key=lambda x: (x["volume_24h"], x["liquidity_usd"]), reverse=True)
    return scored[:limit]


def main() -> None:
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)

    rally_results = []
    for meta in ASSETS:
        log.info("Analyzing Santa Claus Rally for %s (%s)", meta["name"], meta["ticker"])
        sym, close = fetch_history(meta["ticker"], meta["start"], meta.get("aliases"))
        res = analyze_santa_rally(close, {**meta, "ticker": sym})
        rally_results.append(res)

    now_utc = datetime.now(timezone.utc)
    in_crypto_window = (now_utc.month == 12 and now_utc.day >= 22) or (now_utc.month == 1 and now_utc.day <= 7)
    if in_crypto_window:
        log.info("Inside Dec 22 - Jan 7 window: scanning seasonal SANTA/XMAS memecoins via DexScreener...")
        memes = scan_santa_memecoins(limit=30)
    else:
        log.info("Outside Dec 22 - Jan 7 window: preserving archived memecoin snapshot.")
        prev = json.loads(OUT_PATH.read_text(encoding="utf-8")) if OUT_PATH.exists() else {}
        memes = (prev.get("memecoins") or {}).get("tokens") or []
    high_risk_pct = round(sum(1 for m in memes if m["rug_score"] >= 50) / max(1, len(memes)) * 100.0, 1)
    red_24h_pct = round(sum(1 for m in memes if (m["change_24h"] or 0) < 0) / max(1, len(memes)) * 100.0, 1)

    snapshot = {
        "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "mode": "live",
        "assets": rally_results,
        "memecoins": {
            "count": len(memes),
            "high_risk_pct": high_risk_pct,
            "red_24h_pct": red_24h_pct,
            "tokens": memes,
        },
    }
    OUT_PATH.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2), encoding="utf-8")
    log.info("Wrote %s (%d rally assets, %d Santa memecoins)", OUT_PATH, len(rally_results), len(memes))


if __name__ == "__main__":
    main()
