/* DarkAIs-Santa-Radar — Real Santa Rally Study + Live DexScreener Rug-Risk Radar */

let DATA = null;
let curLang = localStorage.getItem('sr_lang') || 'en';
let selectedAssetId = 'SP500';
let rallyChart = null;
let forcePreviewArchived = false;

function isSantaCryptoWindowActive(now = new Date()) {
  const m = now.getMonth() + 1; // 1..12
  const d = now.getDate();      // 1..31
  return (m === 12 && d >= 22) || (m === 1 && d <= 7);
}

function daysUntilDec22(now = new Date()) {
  const target = new Date(now.getFullYear(), 11, 22);
  if (now > target) target.setFullYear(now.getFullYear() + 1);
  return Math.ceil((target - now) / 86400000);
}

function spawnSnow() {
  const host = document.getElementById('snow-layer');
  if (!host) return;
  const glyphs = ['❄', '❅', '❆', '•'];
  let html = '';
  for (let i = 0; i < 34; i++) {
    const left = (i * 2.95 + (i % 3) * 1.1) % 100;
    const size = 9 + (i % 5) * 3;
    const dur = 6 + (i % 6) * 2.1;
    const delay = -(i * 0.7);
    const glyph = glyphs[i % glyphs.length];
    html += `<span class="flake" style="left:${left.toFixed(1)}%;font-size:${size}px;animation-duration:${dur.toFixed(1)}s;animation-delay:${delay.toFixed(1)}s;">${glyph}</span>`;
  }
  host.innerHTML = html;
}

function updateSeasonGate() {
  const active = isSantaCryptoWindowActive();
  const isEl = curLang === 'el';
  const pill = document.getElementById('season-pill-text');
  if (pill) {
    pill.textContent = active
      ? (isEl ? '🎄 ΕΝΕΡΓΟ ΠΑΡΑΘΥΡΟ CRYPTO: 22 ΔΕΚ – 7 ΙΑΝ' : '🎄 LIVE CRYPTO WINDOW: 22 DEC – 7 JAN')
      : (isEl ? `❄️ CRYPTO ΡΑΝΤΑΡ ΣΕ ΑΝΑΜΟΝΗ — ΑΝΟΙΓΕΙ 22 ΔΕΚ (${daysUntilDec22()} μέρες)` : `❄️ CRYPTO RADAR STANDBY — OPENS DEC 22 (${daysUntilDec22()}d left)`);
  }
  const hib = document.getElementById('crypto-hibernation');
  const wrap = document.getElementById('crypto-active-wrap');
  if (!hib || !wrap) return;
  if (active || forcePreviewArchived) {
    hib.style.display = 'none';
    wrap.style.display = 'block';
  } else {
    hib.style.display = 'block';
    wrap.style.display = 'none';
    hib.innerHTML = `
      <div style="font-size:2.4rem;">🎅❄️</div>
      <h2 style="margin:8px 0 6px;">${isEl ? 'Το Crypto Santa Radar Ενεργοποιείται 22/12 – 7/1' : 'Crypto Santa Radar Activates Dec 22 – Jan 7'}</h2>
      <p style="color:var(--muted);max-width:560px;margin:0 auto 16px;">${isEl ? `Αυτή τη στιγμή βρισκόμαστε εκτός εορταστικής περιόδου. Το ζωντανό σκανάρισμα DexScreener ενεργοποιείται ξανά στις <strong>22 Δεκεμβρίου</strong> (σε ${daysUntilDec22()} ημέρες).` : `We are currently outside the holiday rug-pull season. Live DexScreener scanning automatically unlocks on <strong>December 22</strong> (in ${daysUntilDec22()} days).`}</p>
      <button class="btn btn-ghost btn-sm" onclick="forcePreviewArchived=true;updateSeasonGate();">👁 ${isEl ? 'Προβολή τελευταίου αρχείου' : 'Preview Archived Snapshot'}</button>
    `;
  }
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtPct = (v, d = 2) => (v == null || Number.isNaN(v)) ? '—' : `${v >= 0 ? '+' : ''}${Number(v).toFixed(d)}%`;
const fmtUsd = (v) => {
  if (v == null || Number.isNaN(v)) return '—';
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${Number(v).toFixed(0)}`;
};

function switchView(name) {
  document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach((el) => el.classList.toggle('active', el.dataset.view === name));
  document.getElementById(`view-${name}`)?.classList.add('active');
}

function toggleTheme() {
  const isLight = document.body.classList.toggle('light');
  localStorage.setItem('sr_theme', isLight ? 'light' : 'dark');
  document.getElementById('theme-btn').textContent = isLight ? '🌙' : '☀️';
}

function setLang(lang) {
  curLang = lang;
  localStorage.setItem('sr_lang', lang);
  document.body.classList.toggle('el', lang === 'el');
  document.documentElement.lang = lang;
  document.getElementById('btn-en').classList.toggle('active', lang === 'en');
  document.getElementById('btn-el').classList.toggle('active', lang === 'el');
  updateSeasonGate();
  if (DATA) { renderRally(); renderMemes(); }
}

async function init() {
  spawnSnow();
  if (localStorage.getItem('sr_theme') === 'light') {
    document.body.classList.add('light');
    document.getElementById('theme-btn').textContent = '🌙';
  }
  document.body.classList.toggle('el', curLang === 'el');
  document.getElementById('btn-en').classList.toggle('active', curLang === 'en');
  document.getElementById('btn-el').classList.toggle('active', curLang === 'el');
  updateSeasonGate();

  try {
    const resp = await fetch(`data/santa_snapshot.json?t=${Date.now()}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    DATA = await resp.json();
  } catch (err) {
    document.getElementById('live-window-card').textContent = `Could not load santa_snapshot.json (${err.message}).`;
    return;
  }

  if (DATA.mode === 'seed') document.getElementById('seed-banner')?.classList.add('show');
  document.getElementById('hero-updated').textContent = `Updated: ${(DATA.updated_at || '').replace('T', ' ').replace('Z', ' UTC')}`;
  renderRally();
  renderMemes();
}

