/* DarkAIs-Santa-Radar — Real Santa Rally Study + Live DexScreener Rug-Risk Radar */

let DATA = null;
let curLang = localStorage.getItem('sr_lang') || 'en';
let selectedAssetId = 'SP500';
let rallyChart = null;
let forcePreviewArchived = false;
let memeSort = { key: 'volume_24h', dir: -1 };
let activeKeyword = 'SANTA';
let autoRefTimer = null;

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
  if (name === 'gifts') { renderGifts(); renderPaperTrades(); }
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
  renderGifts();
  renderPaperTrades();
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
  if (fdv > 0 && fdv < 1_000_000) { risk += 12; flags.push('Micro-Cap (<$1M)'); }

  const score = Math.min(100, risk);
  const level = score >= 75 ? 'CRITICAL' : (score >= 50 ? 'HIGH' : (score >= 25 ? 'MEDIUM' : 'MODERATE'));
  return {
    symbol: String(pair.baseToken?.symbol || '???').slice(0, 16),
    name: String(pair.baseToken?.name || 'Unknown').slice(0, 36),
    address: String(pair.baseToken?.address || ''),
    chain: String(pair.chainId || 'unknown'),
    dex: String(pair.dexId || 'dex'),
    price_usd: Number(pair.priceUsd || 0),
    liquidity_usd: liq, fdv_usd: fdv, volume_24h: vol24,
    change_1h: Number(pair.priceChange?.h1 || 0),
    change_6h: Number(pair.priceChange?.h6 || 0),
    change_24h: Number(chg24.toFixed(1)),
    buys_24h: buys, sells_24h: sells,
    age_days: ageDays !== null ? Number(ageDays.toFixed(1)) : null,
    rug_score: score, risk_level: level, flags: flags.slice(0, 4),
    url: String(pair.url || ''),
  };
}

function sortMemes(key) {
  if (memeSort.key === key) memeSort.dir *= -1;
  else memeSort = { key, dir: key === 'symbol' ? 1 : -1 };
  renderMemes();
}

function getFilteredMemes() {
  const tokens = [...(DATA.memecoins?.tokens || [])];
  const ch = document.getElementById('m-chain')?.value || 'ALL';
  const rk = document.getElementById('m-risk')?.value || 'ALL';
  const filtered = tokens.filter((t) => {
    if (ch !== 'ALL' && (t.chain || '').toLowerCase() !== ch) return false;
    if (rk === 'CRIT' && t.rug_score < 75) return false;
    if (rk === 'HIGH' && t.rug_score < 50) return false;
    if (rk === 'GREEN' && (t.change_24h || 0) <= 0) return false;
    if (rk === 'RED' && (t.change_24h || 0) >= 0) return false;
    return true;
  });
  filtered.sort((a, b) => {
    const va = a[memeSort.key] ?? -Infinity;
    const vb = b[memeSort.key] ?? -Infinity;
    if (typeof va === 'string') return va.localeCompare(vb) * memeSort.dir;
    return (va - vb) * memeSort.dir;
  });
  return filtered;
}

function renderRadarSVG(tokens) {
  const svg = document.getElementById('live-radar-svg');
  if (!svg) return;
  let blips = '';
  tokens.slice(0, 22).forEach((t, idx) => {
    const r = 128 - (Math.min(100, t.rug_score || 0) / 100) * 102;
    const angle = (idx * 137.508) * (Math.PI / 180);
    const cx = 150 + Math.cos(angle) * r;
    const cy = 150 + Math.sin(angle) * r;
    const dotR = Math.max(4.5, Math.min(10, 4 + Math.log10(Math.max(100, t.volume_24h || 100)) * 0.9));
    const col = (t.change_24h || 0) >= 0 ? '#10b981' : '#ef4444';
    const cleanSym = String(t.symbol || '???').replace(/[^\w$.-]/g, '').slice(0, 7) || 'TOK';
    blips += `<g class="blip-node" data-idx="${idx}">
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${dotR.toFixed(1)}" fill="${col}" fill-opacity="0.88" stroke="#040b09" stroke-width="1"/>
      <text x="${(cx + dotR + 3).toFixed(1)}" y="${(cy + 3).toFixed(1)}" fill="#e2e8f0" font-size="8.5" font-weight="700">${esc(cleanSym)}</text>
    </g>`;
  });
  svg.innerHTML = `
    <circle cx="150" cy="150" r="134" fill="rgba(16,185,129,0.03)" stroke="rgba(251,191,36,0.28)" stroke-width="1"/>
    <circle cx="150" cy="150" r="92" fill="none" stroke="rgba(251,191,36,0.22)" stroke-dasharray="3 4"/>
    <circle cx="150" cy="150" r="52" fill="rgba(239,68,68,0.08)" stroke="rgba(239,68,68,0.42)" stroke-width="1.2"/>
    <line x1="16" y1="150" x2="284" y2="150" stroke="rgba(251,191,36,0.14)"/>
    <line x1="150" y1="16" x2="150" y2="284" stroke="rgba(251,191,36,0.14)"/>
    <path d="M 150 150 L 150 16 A 134 134 0 0 1 266 83 Z" fill="rgba(239,68,68,0.16)">
      <animateTransform attributeName="transform" type="rotate" from="0 150 150" to="360 150 150" dur="4.5s" repeatCount="indefinite"/>
    </path>
    ${blips}
    <circle cx="150" cy="150" r="3.5" fill="#fbbf24"/>
  `;
  svg.onclick = (e) => {
    const g = e.target.closest('.blip-node');
    if (g) openTokenModal(Number(g.dataset.idx));
  };
  svg.onmouseover = (e) => {
    const g = e.target.closest('.blip-node');
    if (!g) return;
    const t = lastRenderedMemes[Number(g.dataset.idx)];
    if (t) document.getElementById('radar-hover-lbl').textContent = `${t.symbol} · ${fmtPct(t.change_24h, 1)} · Risk ${t.rug_score}/100`;
  };
}

