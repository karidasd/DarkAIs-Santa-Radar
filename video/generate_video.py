"""
DarkAIs-Santa-Radar — Automated High-Retention Quant Video Generator
Generates both:
  - 16:9 YouTube Widescreen (1920x1080) -> docs/santa-youtube.mp4
  - 9:16 Vertical Short/Reel (1080x1920) -> docs/santa-short.mp4

Combines kinetic typography, animated 76-year S&P 500 quant charts,
6-Gate anti-rug radar pulse, live Playwright Santa Gifts unwrap action
(zero boring page scrolling), Edge-TTS voiceover, and synthesized ambient audio.
"""

from __future__ import annotations

import argparse
import asyncio
import http.server
import json
import math
import os
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import wave
from pathlib import Path
from typing import Callable

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
SNAPSHOT_PATH = DOCS / "data" / "santa_snapshot.json"

FPS = 30

# Palette — Dark-Luxury Institutional Quant + Holiday Accents
BG_DARK = (7, 11, 20)
BG_CARD = (14, 21, 37)
BORDER_DIM = (38, 52, 82)
CYAN = (34, 211, 238)
EMERALD = (16, 185, 129)
GOLD = (251, 191, 36)
RED = (244, 63, 94)
INDIGO = (129, 140, 248)
TEXT_WHITE = (244, 247, 255)
TEXT_MUTED = (148, 163, 184)

SCENES = [
    {
        "id": "hook",
        "text": "Is the Santa Claus Rally real, or just a holiday trap? We tested 76 years of S&P 500 data, and scanned live Solana meme coins.",
    },
    {
        "id": "quant",
        "text": "Across 76 years, the S&P 500 wins 75 percent of the time during the Santa window, averaging five times normal returns with a p-value of 0.0003.",
    },
    {
        "id": "rugs",
        "text": "Meanwhile, on-chain, 99 percent of holiday meme coins are rug pulls. So we built a 6-gate anti-rug radar on DexScreener and RugCheck.",
    },
    {
        "id": "gifts",
        "text": "Every surviving token is ranked into three Santa Gifts, with a brutal 2x, 10x, and 100x reality meter and a 100 dollar paper-trading lab.",
    },
    {
        "id": "cta",
        "text": "100 percent open-source. Zero paid courses. Try the live radar and grab the Python and Pine Script code. Link in the description.",
    },
]


def find_font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = (
        [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
            "C:/Windows/Fonts/segoeuib.ttf",
            "C:/Windows/Fonts/arialbd.ttf",
        ]
        if bold
        else [
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
            "C:/Windows/Fonts/segoeui.ttf",
            "C:/Windows/Fonts/arial.ttf",
        ]
    )
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


def load_sp500_stats() -> dict:
    default = {
        "sample_years": 76,
        "win_rate_pct": 75.0,
        "avg_ret_pct": 1.25,
        "baseline_7d_pct": 0.25,
        "p_value": 0.0003,
        "live_ret": 3.26,
    }
    try:
        data = json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8"))
        for asset in data.get("assets", []):
            if asset.get("id") == "SP500":
                return {
                    "sample_years": asset.get("sample_years", 76),
                    "win_rate_pct": asset.get("win_rate_pct", 75.0),
                    "avg_ret_pct": asset.get("avg_ret_pct", 1.25),
                    "baseline_7d_pct": asset.get("baseline_7d_pct", 0.25),
                    "p_value": asset.get("p_value", 0.0003),
                    "live_ret": asset.get("live", {}).get("ret_so_far", 3.26),
                }
    except Exception:
        pass
    return default


def ease_out_cubic(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1.0 - (1.0 - t) ** 3


def draw_centered_text(
    draw: ImageDraw.ImageDraw,
    text: str,
    cx: int,
    cy: int,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int],
) -> None:
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    draw.text((cx - tw / 2, cy - th / 2), text, font=font, fill=fill)


def make_snow_particles(count: int, seed: int = 42) -> list[tuple[float, float, float, float]]:
    rng = np.random.default_rng(seed)
    return [
        (
            float(rng.uniform(0, 1)),
            float(rng.uniform(0, 1)),
            float(rng.uniform(0.08, 0.28)),
            float(rng.uniform(1.5, 4.0)),
        )
        for _ in range(count)
    ]