/* ---------- Tab 1: Real Santa Rally ---------- */
function renderRally() {
  const assets = DATA.assets || [];
  if (!assets.length) return;
  if (!assets.find((a) => a.id === selectedAssetId)) selectedAssetId = assets[0].id;

  document.getElementById('asset-pills').innerHTML = assets.map((a) => `
    <button class="a-pill ${a.id === selectedAssetId ? 'active' : ''}" onclick="selectedAssetId='${a.id}';renderRally();">${esc(a.name)}</button>
  `).join('');

  const a = assets.find((x) => x.id === selectedAssetId);
  const isEl = curLang === 'el';
  const sigTxt = a.significant_5pct
    ? (isEl ? 'Στατιστικά σημαντικό (p < 0.05)' : 'Statistically significant (p < 0.05)')
    : (isEl ? 'Όχι στατιστικά σημαντικό (p ≥ 0.05)' : 'Not statistically significant (p ≥ 0.05)');

  document.getElementById('rally-kpis').innerHTML = `
    <div class="card"><div class="kpi-label">${isEl ? 'Ιστορικό Win Rate' : 'Historical Win Rate'}</div><div class="kpi-val up">${a.win_rate_pct ?? '—'}%</div><div class="kpi-sub">${a.sample_years} ${isEl ? 'έτη δεδομένων' : 'years sampled'}</div></div>
    <div class="card"><div class="kpi-label">${isEl ? 'Μέση Απόδοση 7 Ημερών' : 'Avg 7-Day Santa Return'}</div><div class="kpi-val ${(a.avg_ret_pct || 0) >= 0 ? 'up' : 'dn'}">${fmtPct(a.avg_ret_pct)}</div><div class="kpi-sub">Random 7D avg: ${fmtPct(a.baseline_7d_pct)}</div></div>
    <div class="card"><div class="kpi-label">Welch t-test p-value</div><div class="kpi-val ${a.significant_5pct ? 'up' : 'gold'}">${a.p_value != null ? a.p_value.toFixed(4) : '—'}</div><div class="kpi-sub">${sigTxt}</div></div>
    <div class="card"><div class="kpi-label">${isEl ? 'Επόμενο Έτος (+ vs - Santa)' : 'Next Year (+ vs - Santa)'}</div><div class="kpi-val"><span class="up">${fmtPct(a.next_yr_after_pos_pct, 1)}</span> <span style="font-size:0.9rem;color:var(--muted);">vs</span> <span class="gold">${fmtPct(a.next_yr_after_neg_pct, 1)}</span></div><div class="kpi-sub">Yale Hirsch Indicator test</div></div>
  `;

  const lv = a.live;
  document.getElementById('live-window-card').innerHTML = lv
    ? `<strong>${esc(a.name)} — ${esc(lv.label)}:</strong> ${isEl ? 'Τελευταία τιμή' : 'Latest'} <strong>${lv.latest_price}</strong> (${esc(lv.latest_date)}) · ${isEl ? 'Απόδοση παραθύρου έως τώρα' : 'Window return so far'}: <strong class="${(lv.ret_so_far || 0) >= 0 ? 'up' : 'dn'}">${fmtPct(lv.ret_so_far)}</strong>`
    : `<strong>${esc(a.name)}:</strong> ${isEl ? 'Δεν υπάρχουν διαθέσιμα live δεδομένα για το τρέχον παράθυρο.' : 'No live December window data available yet.'}`;

  document.getElementById('rally-chart-title').textContent = `${a.name} (${a.ticker}) — 7-Day Santa Claus Rally Returns (%)`;
  document.getElementById('rally-best-worst').textContent = (a.best && a.worst)
    ? `Best: ${a.best.label} (${fmtPct(a.best.ret)}) · Worst: ${a.worst.label} (${fmtPct(a.worst.ret)})`
    : '';

  const yrs = a.years || [];
  if (rallyChart) rallyChart.destroy();
  const ctx = document.getElementById('rally-chart').getContext('2d');
  rallyChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: yrs.map((y) => y.label),
      datasets: [{
        data: yrs.map((y) => y.ret),
        backgroundColor: yrs.map((y) => (y.ret >= 0 ? 'rgba(16,185,129,0.8)' : 'rgba(239,68,68,0.82)')),
        borderRadius: 4,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#94a3b8', maxRotation: 45 }, grid: { display: false } },
        y: { ticks: { color: '#94a3b8', callback: (v) => `${v}%` }, grid: { color: 'rgba(148,163,184,0.12)' } },
      },
    },
  });
}