let lastRenderedMemes = [];

function renderMemes() {
  const allTokens = DATA.memecoins?.tokens || [];
  const tokens = getFilteredMemes();
  lastRenderedMemes = tokens;
  const isEl = curLang === 'el';
  const highRisk = allTokens.filter((t) => t.rug_score >= 50).length;
  const red24 = allTokens.filter((t) => (t.change_24h || 0) < 0).length;
  const liqs = allTokens.map((t) => t.liquidity_usd || 0).sort((a, b) => a - b);
  const medLiq = liqs.length ? liqs[Math.floor(liqs.length / 2)] : 0;

  document.getElementById('meme-kpis').innerHTML = `
    <div class="card"><div class="kpi-label">${isEl ? 'Σκαναρισμένα Tokens' : 'Tokens Scanned'}</div><div class="kpi-val">${allTokens.length}</div><div class="kpi-sub">Query: ${esc(activeKeyword)}</div></div>
    <div class="card"><div class="kpi-label">${isEl ? 'Υψηλού / Κρίσιμου Ρίσκου' : 'High / Critical Risk'}</div><div class="kpi-val dn">${allTokens.length ? (highRisk / allTokens.length * 100).toFixed(0) : 0}%</div><div class="kpi-sub">${highRisk} / ${allTokens.length} (Score ≥ 50)</div></div>
    <div class="card"><div class="kpi-label">${isEl ? 'Κόκκινα στο 24ωρο' : 'Red in Last 24h'}</div><div class="kpi-val dn">${allTokens.length ? (red24 / allTokens.length * 100).toFixed(0) : 0}%</div><div class="kpi-sub">${red24} / ${allTokens.length} tokens</div></div>
    <div class="card"><div class="kpi-label">${isEl ? 'Διάμεση Ρευστότητα' : 'Median Liquidity'}</div><div class="kpi-val gold">${fmtUsd(medLiq)}</div><div class="kpi-sub">&lt;$25K = extreme rug risk</div></div>
  `;

  const showEl = document.getElementById('m-showing');
  if (showEl) showEl.textContent = `Showing ${tokens.length} of ${allTokens.length} (click any row or radar dot)`;

  renderRadarSVG(tokens);

  const pillCls = (sc) => sc >= 75 ? 'bg-dn' : (sc >= 50 ? 'bg-gold' : 'bg-up');
  document.getElementById('meme-body').innerHTML = tokens.map((t, idx) => `
    <tr onclick="openTokenModal(${idx})">
      <td><strong>${esc(t.symbol)}</strong> <span style="color:var(--muted);font-size:0.74rem;">${esc(t.name)}</span></td>
      <td><span style="color:var(--gold);font-weight:700;text-transform:uppercase;font-size:0.72rem;">${esc(t.chain)}</span> · ${esc(t.dex)}</td>
      <td class="num">${fmtUsd(t.liquidity_usd)}</td>
      <td class="num">${fmtUsd(t.fdv_usd)}</td>
      <td class="num">${fmtUsd(t.volume_24h)}</td>
      <td class="num ${(t.change_24h || 0) >= 0 ? 'up' : 'dn'}">${fmtPct(t.change_24h, 1)}</td>
      <td class="num">${t.age_days != null ? `${t.age_days}d` : '—'}</td>
      <td><span class="risk-pill ${pillCls(t.rug_score)}">${t.rug_score}/100 · ${esc(t.risk_level)}</span></td>
      <td>${(t.flags || []).map((f) => `<span class="flag-chip">${esc(f)}</span>`).join('') || '—'}</td>
    </tr>
  `).join('') || `<tr><td colspan="9" style="text-align:center;color:var(--muted);padding:20px;">No tokens match these filters — try another holiday keyword or click Live Scan!</td></tr>`;
}