SNOW = make_snow_particles(65)


def draw_background(img: Image.Image, t_global: float, accent: tuple[int, int, int]) -> None:
    w, h = img.size
    draw = ImageDraw.Draw(img, "RGBA")
    # Subtle grid
    step = 80 if w > h else 64
    for x in range(0, w, step):
        draw.line([(x, 0), (x, h)], fill=(25, 36, 58, 70), width=1)
    for y in range(0, h, step):
        draw.line([(0, y), (w, y)], fill=(25, 36, 58, 70), width=1)
    # Soft corner glow
    draw.ellipse(
        [w // 2 - w // 3, -h // 4, w // 2 + w // 3, h // 2],
        fill=(accent[0], accent[1], accent[2], 22),
    )
    # Animated snowfall
    for sx, sy, speed, rad in SNOW:
        px = (sx * w + math.sin(t_global * 1.4 + sy * 8.0) * 18) % w
        py = ((sy + t_global * speed) % 1.0) * h
        draw.ellipse([px - rad, py - rad, px + rad, py + rad], fill=(226, 232, 240, 110))
    # Top brand pill
    f_brand = find_font(22 if w > h else 24, bold=True)
    draw.text((40, 28), "DARKAIS LABS  •  OPEN-SOURCE QUANT", font=f_brand, fill=TEXT_MUTED)


def render_hook_frame(w: int, h: int, p: float, tg: float, _stats: dict) -> Image.Image:
    img = Image.new("RGB", (w, h), BG_DARK)
    draw_background(img, tg, CYAN)
    draw = ImageDraw.Draw(img, "RGBA")
    cx, cy = w // 2, h // 2
    vertical = h > w

    # Animated radar sweep rings
    max_r = int(min(w, h) * 0.34)
    for idx, mult in enumerate((0.45, 0.72, 1.0)):
        r = int(max_r * mult)
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(34, 211, 238, 65 - idx * 15), width=2)
    angle = tg * 2.4
    lx = cx + math.cos(angle) * max_r
    ly = cy + math.sin(angle) * max_r
    draw.line([(cx, cy), (lx, ly)], fill=(16, 185, 129, 170), width=4)

    # Kinetic headlines
    f_big = find_font(86 if not vertical else 72, bold=True)
    f_sub = find_font(44 if not vertical else 40, bold=True)
    f_tag = find_font(30 if not vertical else 28, bold=True)

    e1 = ease_out_cubic(p / 0.25)
    e2 = ease_out_cubic((p - 0.22) / 0.28)
    e3 = ease_out_cubic((p - 0.55) / 0.28)

    y_off1 = int((1 - e1) * 40)
    draw_centered_text(draw, "76 YEARS OF DATA.", cx, cy - (130 if not vertical else 180) + y_off1, f_big, TEXT_WHITE)

    if e2 > 0.02:
        y_off2 = int((1 - e2) * 35)
        draw_centered_text(draw, "IS THE SANTA RALLY REAL?", cx, cy - 10 + y_off2, f_big, EMERALD)

    if e3 > 0.02:
        y_off3 = int((1 - e3) * 30)
        draw_centered_text(draw, "OR JUST CRYPTO SCAMS?", cx, cy + (115 if not vertical else 155) + y_off3, f_sub, RED)

    draw_centered_text(draw, "S&P 500 BACKTEST  vs  LIVE SOLANA RADAR", cx, h - 90, f_tag, GOLD)
    return img