/* ---------- Tab 2: Live Santa Memecoin Rug-Risk Radar ---------- */
function scorePairClient(pair) {
  const liq = Number(pair.liquidity?.usd || 0);
  const fdv = Number(pair.fdv || pair.marketCap || 0);
  const vol24 = Number(pair.volume?.h24 || 0);
  const chg24 = Number(pair.priceChange?.h24 || 0);
  const ageDays = pair.pairCreatedAt ? Math.max(0, (Date.now() - Number(pair.pairCreatedAt)) / 86400000) : null;
  const buys = Number(pair.txns?.h24?.buys || 0);
  const sells = Number(pair.txns?.h24?.sells || 0);

  let risk = 0;
  const flags = [];
  if (liq < 5000) { risk += 35; flags.push('Critical Liquidity (<$5K)'); }
  else if (liq < 25000) { risk += 22; flags.push('Low Liquidity (<$25K)'); }
  else if (liq < 75000) { risk += 10; flags.push('Thin Liquidity'); }

  if (liq > 0 && fdv > 0) {
    const ratio = fdv / liq;
    if (ratio > 25) { risk += 25; flags.push(`Extreme FDV/Liq (${ratio.toFixed(0)}x)`); }
    else if (ratio > 10) { risk += 14; flags.push(`High FDV/Liq (${ratio.toFixed(0)}x)`); }
  }
  if (ageDays !== null) {
    if (ageDays < 3) { risk += 20; flags.push(`Brand-New (${ageDays.toFixed(1)}d)`); }
    else if (ageDays < 14) { risk += 12; flags.push(`Fresh Pair (${ageDays.toFixed(0)}d)`); }
  }
  if (chg24 <= -40) { risk += 20; flags.push(`Severe 24h Crash (${chg24.toFixed(0)}%)`); }
  else if (chg24 <= -20) { risk += 10; flags.push(`Heavy Drop (${chg24.toFixed(0)}%)`); }
  else if (chg24 >= 200) { risk += 15; flags.push(`Parabolic Pump (+${chg24.toFixed(0)}%)`); }
  if (liq > 0 && vol24 / liq > 15) { risk += 10; flags.push('Wash/Bot Volume'); }
  if (buys + sells < 15) { risk += 10; flags.push('Dead Book'); }

  const score = Math.min(100, risk);
  const level = score >= 75 ? 'CRITICAL' : (score >= 50 ? 'HIGH' : (score >= 25 ? 'MEDIUM' : 'MODERATE'));
  return {
    symbol: String(pair.baseToken?.symbol || '???').slice(0, 16),
    name: String(pair.baseToken?.name || 'Unknown').slice(0, 36),
    address: String(pair.baseToken?.address || ''),
    chain: String(pair.chainId || 'unknown'),
    dex: String(pair.dexId || 'dex'),
    liquidity_usd: liq, fdv_usd: fdv, volume_24h: vol24,
    change_24h: Number(chg24.toFixed(1)),
    age_days: ageDays !== null ? Number(ageDays.toFixed(1)) : null,
    rug_score: score, risk_level: level, flags: flags.slice(0, 4),
    url: String(pair.url || ''),
  };
}