function openTokenModal(idx) {
  const t = lastRenderedMemes[idx];
  if (!t) return;
  const buys = t.buys_24h || 0;
  const sells = t.sells_24h || 0;
  const totTx = buys + sells;
  const buyPct = totTx ? (buys / totTx * 100) : 50;
  const fdvLiq = t.liquidity_usd > 0 ? (t.fdv_usd / t.liquidity_usd).toFixed(1) + 'x' : '∞';
  const slipPct = t.liquidity_usd > 0 ? Math.min(85, (100 / Math.max(100, t.liquidity_usd)) * 200).toFixed(2) : '99.0';

  document.getElementById('token-modal-body').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
      <div>
        <h2 style="margin:0;">🎅 ${esc(t.symbol)} — ${esc(t.name)}</h2>
        <div style="font-size:0.78rem;color:var(--muted);margin-top:4px;">${esc(t.chain.toUpperCase())} · ${esc(t.dex)} · Age: ${t.age_days != null ? `${t.age_days}d` : 'n/a'}</div>
      </div>
      <button class="icon-btn" onclick="closeTokenModal()">✕</button>
    </div>

    <div style="margin-top:14px;">
      <div style="display:flex;justify-content:space-between;font-size:0.8rem;font-weight:700;">
        <span>Rug-Risk Score</span>
        <span class="${t.rug_score >= 75 ? 'dn' : (t.rug_score >= 50 ? 'gold' : 'up')}">${t.rug_score} / 100 (${esc(t.risk_level)})</span>
      </div>
      <div class="gauge-track"><div class="gauge-pin" style="left:${t.rug_score}%;"></div></div>
    </div>

    <div class="grid-4" style="margin-top:14px;">
      <div class="card" style="padding:10px 12px;"><div class="kpi-label">Liquidity</div><strong style="font-size:1rem;">${fmtUsd(t.liquidity_usd)}</strong></div>
      <div class="card" style="padding:10px 12px;"><div class="kpi-label">FDV / Liq</div><strong style="font-size:1rem;">${fdvLiq}</strong></div>
      <div class="card" style="padding:10px 12px;"><div class="kpi-label">24h Vol</div><strong style="font-size:1rem;">${fmtUsd(t.volume_24h)}</strong></div>
      <div class="card" style="padding:10px 12px;"><div class="kpi-label">24h %</div><strong class="${(t.change_24h || 0) >= 0 ? 'up' : 'dn'}" style="font-size:1rem;">${fmtPct(t.change_24h, 1)}</strong></div>
    </div>

    <div style="margin-top:14px;">
      <div style="display:flex;justify-content:space-between;font-size:0.76rem;color:var(--muted);">
        <span>24h Buys: <strong class="up">${buys}</strong></span>
        <span>24h Sells: <strong class="dn">${sells}</strong></span>
      </div>
      <div class="bar-split">
        <div style="width:${buyPct.toFixed(1)}%;background:var(--emerald);"></div>
        <div style="width:${(100 - buyPct).toFixed(1)}%;background:var(--neg);"></div>
      </div>
    </div>

    <div style="margin-top:12px;">${(t.flags || []).map((f) => `<span class="flag-chip">${esc(f)}</span>`).join('') || '<span class="up" style="font-size:0.8rem;">No major heuristic flags triggered (still high risk!)</span>'}</div>

    <div class="sim-out" id="modal-sim-out">
      <strong>🎲 $100 Exit-Liquidity Stress Test:</strong> Estimated round-trip slippage on this pool is <strong>~${slipPct}%</strong>. If insiders dump -85% post-Christmas, your $100 becomes <strong>~$${Math.max(1, Math.round(100 * (1 - Number(slipPct)/100) * 0.15))}</strong>.
    </div>

    <div class="btn-row" style="margin-top:14px;">
      ${t.url ? `<a class="btn btn-primary btn-sm" href="${esc(t.url)}" target="_blank" rel="noopener">Open Chart on DexScreener ↗</a>` : ''}
      ${t.address ? `<button class="btn btn-ghost btn-sm" onclick="navigator.clipboard?.writeText('${esc(t.address)}');this.textContent='✓ Address Copied!';">📋 Copy Contract</button>` : ''}
    </div>
  `;
  document.getElementById('token-modal').classList.add('open');
}

function closeTokenModal() {
  document.getElementById('token-modal')?.classList.remove('open');
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTokenModal(); });

function scanKeyword(kw, btn) {
  activeKeyword = kw;
  document.querySelectorAll('.kw-pill').forEach((b) => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  liveScanDexScreener([kw]);
}

function toggleAutoRefresh() {
  const btn = document.getElementById('auto-ref-btn');
  if (autoRefTimer) {
    clearInterval(autoRefTimer);
    autoRefTimer = null;
    if (btn) btn.textContent = '⏱ Auto 30s: OFF';
  } else {
    autoRefTimer = setInterval(() => liveScanDexScreener([activeKeyword]), 30000);
    if (btn) btn.textContent = '⏱ Auto 30s: ON';
    liveScanDexScreener([activeKeyword]);
  }
}

async function liveScanDexScreener(queries) {
  const qList = queries && queries.length ? queries : [activeKeyword];
  const btn = document.getElementById('live-scan-btn');
  if (btn) { btn.disabled = true; btn.textContent = `Scanning ${qList.join('+')}…`; }
  try {
    const seen = new Set();
    const out = [];
    for (const q of qList) {
      const r = await fetch(`https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(q)}`);
      if (!r.ok) continue;
      const d = await r.json();
      for (const pair of (d.pairs || [])) {
        const addr = pair.baseToken?.address;
        if (!addr || seen.has(addr)) continue;
        seen.add(addr);
        out.push(scorePairClient(pair));
      }
    }
    out.sort((a, b) => b.volume_24h - a.volume_24h);
    DATA.memecoins = { count: out.length, tokens: out.slice(0, 35) };
    renderMemes();
    renderGifts();
    document.getElementById('seed-banner')?.classList.remove('show');
  } catch (err) {
    alert(`DexScreener scan error: ${err.message}`);
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🔴 Live Scan Now'; }
  }
}

async function inspectCustomToken() {
  const q = (document.getElementById('custom-addr').value || '').trim();
  const box = document.getElementById('custom-result');
  if (!q) return;
  // Short word -> treat as keyword search on the radar!
  if (q.length < 24 && !q.startsWith('0x')) {
    activeKeyword = q.toUpperCase();
    document.querySelectorAll('.kw-pill').forEach((b) => b.classList.remove('active'));
    box.innerHTML = '';
    liveScanDexScreener([q]);
    return;
  }
  box.innerHTML = `<span style="color:var(--muted);font-size:0.82rem;">Checking DexScreener…</span>`;
  try {
    const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(q)}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    const pairs = (d.pairs || []).sort((a, b) => Number(b.liquidity?.usd || 0) - Number(a.liquidity?.usd || 0));
    if (!pairs.length) { box.innerHTML = `<span class="dn" style="font-size:0.82rem;">No active DEX pairs found for that address.</span>`; return; }
    const t = scorePairClient(pairs[0]);
    lastRenderedMemes = [t, ...lastRenderedMemes];
    openTokenModal(0);
    box.innerHTML = '';
  } catch (err) {
    box.innerHTML = `<span class="dn" style="font-size:0.82rem;">Error: ${esc(err.message)}</span>`;
  }
}

function shareRadar(btn) {
  const isEl = curLang === 'el';
  const text = isEl
    ? '🎅 Ο Άγιος Βασίλης δεν θα σώσει το χαρτοφυλάκιό σου! Δες 76 χρόνια δεδομένων S&P 500 vs. live DexScreener Santa Memecoin Rug-Pull Radar + Quant Gifts (0€ Open-Source): https://karidasd.github.io/DarkAIs-Santa-Radar/'
    : "🎅 Santa Won't Save Your Portfolio! 76y S&P 500 Santa Rally math (75% win rate, p=0.0003) vs. live DexScreener Santa Memecoin Rug-Pull Radar + 6-Gate Quant Gifts: https://karidasd.github.io/DarkAIs-Santa-Radar/";
  if (navigator.share) {
    navigator.share({ title: 'DarkAIs-Santa-Radar', text, url: 'https://karidasd.github.io/DarkAIs-Santa-Radar/' }).catch(() => {});
  } else {
    navigator.clipboard?.writeText(text);
    if (btn) { const o = btn.textContent; btn.textContent = '✓ Copied to share!'; setTimeout(() => { btn.textContent = o; }, 1800); }
  }
}

function copyPine(btn) {
  navigator.clipboard?.writeText(document.getElementById('pine-code').textContent);
  if (btn) { const o = btn.textContent; btn.textContent = '✓ Copied!'; setTimeout(() => { btn.textContent = o; }, 1500); }
}

/* ---------- Tab 4: Santa's 6-Gate Hard Quant Gifts & RugCheck.xyz ---------- */
let openedGifts = new Set();
let paperTrades = JSON.parse(localStorage.getItem('sr_paper_trades') || '[]');
const rugCheckCache = {};

async function fetchRugCheck(address) {
  if (!address || rugCheckCache[address]) return rugCheckCache[address] || null;
  try {
    const r = await fetch(`https://api.rugcheck.xyz/v1/tokens/${encodeURIComponent(address)}/report/summary`);
    if (!r.ok) return null;
    const d = await r.json();
    const risks = Array.isArray(d.risks) ? d.risks : [];
    const riskNames = risks.map((x) => (x.name || x.description || '').toLowerCase());
    const mintOk = !riskNames.some((n) => n.includes('mint authority'));
    const freezeOk = !riskNames.some((n) => n.includes('freeze authority'));
    const lpPct = Number(d.lpLockedPct ?? 0);
    const top10 = Array.isArray(d.topHolders)
      ? d.topHolders.slice(0, 10).reduce((a, h) => a + Number(h.pct || 0), 0)
      : null;
    const res = { mintOk, freezeOk, lpLockedPct: lpPct, top10Pct: top10, score: d.score ?? null };
    rugCheckCache[address] = res;
    return res;
  } catch {
    return null;
  }
}