def render_quant_frame(w: int, h: int, p: float, tg: float, stats: dict) -> Image.Image:
    img = Image.new("RGB", (w, h), BG_DARK)
    draw_background(img, tg, EMERALD)
    draw = ImageDraw.Draw(img, "RGBA")
    cx = w // 2
    vertical = h > w

    f_title = find_font(56 if not vertical else 50, bold=True)
    f_kpi = find_font(64 if not vertical else 54, bold=True)
    f_lbl = find_font(28 if not vertical else 26, bold=True)
    f_val = find_font(38 if not vertical else 34, bold=True)

    draw_centered_text(draw, "76-YEAR S&P 500 PROOF", cx, 130 if not vertical else 190, f_title, TEXT_WHITE)
    draw_centered_text(draw, "Dec 22 – Jan 5 Window (1950–2026)", cx, 192 if not vertical else 255, f_lbl, CYAN)

    # Animated comparison bars
    anim = ease_out_cubic(p / 0.55)
    card_w = int(w * (0.76 if not vertical else 0.88))
    card_h = int(h * (0.42 if not vertical else 0.34))
    x0 = cx - card_w // 2
    y0 = int(h * (0.31 if not vertical else 0.28))
    draw.rounded_rectangle([x0, y0, x0 + card_w, y0 + card_h], radius=24, fill=BG_CARD, outline=BORDER_DIM, width=2)

    base_y = y0 + card_h - 65
    max_bar_h = card_h - 150
    h_norm = int(max_bar_h * 0.20 * anim)
    h_santa = int(max_bar_h * 0.96 * anim)

    bar_w = 130 if not vertical else 110
    bx1 = cx - int(card_w * 0.22) - bar_w // 2
    bx2 = cx + int(card_w * 0.22) - bar_w // 2

    draw.rounded_rectangle([bx1, base_y - h_norm, bx1 + bar_w, base_y], radius=12, fill=(100, 116, 139, 230))
    draw.rounded_rectangle([bx2, base_y - h_santa, bx2 + bar_w, base_y], radius=12, fill=(16, 185, 129, 240))

    draw_centered_text(draw, f"+{stats['baseline_7d_pct']:.2f}%", bx1 + bar_w // 2, base_y - h_norm - 32, f_val, TEXT_MUTED)
    draw_centered_text(draw, "Normal 7-Day", bx1 + bar_w // 2, base_y + 32, f_lbl, TEXT_MUTED)

    draw_centered_text(draw, f"+{stats['avg_ret_pct']:.2f}% (5x)", bx2 + bar_w // 2, base_y - h_santa - 32, f_val, EMERALD)
    draw_centered_text(draw, "Santa Window", bx2 + bar_w // 2, base_y + 32, f_lbl, TEXT_WHITE)

    # Bottom 3 KPI pills
    kpis = [
        ("WIN RATE", f"{stats['win_rate_pct']:.1f}%", EMERALD),
        ("P-VALUE", f"{stats['p_value']:.4f}", CYAN),
        ("2026 LIVE", f"+{stats['live_ret']:.2f}%", GOLD),
    ]
    kpi_y = y0 + card_h + (95 if not vertical else 130)
    spread = int(w * (0.27 if not vertical else 0.30))
    for i, (label, val, col) in enumerate(kpis):
        kx = cx + (i - 1) * spread
        draw_centered_text(draw, val, kx, kpi_y, f_kpi, col)
        draw_centered_text(draw, label, kx, kpi_y + 58, f_lbl, TEXT_MUTED)

    return img


def render_rugs_frame(w: int, h: int, p: float, tg: float, _stats: dict) -> Image.Image:
    img = Image.new("RGB", (w, h), BG_DARK)
    draw_background(img, tg, RED)
    draw = ImageDraw.Draw(img, "RGBA")
    cx = w // 2
    vertical = h > w

    f_title = find_font(56 if not vertical else 48, bold=True)
    f_sub = find_font(34 if not vertical else 30, bold=True)
    f_gate = find_font(34 if not vertical else 30, bold=True)

    draw_centered_text(draw, "ON-CHAIN REALITY CHECK", cx, 130 if not vertical else 190, f_title, RED)
    draw_centered_text(draw, "99% of Holiday Meme Coins = Rug Pulls", cx, 195 if not vertical else 260, f_sub, TEXT_WHITE)

    gates = [
        ("GATE 1", "Liquidity > $15,000  &  Volume > $10,000", EMERALD),
        ("GATE 2", "Zero Mint / Freeze Authority  (RugCheck.xyz)", CYAN),
        ("GATE 3", "Order-Flow Imbalance & Wash-Trade Filter", GOLD),
        ("GATE 4", "Max 20% Top-Holder Concentration Cap", INDIGO),
    ]

    card_w = int(w * (0.72 if not vertical else 0.88))
    row_h = 98 if not vertical else 120
    start_y = int(h * (0.31 if not vertical else 0.28))

    for i, (tag, desc, col) in enumerate(gates):
        appear = ease_out_cubic((p - i * 0.16) / 0.22)
        if appear <= 0.02:
            continue
        ry = start_y + i * (row_h + 24)
        rx = cx - card_w // 2 + int((1 - appear) * 80)
        draw.rounded_rectangle([rx, ry, rx + card_w, ry + row_h], radius=18, fill=BG_CARD, outline=col, width=2)
        draw.text((rx + 28, ry + row_h // 2 - 18), tag, font=f_gate, fill=col)
        draw.text((rx + 185, ry + row_h // 2 - 18), desc, font=f_gate, fill=TEXT_WHITE)

    draw_centered_text(draw, "LIVE DEXSCREENER + RUGCHECK PIPELINE", cx, h - 90, f_sub, CYAN)
    return img


def render_gifts_fallback_frame(w: int, h: int, p: float, tg: float, _stats: dict) -> Image.Image:
    img = Image.new("RGB", (w, h), BG_DARK)
    draw_background(img, tg, GOLD)
    draw = ImageDraw.Draw(img, "RGBA")
    cx = w // 2
    vertical = h > w

    f_title = find_font(54 if not vertical else 46, bold=True)
    f_card = find_font(34 if not vertical else 30, bold=True)
    f_sm = find_font(24 if not vertical else 22, bold=False)

    draw_centered_text(draw, "SANTA QUANT GIFTS EDITION", cx, 130 if not vertical else 190, f_title, GOLD)
    draw_centered_text(draw, "2x / 10x / 100x Reality Meter  +  $100 Paper-Trading", cx, 195 if not vertical else 255, f_sm, TEXT_MUTED)

    tiers = [
        ("GIFT 1 — SURVIVAL", "Top Quant Score", "Lowest Rug Risk", EMERALD),
        ("GIFT 2 — MOMENTUM", "Volume & Flow Balance", "Strict Risk Filters", CYAN),
        ("GIFT 3 — LOTTERY", "Extreme-Risk Microcap", "100x = Rare Outlier", RED),
    ]
    cw = int(w * (0.26 if not vertical else 0.84))
    ch = int(h * (0.42 if not vertical else 0.17))

    for i, (name, l1, l2, col) in enumerate(tiers):
        appear = ease_out_cubic((p - i * 0.15) / 0.25)
        if appear <= 0.02:
            continue
        if not vertical:
            x = cx + (i - 1) * (cw + 36) - cw // 2
            y = int(h * 0.34) + int((1 - appear) * 40)
        else:
            x = cx - cw // 2
            y = int(h * 0.27) + i * (ch + 28) + int((1 - appear) * 30)
        draw.rounded_rectangle([x, y, x + cw, y + ch], radius=22, fill=BG_CARD, outline=col, width=3)
        draw_centered_text(draw, name, x + cw // 2, y + ch // 2 - 42, f_card, col)
        draw_centered_text(draw, l1, x + cw // 2, y + ch // 2 + 8, f_sm, TEXT_WHITE)
        draw_centered_text(draw, l2, x + cw // 2, y + ch // 2 + 46, f_sm, TEXT_MUTED)

    return img


def render_cta_frame(w: int, h: int, p: float, tg: float, _stats: dict) -> Image.Image:
    img = Image.new("RGB", (w, h), BG_DARK)
    draw_background(img, tg, CYAN)
    draw = ImageDraw.Draw(img, "RGBA")
    cx, cy = w // 2, h // 2
    vertical = h > w

    f_big = find_font(74 if not vertical else 62, bold=True)
    f_sub = find_font(38 if not vertical else 34, bold=True)
    f_disc = find_font(22 if not vertical else 20, bold=False)

    e = ease_out_cubic(p / 0.35)
    draw_centered_text(draw, "DARKAIS-SANTA-RADAR", cx, cy - 120 + int((1 - e) * 30), f_big, TEXT_WHITE)
    draw_centered_text(draw, "100% OPEN-SOURCE  •  €0 / MONTH", cx, cy - 20, f_sub, EMERALD)
    draw_centered_text(draw, "PYTHON  +  PINE SCRIPT V5  +  LIVE WEB APP", cx, cy + 55, f_sub, CYAN)
    draw_centered_text(draw, "LINK IN DESCRIPTION / BIO", cx, cy + 145, f_sub, GOLD)
    draw_centered_text(
        draw,
        "Educational & research experiment only. Not financial or investment advice.",
        cx,
        h - 70,
        f_disc,
        TEXT_MUTED,
    )
    return img


def get_audio_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


async def generate_tts(text: str, out_mp3: Path, voice: str = "en-US-AndrewNeural") -> None:
    try:
        import edge_tts

        communicate = edge_tts.Communicate(text, voice=voice, rate="+8%")
        await communicate.save(str(out_mp3))
    except Exception as exc:
        print(f"[warn] edge-tts failed ({exc}), falling back to gTTS.", file=sys.stderr)
        from gtts import gTTS

        gTTS(text=text, lang="en").save(str(out_mp3))


def synthesize_ambient_wav(duration_sec: float, out_wav: Path, sample_rate: int = 44100) -> None:
    """Create a subtle, copyright-free dark-synth chord pad using numpy."""
    n = int(duration_sec * sample_rate)
    t = np.linspace(0.0, duration_sec, n, endpoint=False)
    # Minor ambient chord frequencies (D2, A2, F3, C4)
    freqs = [73.42, 110.0, 174.61, 261.63]
    signal = np.zeros_like(t)
    for idx, f in enumerate(freqs):
        lfo = 0.7 + 0.3 * np.sin(2.0 * np.pi * (0.18 + idx * 0.07) * t)
        signal += (0.25 / len(freqs)) * lfo * np.sin(2.0 * np.pi * f * t)
    # Gentle pulse envelope
    pulse = 0.8 + 0.2 * np.sin(2.0 * np.pi * 1.0 * t)
    signal *= pulse
    # Fade in/out
    fade = min(int(1.0 * sample_rate), n // 4)
    signal[:fade] *= np.linspace(0.0, 1.0, fade)
    signal[-fade:] *= np.linspace(1.0, 0.0, fade)
    pcm = np.int16(np.clip(signal, -1.0, 1.0) * 32767 * 0.25)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm.tobytes())


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DOCS), **kwargs)

    def log_message(self, format, *args):
        pass


def record_santa_gifts_clip(out_mp4: Path, w: int, h: int, duration_sec: float) -> bool:
    """Capture interactive Santa Gifts unwrap animation (no boring page scrolling)."""
    try:
        from playwright.sync_api import sync_playwright
    except Exception:
        return False

    server = socketserver.TCPServer(("127.0.0.1", 0), QuietHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    video_dir = out_mp4.parent / f"pw_{w}x{h}"
    video_dir.mkdir(parents=True, exist_ok=True)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(
                viewport={"width": w, "height": h},
                record_video_dir=str(video_dir),
                record_video_size={"width": w, "height": h},
                device_scale_factor=1,
            )
            page = context.new_page()
            page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="networkidle", timeout=20000)
            page.evaluate("() => { if (typeof switchView === 'function') switchView('gifts'); if (typeof resetGifts === 'function') resetGifts(); }")
            page.wait_for_timeout(1200)
            page.evaluate("() => { if (typeof unwrapAllGifts === 'function') unwrapAllGifts(); }")
            wait_ms = max(2500, int(duration_sec * 1000) - 1000)
            page.wait_for_timeout(wait_ms)
            raw_video = page.video.path()
            context.close()
            browser.close()

        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(raw_video),
                "-t",
                f"{duration_sec:.2f}",
                "-vf",
                f"fps={FPS},scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=#070b14",
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                str(out_mp4),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return True
    except Exception as exc:
        print(f"[warn] Playwright capture skipped ({exc}), using animated fallback.", file=sys.stderr)
        return False
    finally:
        server.shutdown()
        server.server_close()


def render_scene_frames_to_mp4(
    renderer: Callable[[int, int, float, float, dict], Image.Image],
    w: int,
    h: int,
    duration_sec: float,
    t_offset: float,
    stats: dict,
    out_mp4: Path,
) -> None:
    total_frames = max(1, int(round(duration_sec * FPS)))
    cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{w}x{h}",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-preset",
        "medium",
        str(out_mp4),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    assert proc.stdin is not None
    for idx in range(total_frames):
        p = idx / max(1, total_frames - 1)
        tg = t_offset + idx / FPS
        frame = renderer(w, h, p, tg, stats)
        proc.stdin.write(frame.tobytes())
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"FFmpeg failed rendering {out_mp4}")


def build_variant(w: int, h: int, out_path: Path, voice_paths: list[Path], durations: list[float], stats: dict) -> None:
    with tempfile.TemporaryDirectory() as tmp_str:
        tmp = Path(tmp_str)
        scene_renderers = {
            "hook": render_hook_frame,
            "quant": render_quant_frame,
            "rugs": render_rugs_frame,
            "cta": render_cta_frame,
        }

        clip_paths: list[Path] = []
        t_offset = 0.0
        for scene, dur in zip(SCENES, durations):
            sid = scene["id"]
            clip = tmp / f"clip_{sid}.mp4"
            if sid == "gifts":
                ok = record_santa_gifts_clip(clip, w, h, dur)
                if not ok:
                    render_scene_frames_to_mp4(render_gifts_fallback_frame, w, h, dur, t_offset, stats, clip)
            else:
                render_scene_frames_to_mp4(scene_renderers[sid], w, h, dur, t_offset, stats, clip)
            clip_paths.append(clip)
            t_offset += dur

        concat_txt = tmp / "concat_video.txt"
        concat_txt.write_text("\n".join(f"file '{p.as_posix()}'" for p in clip_paths), encoding="utf-8")
        video_only = tmp / "video_only.mp4"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_txt),
                "-c:v",
                "libx264",
                "-pix_fmt",
                "yuv420p",
                "-r",
                str(FPS),
                str(video_only),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        # Concat voiceovers safely via filter_complex (handles mixed MP3 headers)
        aud_inputs = []
        for vp in voice_paths:
            aud_inputs.extend(["-i", str(vp)])
        voice_full = tmp / "voice_full.wav"
        n_aud = len(voice_paths)
        concat_filter = "".join(f"[{i}:a]" for i in range(n_aud)) + f"concat=n={n_aud}:v=0:a=1[aout]"
        subprocess.run(
            ["ffmpeg", "-y", *aud_inputs, "-filter_complex", concat_filter, "-map", "[aout]", str(voice_full)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        total_dur = sum(durations)
        ambient_wav = tmp / "ambient.wav"
        synthesize_ambient_wav(total_dur, ambient_wav)

        out_path.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(video_only),
                "-i",
                str(voice_full),
                "-i",
                str(ambient_wav),
                "-filter_complex",
                "[1:a]volume=1.0[v];[2:a]volume=0.22[bg];[v][bg]amix=inputs=2:duration=first:dropout_transition=2[aout]",
                "-map",
                "0:v",
                "-map",
                "[aout]",
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-shortest",
                str(out_path),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        print(f"Built {out_path} ({w}x{h}, {total_dur:.1f}s)")


async def main_async(fmt: str) -> None:
    stats = load_sp500_stats()
    with tempfile.TemporaryDirectory() as tmp_str:
        tmp = Path(tmp_str)
        voice_paths: list[Path] = []
        durations: list[float] = []
        for scene in SCENES:
            mp3 = tmp / f"voice_{scene['id']}.mp3"
            await generate_tts(scene["text"], mp3)
            dur = get_audio_duration(mp3) + 0.35
            voice_paths.append(mp3)
            durations.append(dur)

        if fmt in ("youtube", "both"):
            build_variant(1920, 1080, DOCS / "santa-youtube.mp4", voice_paths, durations, stats)
        if fmt in ("short", "both"):
            build_variant(1080, 1920, DOCS / "santa-short.mp4", voice_paths, durations, stats)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--format", choices=["youtube", "short", "both"], default="both")
    args = parser.parse_args()
    if shutil.which("ffmpeg") is None:
        raise RuntimeError("ffmpeg is required on PATH")
    asyncio.run(main_async(args.format))


if __name__ == "__main__":
    main()