function renderMemes() {
  const m = DATA.memecoins || { tokens: [] };
  const tokens = m.tokens || [];
  const isEl = curLang === 'el';
  const highRisk = tokens.filter((t) => t.rug_score >= 50).length;
  const red24 = tokens.filter((t) => (t.change_24h || 0) < 0).length;
  const liqs = tokens.map((t) => t.liquidity_usd || 0).sort((a, b) => a - b);
  const medLiq = liqs.length ? liqs[Math.floor(liqs.length / 2)] : 0;

  document.getElementById('meme-kpis').innerHTML = `
    <div class="card"><div class="kpi-label">${isEl ? 'Σκαναρισμένα Santa Tokens' : 'Santa Tokens Scanned'}</div><div class="kpi-val">${tokens.length}</div><div class="kpi-sub">Live DexScreener pairs</div></div>
    <div class="card"><div class="kpi-label">${isEl ? 'Υψηλού / Κρίσιμου Ρίσκου' : 'High / Critical Risk'}</div><div class="kpi-val dn">${tokens.length ? (highRisk / tokens.length * 100).toFixed(0) : 0}%</div><div class="kpi-sub">${highRisk} / ${tokens.length} (Score ≥ 50)</div></div>
    <div class="card"><div class="kpi-label">${isEl ? 'Κόκκινα στο 24ωρο' : 'Red in Last 24h'}</div><div class="kpi-val dn">${tokens.length ? (red24 / tokens.length * 100).toFixed(0) : 0}%</div><div class="kpi-sub">${red24} / ${tokens.length} tokens</div></div>
    <div class="card"><div class="kpi-label">${isEl ? 'Διάμεση Ρευστότητα' : 'Median Liquidity'}</div><div class="kpi-val gold">${fmtUsd(medLiq)}</div><div class="kpi-sub">&lt;$25K = extreme slippage/rug risk</div></div>
  `;

  const pillCls = (sc) => sc >= 75 ? 'bg-dn' : (sc >= 50 ? 'bg-gold' : 'bg-up');
  document.getElementById('meme-body').innerHTML = tokens.map((t) => `
    <tr>
      <td><a href="${esc(t.url || '#')}" target="_blank" rel="noopener" style="color:var(--ink);font-weight:800;text-decoration:none;">${esc(t.symbol)}</a> <span style="color:var(--muted);font-size:0.74rem;">${esc(t.name)}</span></td>
      <td><span style="color:var(--cyan);font-weight:700;text-transform:uppercase;font-size:0.72rem;">${esc(t.chain)}</span> · ${esc(t.dex)}</td>
      <td class="num">${fmtUsd(t.liquidity_usd)}</td>
      <td class="num">${fmtUsd(t.fdv_usd)}</td>
      <td class="num">${fmtUsd(t.volume_24h)}</td>
      <td class="num ${(t.change_24h || 0) >= 0 ? 'up' : 'dn'}">${fmtPct(t.change_24h, 1)}</td>
      <td class="num">${t.age_days != null ? `${t.age_days}d` : '—'}</td>
      <td><span class="risk-pill ${pillCls(t.rug_score)}">${t.rug_score}/100 · ${esc(t.risk_level)}</span></td>
      <td>${(t.flags || []).map((f) => `<span class="flag-chip">${esc(f)}</span>`).join('') || '—'}</td>
    </tr>
  `).join('') || `<tr><td colspan="9" style="text-align:center;color:var(--muted);padding:20px;">Click "Live Scan DexScreener Now" to load live tokens.</td></tr>`;
}