function evaluateHardGates(t) {
  const liq = t.liquidity_usd || 0;
  const fdv = t.fdv_usd || 0;
  const vol = t.volume_24h || 0;
  const buys = t.buys_24h || 0;
  const sells = t.sells_24h || 0;
  const txns = buys + sells;
  const buyRatio = txns > 0 ? buys / txns : 0;
  const age = t.age_days ?? 0;
  const c1 = t.change_1h ?? 0;
  const c6 = t.change_6h ?? 0;
  const c24 = t.change_24h ?? 0;
  const rc = t.address ? rugCheckCache[t.address] : null;

  const fdvLiq = liq > 0 && fdv > 0 ? fdv / liq : 999;
  const volLiq = liq > 0 ? vol / liq : 999;

  const g1 = rc ? (rc.mintOk && rc.freezeOk && (rc.lpLockedPct >= 80 || rc.lpLockedPct === 0)) : (t.rug_score < 40);
  const g2 = rc && rc.top10Pct != null ? (rc.top10Pct < 30) : (t.rug_score < 45);
  const g3 = liq >= 100000 && fdvLiq >= 1.1 && fdvLiq <= 12;
  const g4 = age >= 7;
  const g5 = volLiq >= 0.4 && volLiq <= 8 && buyRatio >= 0.50 && buyRatio <= 0.70 && txns >= 250;
  const g6 = c1 > 0 && c6 > 0 && c24 >= 3 && c24 <= 120;

  const gates = [
    { key: 'G1', label: 'Security (Mint/Freeze/LP)', ok: g1, detail: rc ? `Mint:${rc.mintOk ? '✓' : '✕'} Freeze:${rc.freezeOk ? '✓' : '✕'} LP:${rc.lpLockedPct.toFixed(0)}%` : 'Heuristic only' },
    { key: 'G2', label: 'Holders (Top10 < 30%)', ok: g2, detail: rc && rc.top10Pct != null ? `Top10: ${rc.top10Pct.toFixed(1)}%` : 'Pending RugCheck' },
    { key: 'G3', label: 'Liquidity ≥ $100K & FDV/Liq', ok: g3, detail: `${fmtUsd(liq)} · ${fdvLiq.toFixed(1)}x` },
    { key: 'G4', label: 'Age ≥ 7 Days', ok: g4, detail: `${age}d` },
    { key: 'G5', label: 'Orderflow (50–70% Buys, ≥250 tx)', ok: g5, detail: `${(buyRatio * 100).toFixed(0)}% buys · ${txns} tx` },
    { key: 'G6', label: 'Trend (1h>0, 6h>0, 24h 3–120%)', ok: g6, detail: `1h:${fmtPct(c1, 1)} 6h:${fmtPct(c6, 1)} 24h:${fmtPct(c24, 1)}` },
  ];
  const passedCount = gates.filter((g) => g.ok).length;
  return { gates, passedCount, allPassed: passedCount === 6 };
}

function computeQuantGiftScore(t) {
  const liq = t.liquidity_usd || 0;
  const fdv = t.fdv_usd || 0;
  const buys = t.buys_24h || 0;
  const sells = t.sells_24h || 0;
  const txns = buys + sells;
  const buyRatio = txns > 0 ? buys / txns : 0.5;
  const age = t.age_days ?? 0;
  const rug = t.rug_score ?? 50;

  const fLiq = liq >= 100000 ? 30 : (liq >= 50000 ? 24 : (liq >= 25000 ? 16 : (liq >= 10000 ? 8 : 0)));
  const ratio = liq > 0 && fdv > 0 ? fdv / liq : 99;
  const fFdv = (ratio >= 1.1 && ratio <= 8) ? 20 : (ratio <= 15 ? 12 : (ratio <= 25 ? 6 : 0));
  const healthyFlow = (buyRatio >= 0.50 && buyRatio <= 0.72) ? 12 : (buyRatio > 0.42 ? 6 : 0);
  const activeBook = txns >= 250 ? 8 : (txns >= 80 ? 5 : (txns >= 20 ? 2 : 0));
  const fFlow = healthyFlow + activeBook;
  const fAge = age >= 30 ? 15 : (age >= 7 ? 10 : (age >= 2 ? 5 : 0));
  const fAntiRug = Math.round(((100 - rug) / 100) * 15);

  const total = Math.max(1, Math.min(100, fLiq + fFdv + fFlow + fAge + fAntiRug));
  return { total, fLiq, fFdv, fFlow, fAge, fAntiRug, buyRatio, txns };
}

function selectGiftCandidates() {
  const tokens = (DATA?.memecoins?.tokens || []).map((t) => ({
    ...t,
    q: computeQuantGiftScore(t),
    hg: evaluateHardGates(t),
  }));
  if (!tokens.length) return [];

  // Gift 1: Survival Tier (#1 Quant Score — lowest evaporation risk)
  const pick1 = [...tokens].sort((a, b) => (b.q.total - a.q.total) || (b.hg.passedCount - a.hg.passedCount) || (b.liquidity_usd - a.liquidity_usd))[0];

  // Gift 2: Momentum Balance Tier (best volume + healthy 50-70% Buy/Sell flow)
  const pick2 = [...tokens]
    .filter((t) => t.symbol !== pick1?.symbol)
    .sort((a, b) => ((b.q.fFlow + (b.volume_24h > 50000 ? 15 : 0) + Math.min(20, Math.max(-10, (b.change_24h || 0) / 8))) -
                      (a.q.fFlow + (a.volume_24h > 50000 ? 15 : 0) + Math.min(20, Math.max(-10, (a.change_24h || 0) / 8)))))[0] || pick1;

  // Gift 3: High-Risk Lottery Tier (highest turnover/liquidity in smaller cap)
  const pick3 = [...tokens]
    .filter((t) => t.symbol !== pick1?.symbol && t.symbol !== pick2?.symbol)
    .sort((a, b) => (b.volume_24h / Math.max(1000, b.liquidity_usd)) - (a.volume_24h / Math.max(1000, a.liquidity_usd)))[0] || pick2;

  return [
    {
      id: 'survival',
      icon: '🎁',
      badge_en: 'GIFT 1 • SURVIVAL TIER',
      badge_el: 'GIFT 1 • SURVIVAL TIER',
      title_en: '#1 Quant Score (Lowest Evaporation Risk)',
      title_el: 'Το #1 σε Quant Score (Μικρότερο Ρίσκο Εξαΰλωσης)',
      note_en: 'Ranked #1 by Liquidity Depth, Anti-Rug & Age. Check the 6-Gate checklist above before trusting any micro-cap.',
      note_el: 'Το #1 σε Quant Score, βάθος ρευστότητας & Anti-Rug. Δες πόσες από τις 6 πύλες περνάει.',
      token: pick1,
    },
    {
      id: 'momentum',
      icon: '🎄',
      badge_en: 'GIFT 2 • MOMENTUM BALANCE TIER',
      badge_el: 'GIFT 2 • MOMENTUM BALANCE TIER',
      title_en: 'Best Volume & Healthy Buy/Sell Flow',
      title_el: 'Καλύτερος Συνδυασμός Όγκου & Υγιούς Buy/Sell Ροής',
      note_en: 'Selected for active 24h volume and balanced Buy/Sell orderflow (avoiding dead or wash-traded books).',
      note_el: 'Επιλέχθηκε για ενεργό 24h όγκο και ισορροπημένη Buy/Sell ροή (χωρίς νεκρά βιβλία).',
      token: pick2,
    },
    {
      id: 'asymmetric',
      icon: '💀',
      badge_en: 'GIFT 3 • HIGH-RISK LOTTERY TIER',
      badge_el: 'GIFT 3 • HIGH-RISK LOTTERY TIER',
      title_en: 'Extreme Risk Experiment — Lottery Ticket Size',
      title_el: 'Πείραμα Ακραίου Ρίσκου — Μέγεθος Λαχείου',
      note_en: 'Extreme-risk experiment — lottery ticket size only. High turnover in small cap; expect -80% to -100% swings.',
      note_el: 'Πείραμα ακραίου ρίσκου — μέγεθος λαχείου. Υψηλός τζίρος/ρευστότητα σε μικρό cap — ιδανικό μόνο για Paper-Trading.',
      token: pick3,
    },
  ];
}