async function liveScanDexScreener() {
  const btn = document.getElementById('live-scan-btn');
  btn.disabled = true;
  btn.textContent = 'Scanning DexScreener…';
  try {
    const seen = new Set();
    const out = [];
    for (const q of ['SANTA', 'XMAS']) {
      const r = await fetch(`https://api.dexscreener.com/latest/dex/search?q=${q}`);
      if (!r.ok) continue;
      const d = await r.json();
      for (const pair of (d.pairs || [])) {
        const addr = pair.baseToken?.address;
        const sym = (pair.baseToken?.symbol || '').toUpperCase();
        const nm = (pair.baseToken?.name || '').toUpperCase();
        if (!addr || seen.has(addr)) continue;
        if (!['SANTA', 'XMAS', 'CHRISTMAS', 'CLAUS', 'RIZZMAS'].some((k) => sym.includes(k) || nm.includes(k))) continue;
        seen.add(addr);
        out.push(scorePairClient(pair));
      }
    }
    out.sort((a, b) => b.volume_24h - a.volume_24h);
    DATA.memecoins = { count: out.length, tokens: out.slice(0, 30) };
    renderMemes();
    document.getElementById('seed-banner')?.classList.remove('show');
  } catch (err) {
    alert(`DexScreener scan error: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = '🔴 Live Scan DexScreener Now';
  }
}

async function inspectCustomToken() {
  const addr = (document.getElementById('custom-addr').value || '').trim();
  const box = document.getElementById('custom-result');
  if (!addr) return;
  box.innerHTML = `<span style="color:var(--muted);font-size:0.82rem;">Checking DexScreener…</span>`;
  try {
    const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(addr)}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    const pairs = (d.pairs || []).sort((a, b) => Number(b.liquidity?.usd || 0) - Number(a.liquidity?.usd || 0));
    if (!pairs.length) { box.innerHTML = `<span class="dn" style="font-size:0.82rem;">No active DEX pairs found for that address.</span>`; return; }
    const t = scorePairClient(pairs[0]);
    box.innerHTML = `<div style="font-size:0.83rem;padding:10px 12px;border-radius:10px;background:rgba(15,23,42,0.7);border:1px solid var(--border);">
      <strong>${esc(t.symbol)}</strong> (${esc(t.name)}) · <span>${esc(t.chain.toUpperCase())}</span> · Liq: <strong>${fmtUsd(t.liquidity_usd)}</strong> · FDV: <strong>${fmtUsd(t.fdv_usd)}</strong> · 24h: <strong class="${t.change_24h >= 0 ? 'up' : 'dn'}">${fmtPct(t.change_24h, 1)}</strong> ·
      <span class="risk-pill ${t.rug_score >= 75 ? 'bg-dn' : (t.rug_score >= 50 ? 'bg-gold' : 'bg-up')}">${t.rug_score}/100 ${t.risk_level}</span>
      <div style="margin-top:6px;">${t.flags.map((f) => `<span class="flag-chip">${esc(f)}</span>`).join('')}</div>
    </div>`;
  } catch (err) {
    box.innerHTML = `<span class="dn" style="font-size:0.82rem;">Error: ${esc(err.message)}</span>`;
  }
}

function copyPine(btn) {
  navigator.clipboard?.writeText(document.getElementById('pine-code').textContent);
  if (btn) { const o = btn.textContent; btn.textContent = '✓ Copied!'; setTimeout(() => { btn.textContent = o; }, 1500); }
}

/* ---------- Web Audio API Christmas Music Box (100% Royalty-Free, Zero External Files) ---------- */
let audioCtx = null;
let musicPlaying = false;
let musicTimer = null;
let noteIdx = 0;

// Jingle Bells + We Wish You a Merry Christmas melody (freq Hz, duration beats)
const XMAS_NOTES = [
  // Jingle Bells chorus
  [659.25, 0.5], [659.25, 0.5], [659.25, 1.0],
  [659.25, 0.5], [659.25, 0.5], [659.25, 1.0],
  [659.25, 0.5], [783.99, 0.5], [523.25, 0.75], [587.33, 0.25], [659.25, 1.8],
  [698.46, 0.5], [698.46, 0.5], [698.46, 0.75], [698.46, 0.25],
  [698.46, 0.5], [659.25, 0.5], [659.25, 0.5], [659.25, 0.5],
  [659.25, 0.5], [587.33, 0.5], [587.33, 0.5], [659.25, 0.5], [587.33, 1.0], [783.99, 1.0],
  [659.25, 0.5], [659.25, 0.5], [659.25, 1.0],
  [659.25, 0.5], [659.25, 0.5], [659.25, 1.0],
  [659.25, 0.5], [783.99, 0.5], [523.25, 0.75], [587.33, 0.25], [659.25, 1.8],
  [698.46, 0.5], [698.46, 0.5], [698.46, 0.75], [698.46, 0.25],
  [698.46, 0.5], [659.25, 0.5], [659.25, 0.5], [659.25, 0.5],
  [783.99, 0.5], [783.99, 0.5], [698.46, 0.5], [587.33, 0.5], [523.25, 1.8],
  [0, 0.8],
  // We Wish You a Merry Christmas
  [392.00, 0.5], [523.25, 0.5], [523.25, 0.25], [587.33, 0.25], [523.25, 0.25], [493.88, 0.25],
  [440.00, 0.5], [440.00, 0.5], [440.00, 0.5],
  [587.33, 0.5], [587.33, 0.25], [659.25, 0.25], [587.33, 0.25], [523.25, 0.25],
  [493.88, 0.5], [392.00, 0.5], [392.00, 0.5],
  [659.25, 0.5], [659.25, 0.25], [698.46, 0.25], [659.25, 0.25], [587.33, 0.25],
  [523.25, 0.5], [440.00, 0.5], [392.00, 0.25], [392.00, 0.25],
  [440.00, 0.5], [587.33, 0.5], [493.88, 0.5], [523.25, 1.6],
  [0, 1.0],
];

function playChime(freq, durSec) {
  if (!audioCtx || freq <= 0) return;
  const now = audioCtx.currentTime;
  const osc1 = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc1.type = 'triangle';
  osc2.type = 'sine';
  osc1.frequency.setValueAtTime(freq, now);
  osc2.frequency.setValueAtTime(freq * 2, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec * 1.15);
  osc1.connect(gain);
  osc2.connect(gain);
  gain.connect(audioCtx.destination);
  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + durSec * 1.2);
  osc2.stop(now + durSec * 1.2);
}

function stepMusic() {
  if (!musicPlaying) return;
  const [freq, beats] = XMAS_NOTES[noteIdx % XMAS_NOTES.length];
  const durSec = beats * 0.42;
  playChime(freq, durSec);
  noteIdx = (noteIdx + 1) % XMAS_NOTES.length;
  musicTimer = setTimeout(stepMusic, durSec * 1000);
}

function toggleXmasMusic() {
  const btn = document.getElementById('music-btn');
  if (musicPlaying) {
    musicPlaying = false;
    clearTimeout(musicTimer);
    if (btn) btn.textContent = '🔔 🎵';
    return;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  musicPlaying = true;
  if (btn) btn.textContent = '🔊 ON';
  stepMusic();
}

init();