function renderRealityMeter(t, isEl) {
  const fdv = t.fdv_usd || 0;
  if (fdv <= 0) {
    return `<div style="font-size:0.74rem;color:var(--muted);margin:8px 0;">📊 2x / 10x / 100x Reality Meter: FDV unavailable</div>`;
  }
  const f2 = fdv * 2;
  const f10 = fdv * 10;
  const f100 = fdv * 100;

  const lbl2 = f2 <= 3_000_000 && t.rug_score < 60
    ? { txt: isEl ? 'Εφικτό (Υψηλό Ρίσκο)' : 'Possible (High Risk)', cls: 'up' }
    : (f2 <= 80_000_000 ? { txt: isEl ? 'Θέλει Δυνατό Hype' : 'Needs Strong Hype', cls: 'gold' } : { txt: isEl ? 'Βαρύ Market Cap' : 'Heavy Cap', cls: 'gold' });

  const lbl10 = f10 <= 15_000_000
    ? { txt: isEl ? 'Σπάνιο (~1–3%)' : 'Rare (~1–3%)', cls: 'gold' }
    : (f10 <= 300_000_000 ? { txt: isEl ? 'Πολύ Σπάνιο (<0.5%)' : 'Very Rare (<0.5%)', cls: 'dn' } : { txt: isEl ? 'Σχεδόν Αδύνατο' : 'Near Impossible', cls: 'dn' });

  const lbl100 = f100 <= 80_000_000
    ? { txt: isEl ? 'Λαχείο (<0.1%)' : 'Lottery (<0.1%)', cls: 'dn' }
    : { txt: isEl ? 'Μαθηματικά Απίθανο' : 'Implausible Cap', cls: 'dn' };

  return `
    <div style="font-size:0.71rem;font-weight:800;color:var(--gold);text-transform:uppercase;letter-spacing:0.6px;margin-top:10px;">
      📊 ${isEl ? '2x / 10x / 100x Reality Meter (Απαιτούμενο FDV)' : '2x / 10x / 100x Reality Meter (Required FDV)'}
    </div>
    <div class="reality-meter">
      <div class="rm-box"><small>2x Target</small><strong>${fmtUsd(f2)}</strong><span class="${lbl2.cls}">${lbl2.txt}</span></div>
      <div class="rm-box"><small>10x Target</small><strong>${fmtUsd(f10)}</strong><span class="${lbl10.cls}">${lbl10.txt}</span></div>
      <div class="rm-box"><small>100x Target</small><strong>${fmtUsd(f100)}</strong><span class="${lbl100.cls}">${lbl100.txt}</span></div>
    </div>
  `;
}

function renderGateChecklist(hg) {
  return `<div style="margin:10px 0;display:grid;gap:4px;">
    ${hg.gates.map((g) => `
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.73rem;padding:4px 8px;border-radius:7px;background:${g.ok ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)'};">
        <span>${g.ok ? '✅' : '❌'} <strong>${esc(g.key)}</strong> ${esc(g.label)}</span>
        <span style="color:var(--muted);">${esc(g.detail)}</span>
      </div>
    `).join('')}
  </div>`;
}

function renderGifts() {
  const grid = document.getElementById('gifts-grid');
  if (!grid || !DATA) return;
  const isEl = curLang === 'el';
  const gifts = selectGiftCandidates();
  const sp = (DATA.assets || []).find((a) => a.id === 'SP500');

  const cardsHtml = gifts.map((g) => {
    const isOpen = openedGifts.has(g.id);
    if (!isOpen) {
      const boxBg = g.id === 'asymmetric' ? 'linear-gradient(145deg,#7f1d1d,#450a0a)' : (g.id === 'momentum' ? 'linear-gradient(145deg,#065f46,#064e3b)' : 'linear-gradient(145deg,#dc2626,#991b1b)');
      const fdv = g.token?.fdv_usd || 0;
      const tagHtml = fdv > 0
        ? `<div class="gift-tag-row">
             <span class="gift-tag-pill">2x: ${fmtUsd(fdv * 2)}</span>
             <span class="gift-tag-pill">10x: ${fmtUsd(fdv * 10)}</span>
             <span class="gift-tag-pill">100x: ${fmtUsd(fdv * 100)}</span>
           </div>`
        : '';
      return `
        <div class="gift-card">
          <div class="gift-sealed" onclick="unwrapGift('${g.id}', this)">
            <div class="chimney-stage">
              <div class="santa-dropper">🎅</div>
              <div class="chimney-gift">🎁</div>
              <div class="chimney-brick"></div>
            </div>
            <div class="gift-wrap-box" style="background:${boxBg};width:70px;height:70px;"><span class="gift-bow" style="font-size:1.9rem;">${g.icon}</span></div>
            ${tagHtml}
            <div class="sec-kicker" style="color:var(--gold);margin-top:8px;">${esc(isEl ? g.badge_el : g.badge_en)}</div>
            <h3 style="margin:4px 0 6px;">${esc(isEl ? g.title_el : g.title_en)}</h3>
            <p style="font-size:0.8rem;color:var(--muted);margin:0 0 12px;">${isEl ? 'Ο Άγιος Βασίλης το ρίχνει από την καμινάδα — πάτα για άνοιγμα!' : 'Santa drops it down the chimney — click to unwrap!'}</p>
            <span class="btn btn-primary btn-sm" style="background:linear-gradient(135deg,#fbbf24,#f59e0b);color:#1e293b;">🎀 ${isEl ? 'Άνοιξε το Δώρο' : 'Take Your Gift'}</span>
          </div>
        </div>
      `;
    }

    // Special strict 6-gate empty state ("NO VALID GIFT TODAY - 100% CASH")
    if (g.id === 'strict6' && !g.token) {
      const ru = g.runnerUp;
      return `
        <div class="gift-card gift-reveal" style="border-color:rgba(239,68,68,0.5);">
          <div class="sec-kicker" style="color:#fca5a5;">${esc(isEl ? g.badge_el : g.badge_en)}</div>
          <h3 style="margin:4px 0 6px;color:#fca5a5;">🛡️ ${isEl ? '0 ΕΓΚΥΡΑ TOKENS ΣΗΜΕΡΑ (100% CASH)' : '0 VALID TOKENS TODAY (STAY IN CASH)'}</h3>
          <p style="font-size:0.8rem;color:var(--muted);margin:0 0 8px;">${esc(isEl ? g.note_el : g.note_en)}</p>
          ${ru ? `<div style="font-size:0.78rem;margin-bottom:4px;"><strong>Runner-Up:</strong> ${esc(ru.symbol)} (${ru.hg.passedCount}/6 Gates)</div>${renderGateChecklist(ru.hg)}` : ''}
        </div>
      `;
    }

    const t = g.token;
    if (!t) return `<div class="gift-card"><p>No tokens scanned yet.</p></div>`;
    const q = t.q;
    const slipPct = t.liquidity_usd > 0 ? Math.min(85, (100 / Math.max(100, t.liquidity_usd)) * 200).toFixed(2) : '99.0';
    return `
      <div class="gift-card gift-reveal">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
          <div>
            <div class="sec-kicker" style="color:var(--gold);">${esc(isEl ? g.badge_el : g.badge_en)}</div>
            <h3 style="margin:4px 0 2px;">${g.icon} ${esc(t.symbol)} <span style="font-size:0.8rem;color:var(--muted);font-weight:500;">(${esc(t.name)})</span></h3>
            <div style="font-size:0.75rem;color:var(--muted);">${esc(t.chain.toUpperCase())} · ${esc(t.dex)} · Liq: <strong>${fmtUsd(t.liquidity_usd)}</strong> · 24h: <strong class="${(t.change_24h || 0) >= 0 ? 'up' : 'dn'}">${fmtPct(t.change_24h, 1)}</strong></div>
          </div>
          <span class="risk-pill ${q.total >= 65 ? 'bg-up' : (q.total >= 40 ? 'bg-gold' : 'bg-dn')}">Quant: ${q.total}/100 · ${t.hg.passedCount}/6 Gates</span>
        </div>

        ${renderRealityMeter(t, isEl)}
        ${renderGateChecklist(t.hg)}

        <p style="font-size:0.77rem;color:var(--muted);margin:8px 0;">${esc(isEl ? g.note_el : g.note_en)} (Est. $100 slippage: ~${slipPct}%)</p>

        <div class="btn-row">
          <button class="btn btn-primary btn-sm" onclick="addPaperTrade('${esc(t.symbol)}','${esc(t.address)}','${esc(g.id)}',${t.price_usd || 0},'${esc(t.url || '')}')">🧪 Paper-Trade $100</button>
          ${t.url ? `<a class="btn btn-ghost btn-sm" href="${esc(t.url)}" target="_blank" rel="noopener">DexScreener ↗</a>` : ''}
        </div>
      </div>
    `;
  }).join('');

  // Gift #4: Real Institutional Santa Rally Benchmark
  const spOpen = openedGifts.has('sp500');
  const spCard = !spOpen ? `
    <div class="gift-card" style="border-color:rgba(16,185,129,0.45);">
      <div class="gift-sealed" onclick="unwrapGift('sp500', this)">
        <div class="gift-wrap-box" style="background:linear-gradient(145deg,#047857,#064e3b);"><span class="gift-bow">🏛️</span></div>
        <div class="sec-kicker" style="color:var(--emerald);margin-top:14px;">${isEl ? 'ΤΟ ΠΡΑΓΜΑΤΙΚΟ ΔΩΡΟ • 76 ΕΤΗ' : 'THE REAL BENCHMARK • 76 YEARS'}</div>
        <h3 style="margin:6px 0 8px;">${isEl ? 'Θεσμικό Santa Claus Rally (S&amp;P 500)' : 'Institutional Santa Claus Rally (S&amp;P 500)'}</h3>
        <p style="font-size:0.82rem;color:var(--muted);margin:0 0 14px;">${isEl ? 'Σύγκρινε τα memecoins με την πραγματική στατιστική της Wall Street' : 'Compare meme hype against 76 years of real statistical edge'}</p>
        <span class="btn btn-primary btn-sm">🎀 ${isEl ? 'Άνοιξε το Δώρο' : 'Take Your Gift'}</span>
      </div>
    </div>
  ` : `
    <div class="gift-card gift-reveal" style="border-color:rgba(16,185,129,0.5);">
      <div class="sec-kicker" style="color:var(--emerald);">${isEl ? 'ΤΟ ΠΡΑΓΜΑΤΙΚΟ ΔΩΡΟ • S&amp;P 500' : 'THE REAL BENCHMARK • S&amp;P 500'}</div>
      <h3 style="margin:4px 0 8px;">🏛️ S&amp;P 500 (${sp?.sample_years || 76} ${isEl ? 'έτη' : 'years'})</h3>
      <div class="grid-2" style="gap:10px;">
        <div class="card" style="padding:10px;"><div class="kpi-label">Win Rate</div><strong class="up" style="font-size:1.25rem;">${sp?.win_rate_pct ?? 75}%</strong></div>
        <div class="card" style="padding:10px;"><div class="kpi-label">Welch p-value</div><strong class="up" style="font-size:1.25rem;">${sp?.p_value != null ? sp.p_value.toFixed(4) : '0.0003'}</strong></div>
      </div>
      <p style="font-size:0.82rem;color:var(--muted);margin:10px 0 12px;">${isEl ? 'Μέση 7ήμερη απόδοση' : 'Avg 7D return'}: <strong class="up">${fmtPct(sp?.avg_ret_pct ?? 1.25)}</strong>. ${isEl ? 'Χωρίς rug pulls, χωρίς $0 ρευστότητα — πραγματικό στατιστικό πλεονέκτημα.' : 'Zero rug pulls, deep liquidity — a real, peer-reviewed statistical edge.'}</p>
      <button class="btn btn-ghost btn-sm" onclick="switchView('rally')">📊 ${isEl ? 'Δες το Διάγραμμα 76 Ετών' : 'View 76-Year Chart'}</button>
    </div>
  `;

  grid.innerHTML = cardsHtml + spCard;
}

function spawnConfetti(cardEl) {
  if (!cardEl) return;
  const burst = document.createElement('div');
  burst.className = 'confetti-burst';
  const icons = ['✨', '🎄', '⭐', '❄️', '🎁', '🔔'];
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('span');
    p.className = 'confetti-p';
    p.textContent = icons[i % icons.length];
    const ang = (i / 12) * Math.PI * 2;
    const dist = 65 + (i % 3) * 32;
    p.style.setProperty('--tx', `${Math.round(Math.cos(ang) * dist)}px`);
    p.style.setProperty('--ty', `${Math.round(Math.sin(ang) * dist)}px`);
    p.style.setProperty('--rot', `${(i % 2 ? 1 : -1) * 140}deg`);
    burst.appendChild(p);
  }
  cardEl.parentElement?.appendChild(burst);
}

async function unwrapGift(id, el) {
  if (el) spawnConfetti(el);
  if (audioCtx && audioCtx.state === 'running') {
    playChime(523.25, 0.14);
    setTimeout(() => playChime(659.25, 0.14), 90);
    setTimeout(() => playChime(783.99, 0.25), 180);
  }
  setTimeout(async () => {
    openedGifts.add(id);
    renderGifts();
    const tokens = (DATA?.memecoins?.tokens || []).filter((t) => (t.chain || '').toLowerCase() === 'solana' && t.address).slice(0, 6);
    await Promise.all(tokens.map((t) => fetchRugCheck(t.address)));
    renderGifts();
  }, el ? 320 : 0);
}

function unwrapAllGifts() {
  ['survival', 'momentum', 'asymmetric', 'sp500'].forEach((id) => openedGifts.add(id));
  unwrapGift('survival');
}

function resetGifts() {
  openedGifts.clear();
  renderGifts();
}

async function refreshGiftsLive() {
  await liveScanDexScreener(['SANTA', 'XMAS', 'RIZZMAS']);
  const sol = (DATA?.memecoins?.tokens || []).filter((t) => (t.chain || '').toLowerCase() === 'solana' && t.address).slice(0, 8);
  await Promise.all(sol.map((t) => fetchRugCheck(t.address)));
  renderGifts();
}

async function scanEstablishedMemes() {
  await liveScanDexScreener(['BONK', 'WIF', 'POPCAT', 'PENGU']);
  const sol = (DATA?.memecoins?.tokens || []).filter((t) => (t.chain || '').toLowerCase() === 'solana' && t.address).slice(0, 8);
  await Promise.all(sol.map((t) => fetchRugCheck(t.address)));
  unwrapAllGifts();
}

function addPaperTrade(symbol, address, tier, price, url) {
  if (!price || price <= 0) {
    alert('No valid USD price available for this token to paper-trade.');
    return;
  }
  paperTrades.unshift({
    symbol, address, tier, entry_price: price, current_price: price, url,
    added_at: new Date().toISOString().slice(0, 16).replace('T', ' '),
  });
  localStorage.setItem('sr_paper_trades', JSON.stringify(paperTrades.slice(0, 25)));
  renderPaperTrades();
}

function renderPaperTrades() {
  const body = document.getElementById('paper-body');
  if (!body) return;
  if (!paperTrades.length) {
    body.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:18px;">Open any Gift above and click "Paper-Trade $100" to track virtual performance with €0 real money.</td></tr>`;
    return;
  }
  body.innerHTML = paperTrades.map((pt, i) => {
    const pct = pt.entry_price > 0 ? ((pt.current_price / pt.entry_price) - 1) * 100 : 0;
    const val = 100 * (1 + pct / 100);
    return `
      <tr>
        <td><strong>${esc(pt.symbol)}</strong><div style="font-size:0.68rem;color:var(--muted);">${esc(pt.added_at)}</div></td>
        <td><span class="flag-chip" style="background:var(--gold-bg);color:var(--gold);">${esc(pt.tier.toUpperCase())}</span></td>
        <td class="num">$${Number(pt.entry_price).toPrecision(4)}</td>
        <td class="num">$${Number(pt.current_price).toPrecision(4)}</td>
        <td class="num"><strong>$${val.toFixed(2)}</strong></td>
        <td class="num ${pct >= 0 ? 'up' : 'dn'}"><strong>${fmtPct(pct, 1)}</strong></td>
        <td><button class="icon-btn" style="width:28px;height:28px;" onclick="paperTrades.splice(${i},1);localStorage.setItem('sr_paper_trades',JSON.stringify(paperTrades));renderPaperTrades();">✕</button></td>
      </tr>
    `;
  }).join('');
}

async function updatePaperPrices() {
  const btn = document.getElementById('pt-refresh-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Updating…'; }
  try {
    for (const pt of paperTrades) {
      if (!pt.address) continue;
      const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(pt.address)}`);
      if (!r.ok) continue;
      const d = await r.json();
      const best = (d.pairs || []).sort((a, b) => Number(b.liquidity?.usd || 0) - Number(a.liquidity?.usd || 0))[0];
      if (best && Number(best.priceUsd) > 0) pt.current_price = Number(best.priceUsd);
    }
    localStorage.setItem('sr_paper_trades', JSON.stringify(paperTrades));
    renderPaperTrades();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '📡 Update Live Prices'; }
  }
}

function clearPaperTrades() {
  paperTrades = [];
  localStorage.removeItem('sr_paper_trades');
  renderPaperTrades();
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

function ensureXmasMusic() {
  const btn = document.getElementById('music-btn');
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  if (!musicPlaying) {
    musicPlaying = true;
    stepMusic();
  }
  if (btn) btn.textContent = '🎄 🔊';
}

// Auto-start Christmas music by default (and unlock immediately on first interaction per browser autoplay rules)
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => {
  document.addEventListener(ev, () => ensureXmasMusic(), { passive: true });
});

init();
ensureXmasMusic();
