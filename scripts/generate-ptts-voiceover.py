#!/usr/bin/env python3
"""
Synthesize episode voiceovers using Phonon 31M (ptts, default voice: Miles)
with 100% pure Python studio-grade vocal DSP (numpy, scipy, soundfile) and
dynamic pause pacing.

Strict channel defaults:
  - drawn-logic: speed 0.925 (Warm Paper Sketchbook channel)
  - opsskill-ai: speed 0.945 (Dark-Mode AI Hybrid Documentary channel)

Per-channel output paths are supported via `--out ./assets/<channel>/<episode>/voiceover_clean.wav`
while preserving existing CLI defaults for backward compatibility.

Usage examples:
  .venv/Scripts/python.exe scripts/generate-ptts-voiceover.py --dry-run
  .venv/Scripts/python.exe scripts/generate-ptts-voiceover.py --script scripts/episodes/my-video.md --out assets/drawn-logic/ep01/voiceover_clean.wav
  .venv/Scripts/python.exe scripts/generate-ptts-voiceover.py --script script.md --channel opsskill-ai --out assets/opsskill-ai/ep02/voiceover_clean.wav --sync-whisper
  .venv/Scripts/python.exe scripts/generate-ptts-voiceover.py --list-voices
"""

from __future__ import annotations

import argparse
from fractions import Fraction
import json
import math
import os
import re
import shutil
import subprocess
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from scipy import signal
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
VOICE_CONFIG_PATH = ROOT / "assets" / "drawn-logic" / "brand" / "voice-config.json"
DEFAULT_SCRIPT_PATH = ROOT / "scripts" / "episodes" / "airplane-seats.json"
DEFAULT_CHUNKS_DIR = ROOT / "tmp" / "ptts_chunks"
DEFAULT_OUT_WAV_48K = ROOT / "public" / "voiceover.wav"
DEFAULT_OUT_WAV_16K = ROOT / "tmp" / "voiceover-16k.wav"
DEFAULT_OUT_TIMINGS = ROOT / "tmp" / "ptts_chunk_timings.json"

CHANNEL_DEFAULT_SPEEDS: Dict[str, float] = {
    "drawn-logic": 0.925,
    "opsskill-ai": 0.945,
}

# Dynamic pause pacing defaults (seconds)
BLANK_LINE_PAUSE_SEC = 0.40
DIVIDER_PAUSE_SEC = 0.85
MAX_EXPLICIT_PAUSE_SEC = 30.0

# Studio DSP constants
TARGET_LUFS = -14.0
LIMITER_CEILING_DBFS = -1.5
COMP_THRESHOLD_DB = -18.0
COMP_RATIO = 2.5
COMP_ATTACK_MS = 20.0
COMP_RELEASE_MS = 100.0
COMP_KNEE_DB = 6.0

PAUSE_TAG_LINE_RE = re.compile(r"^\[PAUSE:\s*([0-9]+(?:\.[0-9]+)?)\s*\]$", re.IGNORECASE)
PAUSE_TAG_INLINE_RE = re.compile(r"\[PAUSE:\s*[^\]]*\]", re.IGNORECASE)
DIVIDER_LINE_RE = re.compile(r"^-{3,}$")

FALLBACK_VOICE_CONFIG: Dict[str, Any] = {
    "channel": "Drawn Logic",
    "handle": "@drawnlogiclab",
    "engine": "ptts",
    "model": "phonon-31m-en",
    "license": "Apache-2.0",
    "lang": "en",
    "defaultVoice": "Miles",
    "sampleRate": 48_000,
    "targetLufs": TARGET_LUFS,
    "truePeakDb": LIMITER_CEILING_DBFS,
    "baseSeed": 140680,
    "pacing": {
        "actGapSec": DIVIDER_PAUSE_SEC,
        "hookGapSec": BLANK_LINE_PAUSE_SEC,
        "chunkGapSec": BLANK_LINE_PAUSE_SEC,
    },
}

DEFAULT_SCRIPT_CHUNKS: List[Tuple[int, str, float]] = [
    (
        1,
        "You paid six hundred eighty dollars for seat fourteen B. The person right next to you in fourteen A paid one hundred forty dollars.",
        BLANK_LINE_PAUSE_SEC,
    ),
    (1, "Same legroom. Same flight.", BLANK_LINE_PAUSE_SEC),
    (1, "You'd swear the airline is cheating you. They're not.", DIVIDER_PAUSE_SEC),
    (1, "Remove just ten expensive tickets, and this packed plane loses money.", 0.0),
]


def load_voice_config() -> Dict[str, Any]:
    cfg = dict(FALLBACK_VOICE_CONFIG)
    cfg["pacing"] = dict(FALLBACK_VOICE_CONFIG["pacing"])
    if VOICE_CONFIG_PATH.exists():
        loaded = json.loads(VOICE_CONFIG_PATH.read_text(encoding="utf-8"))
        for k, v in loaded.items():
            if k == "pacing" and isinstance(v, dict):
                cfg["pacing"].update(v)
            else:
                cfg[k] = v
    return cfg


def strip_pause_tags(text: str) -> str:
    """Remove all [PAUSE:...] tags and collapse extra whitespace before TTS."""
    cleaned = PAUSE_TAG_INLINE_RE.sub(" ", text)
    return re.sub(r"\s+", " ", cleaned).strip()


def infer_channel(explicit_channel: Optional[str], script_path: Optional[Path], out_path: Path) -> str:
    if explicit_channel in CHANNEL_DEFAULT_SPEEDS:
        return explicit_channel
    haystack = " ".join(
        str(p).lower().replace("\\", "/") for p in (script_path, out_path) if p is not None
    )
    if "opsskill-ai" in haystack or "opsskill" in haystack:
        return "opsskill-ai"
    return "drawn-logic"


def load_script_chunks(
    script_path: Optional[Path],
) -> Tuple[str, List[Tuple[int, str, float]], Dict[str, Any]]:
    """Parse script into (act, cleaned_text, pause_after_sec) tuples.

    Pause rules for markdown/text scripts:
      - Standalone `[PAUSE:x.x]` tag -> exact silence of `x.x` seconds.
      - Standalone `---` divider -> 0.85s section-reset pause.
      - Standard blank line between paragraphs -> 0.40s beat pause.
    All `[PAUSE:...]` tags are stripped from text before returning.
    """
    meta: Dict[str, Any] = {}
    target = script_path if script_path is not None else DEFAULT_SCRIPT_PATH

    if script_path is None and not target.exists():
        return "Default Fallback", list(DEFAULT_SCRIPT_CHUNKS), meta

    if not target.exists():
        raise FileNotFoundError(f"Script file not found: {target}")

    suffix = target.suffix.lower()
    raw = target.read_text(encoding="utf-8")

    if suffix == ".json":
        data = json.loads(raw)
        if isinstance(data, dict):
            meta = {k: v for k, v in data.items() if k != "chunks"}
            items = data.get("chunks", [])
            title = str(data.get("title", target.stem))
        elif isinstance(data, list):
            items = data
            title = target.stem
        else:
            raise ValueError(f"Unsupported JSON script structure in {target}")

        chunks: List[Tuple[int, str, float]] = []
        for i, item in enumerate(items):
            pause_after: Optional[float] = None
            if isinstance(item, dict):
                act = int(item.get("act", 1))
                text = strip_pause_tags(str(item.get("text", "")))
                if "pauseAfterSec" in item and item["pauseAfterSec"] is not None:
                    pause_after = float(item["pauseAfterSec"])
                elif "pause" in item and item["pause"] is not None:
                    pause_after = float(item["pause"])
            elif isinstance(item, list) and len(item) == 2:
                act = int(item[0])
                text = strip_pause_tags(str(item[1]))
            else:
                raise ValueError(f"Invalid chunk entry in {target}: {item!r}")
            if text:
                if pause_after is None:
                    pause_after = BLANK_LINE_PAUSE_SEC
                if not (0.0 <= pause_after <= MAX_EXPLICIT_PAUSE_SEC):
                    raise ValueError(f"Invalid pause duration {pause_after}s in {target}")
                chunks.append((act, text, pause_after))
        if chunks:
            # Final chunk has no trailing inter-chunk pause
            last_act, last_text, _ = chunks[-1]
            chunks[-1] = (last_act, last_text, 0.0)
        if not chunks:
            raise ValueError(f"No spoken chunks found in {target}")
        return title, chunks, meta

    # Markdown or plain text: strip HTML comments, track "# Act N" headings,
    # parse [PAUSE:x.x] tags, `---` dividers, and blank-line paragraph breaks.
    cleaned = re.sub(r"<!--.*?-->", "", raw, flags=re.DOTALL)
    title = target.stem
    current_act = 1
    chunks_raw: List[List[Any]] = []  # [act, text, pause_after_sec, pause_explicit_kind]
    para_lines: List[str] = []

    def set_prev_pause(sec: float, kind: str) -> None:
        """Apply pause directive to the most recently emitted chunk.

        Precedence:
          - 'blank' (0.40s): only applied if no pause set yet
          - 'divider' (0.85s): overrides 'blank', or stacks if already explicit
          - 'explicit' ([PAUSE:x]): overrides 'blank'/'divider'; stacks consecutive explicit tags
        """
        if not chunks_raw:
            return
        if not (0.0 <= sec <= MAX_EXPLICIT_PAUSE_SEC) or not math.isfinite(sec):
            raise ValueError(f"Pause duration out of range [0, {MAX_EXPLICIT_PAUSE_SEC}]: {sec}")
        prev_kind = chunks_raw[-1][3]
        if kind == "blank":
            if prev_kind == "none":
                chunks_raw[-1][2] = sec
                chunks_raw[-1][3] = "blank"
        elif kind == "divider":
            if prev_kind in ("none", "blank"):
                chunks_raw[-1][2] = sec
                chunks_raw[-1][3] = "divider"
            elif prev_kind == "divider":
                chunks_raw[-1][2] = max(chunks_raw[-1][2], sec)
            elif prev_kind == "explicit":
                chunks_raw[-1][2] += sec
        elif kind == "explicit":
            if prev_kind in ("none", "blank", "divider"):
                chunks_raw[-1][2] = sec
                chunks_raw[-1][3] = "explicit"
            elif prev_kind == "explicit":
                chunks_raw[-1][2] += sec

    def flush_para() -> None:
        nonlocal para_lines
        if not para_lines:
            return
        joined = " ".join(line.strip() for line in para_lines if line.strip())
        joined = strip_pause_tags(joined)
        if joined:
            chunks_raw.append([current_act, joined, 0.0, "none"])
        para_lines = []

    for line in cleaned.splitlines():
        stripped = line.strip()
        if not stripped:
            flush_para()
            set_prev_pause(BLANK_LINE_PAUSE_SEC, "blank")
            continue

        pause_match = PAUSE_TAG_LINE_RE.match(stripped)
        if pause_match:
            flush_para()
            pause_sec = float(pause_match.group(1))
            set_prev_pause(pause_sec, "explicit")
            continue

        if DIVIDER_LINE_RE.match(stripped):
            flush_para()
            set_prev_pause(DIVIDER_PAUSE_SEC, "divider")
            continue

        if stripped.startswith("#"):
            flush_para()
            act_match = re.match(r"^#+\s*act\s*(\d+)\b", stripped, flags=re.IGNORECASE)
            if act_match:
                current_act = int(act_match.group(1))
            elif title == target.stem:
                heading_text = re.sub(r"^#+\s*", "", stripped).strip()
                if heading_text:
                    title = heading_text
            continue

        para_lines.append(stripped)

    flush_para()

    if not chunks_raw:
        raise ValueError(f"No spoken paragraphs found in {target}")

    # Last chunk has no inter-chunk pause
    chunks_raw[-1][2] = 0.0
    parsed = [(int(c[0]), str(c[1]), float(c[2])) for c in chunks_raw]
    return title, parsed, meta


def find_uvx() -> str:
    for candidate in [shutil.which("uvx"), "/opt/pipx/bin/uvx", str(Path.home() / ".local" / "bin" / "uvx.exe")]:
        if candidate and Path(candidate).exists():
            return str(candidate)
    raise RuntimeError("Could not find uvx binary.")


def read_wav_mono(path: Path) -> Tuple[np.ndarray, int]:
    data, sr = sf.read(str(path), dtype="float64", always_2d=False)
    if data.ndim > 1:
        data = data.mean(axis=1)
    return data.astype(np.float64), int(sr)


def write_wav_pcm16(path: Path, samples: np.ndarray, sr: int, stereo: bool) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    x = np.asarray(samples, dtype=np.float64)
    if not np.all(np.isfinite(x)):
        raise ValueError("Refusing to write WAV containing NaN or Inf samples.")
    # Guard against accidental integer wrap / clipping on PCM16 conversion
    x = np.clip(x, -1.0, 32767.0 / 32768.0)
    if stereo and x.ndim == 1:
        out_arr = np.column_stack((x, x))
    else:
        out_arr = x
    tmp = path.with_name(f"{path.stem}.tmp.{os.getpid()}{path.suffix}")
    try:
        sf.write(str(tmp), out_arr, int(sr), format="WAV", subtype="PCM_16")
        os.replace(tmp, path)
    finally:
        if tmp.exists():
            tmp.unlink(missing_ok=True)


def trim_chunk_edges(audio: np.ndarray, sr: int, thresh_db: float = -45.0, pad_ms: float = 25.0) -> np.ndarray:
    if audio.size == 0:
        return audio
    win = max(1, int(sr * 0.01))
    n_wins = (audio.size + win - 1) // win
    padded = np.pad(audio, (0, n_wins * win - audio.size))
    rms = np.sqrt(np.mean(padded.reshape(n_wins, win) ** 2, axis=1) + 1e-12)
    rms_db = 20.0 * np.log10(rms)
    active = np.where(rms_db > thresh_db)[0]
    if active.size == 0:
        return audio
    pad_samples = int(sr * (pad_ms / 1000.0))
    start = max(0, int(active[0]) * win - pad_samples)
    end = min(audio.size, int(active[-1] + 1) * win + pad_samples)
    return audio[start:end].copy()


def apply_cosine_fades(audio: np.ndarray, sr: int, fade_ms: float = 10.0) -> np.ndarray:
    n = min(audio.size // 2, int(sr * (fade_ms / 1000.0)))
    if n <= 1:
        return audio
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0.0, np.pi, n, dtype=np.float64))
    out = audio.copy()
    out[:n] *= ramp
    out[-n:] *= ramp[::-1]
    return out


def resample_varispeed(audio: np.ndarray, sr: int, target_sr: int, speed: float) -> np.ndarray:
    """Resample audio to target_sr with varispeed factor via scipy.signal.resample_poly.

    speed < 1.0 slows playback and lowers pitch slightly (adds vocal gravitas).
    """
    if not (0.5 <= speed <= 2.0) or not math.isfinite(speed):
        raise ValueError(f"Speed must be within [0.5, 2.0], got {speed}")
    if sr == target_sr and abs(speed - 1.0) < 1e-6:
        return audio.astype(np.float64, copy=False)
    ratio = float(target_sr) / (float(sr) * float(speed))
    frac = Fraction(ratio).limit_denominator(1000)
    return signal.resample_poly(audio, frac.numerator, frac.denominator).astype(np.float64)


def rbj_peaking_sos(freq_hz: float, gain_db: float, q: float, sr: int) -> np.ndarray:
    """Return a single second-order section for an RBJ peaking EQ filter."""
    nyq = 0.5 * float(sr)
    if not (0.0 < freq_hz < nyq):
        raise ValueError(f"EQ frequency {freq_hz} Hz outside valid range (0, {nyq})")
    amp = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * freq_hz / float(sr)
    alpha = math.sin(w0) / (2.0 * q)
    cos_w0 = math.cos(w0)
    b0 = 1.0 + alpha * amp
    b1 = -2.0 * cos_w0
    b2 = 1.0 - alpha * amp
    a0 = 1.0 + alpha / amp
    a1 = -2.0 * cos_w0
    a2 = 1.0 - alpha / amp
    return np.array([[b0 / a0, b1 / a0, b2 / a0, 1.0, a1 / a0, a2 / a0]], dtype=np.float64)


def apply_rms_compressor(
    audio: np.ndarray,
    sr: int,
    threshold_db: float = COMP_THRESHOLD_DB,
    ratio: float = COMP_RATIO,
    attack_ms: float = COMP_ATTACK_MS,
    release_ms: float = COMP_RELEASE_MS,
    knee_db: float = COMP_KNEE_DB,
    rms_win_ms: float = 10.0,
) -> np.ndarray:
    """Smooth feed-forward RMS vocal compressor with soft knee and attack/release ballistics.

    Envelope ballistics run at 1 kHz control rate (1 ms hops) and interpolate linearly to
    sample rate for fast, low-memory pure-Python execution.
    """
    x = np.asarray(audio, dtype=np.float64)
    if x.size == 0:
        return x

    hop = max(1, int(round(sr * 0.001)))  # 1 ms control step
    fs_ctrl = float(sr) / float(hop)
    win = max(1, int(round(sr * (rms_win_ms / 1000.0))))

    # Running RMS via cumulative sum of squares (O(N), numerically stable in float64)
    sq = x * x
    csum = np.concatenate(([0.0], np.cumsum(sq, dtype=np.float64)))
    idx_centers = np.arange(0, x.size, hop, dtype=np.int64) + (hop // 2)
    idx_centers = np.clip(idx_centers, 0, x.size)
    half_w = win // 2
    lo = np.clip(idx_centers - half_w, 0, x.size)
    hi = np.clip(idx_centers + (win - half_w), 0, x.size)
    counts = np.maximum(1, hi - lo).astype(np.float64)
    rms = np.sqrt(np.maximum(0.0, (csum[hi] - csum[lo]) / counts) + 1e-18)
    level_db = 20.0 * np.log10(np.maximum(rms, 1e-9))

    # Soft-knee static gain reduction computer (positive dB reduction)
    half_k = knee_db / 2.0
    over = level_db - threshold_db
    slope = 1.0 - (1.0 / ratio)
    gr_target = np.zeros_like(level_db)
    in_knee = (over > -half_k) & (over < half_k)
    above = over >= half_k
    gr_target[in_knee] = slope * ((over[in_knee] + half_k) ** 2) / (2.0 * knee_db)
    gr_target[above] = slope * over[above]

    # One-pole attack/release smoothing on the control-rate gain reduction curve
    att_coeff = math.exp(-1.0 / max(1e-6, (attack_ms / 1000.0) * fs_ctrl))
    rel_coeff = math.exp(-1.0 / max(1e-6, (release_ms / 1000.0) * fs_ctrl))
    env = np.empty_like(gr_target)
    state = 0.0
    for i in range(gr_target.size):
        tgt = float(gr_target[i])
        if tgt > state:
            state = att_coeff * state + (1.0 - att_coeff) * tgt
        else:
            state = rel_coeff * state + (1.0 - rel_coeff) * tgt
        env[i] = state

    # Interpolate gain reduction (dB) linearly to sample resolution
    sample_idx = np.arange(x.size, dtype=np.float64)
    gr_samples_db = np.interp(sample_idx, idx_centers.astype(np.float64), env)
    gain_lin = np.power(10.0, -gr_samples_db / 20.0)
    return x * gain_lin


def k_weight_filter(audio: np.ndarray, sr: int) -> np.ndarray:
    """ITU-R BS.1770 K-weighting pre-filter (high-shelf + highpass) in pure scipy."""
    x = np.asarray(audio, dtype=np.float64)
    # Stage 1: +4 dB high-shelf around 1681.97 Hz (RBJ formulation at sample rate sr)
    gain_db = 4.0
    f0 = 1681.974450955533
    q = 0.7071752369554196
    amp = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * f0 / float(sr)
    alpha = math.sin(w0) / (2.0 * q)
    cos_w0 = math.cos(w0)
    sqrt_a = math.sqrt(amp)
    b0 = amp * ((amp + 1.0) + (amp - 1.0) * cos_w0 + 2.0 * sqrt_a * alpha)
    b1 = -2.0 * amp * ((amp - 1.0) + (amp + 1.0) * cos_w0)
    b2 = amp * ((amp + 1.0) + (amp - 1.0) * cos_w0 - 2.0 * sqrt_a * alpha)
    a0 = (amp + 1.0) - (amp - 1.0) * cos_w0 + 2.0 * sqrt_a * alpha
    a1 = 2.0 * ((amp - 1.0) - (amp + 1.0) * cos_w0)
    a2 = (amp + 1.0) - (amp - 1.0) * cos_w0 - 2.0 * sqrt_a * alpha
    sos_shelf = np.array([[b0 / a0, b1 / a0, b2 / a0, 1.0, a1 / a0, a2 / a0]], dtype=np.float64)
    y = signal.sosfilt(sos_shelf, x)

    # Stage 2: 2nd-order RLB high-pass at 38.14 Hz
    sos_hp = signal.butter(2, 38.13547087602444, btype="highpass", fs=float(sr), output="sos")
    return signal.sosfilt(sos_hp, y)


def measure_integrated_lufs(audio: np.ndarray, sr: int) -> float:
    """Approximate ITU-R BS.1770 integrated loudness (LUFS) with 400 ms gated blocks."""
    x = np.asarray(audio, dtype=np.float64)
    if x.size == 0:
        return -70.0
    yk = k_weight_filter(x, sr)
    block_len = max(1, int(round(0.400 * sr)))
    hop_len = max(1, int(round(0.100 * sr)))
    if yk.size < block_len:
        mean_sq = float(np.mean(yk * yk))
        return -0.691 + 10.0 * math.log10(max(mean_sq, 1e-12))

    csum = np.concatenate(([0.0], np.cumsum(yk * yk, dtype=np.float64)))
    starts = np.arange(0, yk.size - block_len + 1, hop_len, dtype=np.int64)
    block_pow = (csum[starts + block_len] - csum[starts]) / float(block_len)
    block_lufs = -0.691 + 10.0 * np.log10(np.maximum(block_pow, 1e-12))

    # Absolute gate at -70 LUFS
    abs_mask = block_lufs > -70.0
    if not np.any(abs_mask):
        return -70.0
    ungated_mean = float(np.mean(block_pow[abs_mask]))
    rel_gate = -0.691 + 10.0 * math.log10(max(ungated_mean, 1e-12)) - 10.0
    rel_mask = abs_mask & (block_lufs > rel_gate)
    if not np.any(rel_mask):
        return -0.691 + 10.0 * math.log10(max(ungated_mean, 1e-12))
    gated_mean = float(np.mean(block_pow[rel_mask]))
    return -0.691 + 10.0 * math.log10(max(gated_mean, 1e-12))


def soft_peak_limiter(audio: np.ndarray, ceiling_db: float = LIMITER_CEILING_DBFS) -> np.ndarray:
    """Soft-knee tanh peak limiter guaranteeing peak <= ceiling_db and zero clipping."""
    x = np.asarray(audio, dtype=np.float64)
    ceiling = 10.0 ** (ceiling_db / 20.0)
    knee = ceiling * 0.85
    ax = np.abs(x)
    over = ax > knee
    if np.any(over):
        span = ceiling - knee
        out = x.copy()
        out[over] = np.sign(x[over]) * (knee + span * np.tanh((ax[over] - knee) / span))
    else:
        out = x
    return np.clip(out, -ceiling, ceiling)


def apply_studio_dsp_chain(
    audio: np.ndarray,
    sr: int,
    target_lufs: float = TARGET_LUFS,
    ceiling_db: float = LIMITER_CEILING_DBFS,
) -> Tuple[np.ndarray, Dict[str, float]]:
    """Pure Python/numpy/scipy broadcast vocal DSP chain.

    Order:
      1. 75 Hz 2nd-order Butterworth highpass filter
      2. RBJ peaking EQ:
         - +1.8 dB @ 150 Hz  (Q=0.9) low-end chest warmth
         - -2.5 dB @ 310 Hz  (Q=1.2) low-mid mud cut
         - +1.2 dB @ 3200 Hz (Q=1.0) vocal presence
         - -1.5 dB @ 7200 Hz (Q=2.0) gentle sibilance taming
      3. Smooth feed-forward RMS vocal compressor (-18 dBFS, 2.5:1, 20 ms / 100 ms, soft knee)
      4. Linear loudness normalization targeting -14 LUFS (K-weighted gated makeup gain)
      5. -1.5 dBFS soft peak limiter
    """
    x = np.asarray(audio, dtype=np.float64)
    if x.size == 0:
        return x, {"input_lufs": -70.0, "gain_db": 0.0, "output_lufs": -70.0, "output_peak_db": -120.0}

    # 1. 75 Hz 2nd-order Butterworth highpass (zero-phase sosfiltfilt)
    sos_hp = signal.butter(2, 75.0, btype="highpass", fs=float(sr), output="sos")
    if x.size > 32:
        x = signal.sosfiltfilt(sos_hp, x)
    else:
        x = signal.sosfilt(sos_hp, x)

    # 2. RBJ peaking EQ chain (single-pass sosfilt so exact dB gains are preserved)
    eq_bands = (
        (150.0, 1.8, 0.9),   # low-end chest warmth
        (310.0, -2.5, 1.2),  # low-mid mud cut
        (3200.0, 1.2, 1.0),  # vocal presence
        (7200.0, -1.5, 2.0), # gentle sibilance taming
    )
    for freq_hz, gain_db, q in eq_bands:
        if freq_hz < 0.5 * sr:
            x = signal.sosfilt(rbj_peaking_sos(freq_hz, gain_db, q, sr), x)

    # 3. Smooth feed-forward RMS vocal compressor
    x = apply_rms_compressor(
        x,
        sr=sr,
        threshold_db=COMP_THRESHOLD_DB,
        ratio=COMP_RATIO,
        attack_ms=COMP_ATTACK_MS,
        release_ms=COMP_RELEASE_MS,
        knee_db=COMP_KNEE_DB,
    )

    # 4. Linear loudness normalization targeting -14 LUFS
    pre_lufs = measure_integrated_lufs(x, sr)
    makeup_db = max(-24.0, min(24.0, target_lufs - pre_lufs))
    x = x * (10.0 ** (makeup_db / 20.0))

    # 5. -1.5 dBFS soft peak limiter
    x = soft_peak_limiter(x, ceiling_db=ceiling_db)

    post_lufs = measure_integrated_lufs(x, sr)
    post_peak = float(np.max(np.abs(x))) if x.size else 0.0
    post_peak_db = 20.0 * math.log10(max(post_peak, 1e-12))
    return x, {
        "input_lufs": round(pre_lufs, 2),
        "gain_db": round(makeup_db, 2),
        "output_lufs": round(post_lufs, 2),
        "output_peak_db": round(post_peak_db, 2),
    }


def compute_audio_metrics(audio: np.ndarray, sr: int) -> Dict[str, Any]:
    x = np.asarray(audio, dtype=np.float64)
    if x.size == 0:
        return {"durationSec": 0.0, "rmsDb": -120.0, "peakDb": -120.0, "lufs": -70.0, "clippedSamples": 0}
    rms = float(np.sqrt(np.mean(x * x) + 1e-18))
    peak = float(np.max(np.abs(x)))
    clipped = int(np.sum(np.abs(x) >= 0.9999))
    return {
        "durationSec": round(x.size / float(sr), 3),
        "rmsDb": round(20.0 * math.log10(max(rms, 1e-12)), 2),
        "peakDb": round(20.0 * math.log10(max(peak, 1e-12)), 2),
        "lufs": round(measure_integrated_lufs(x, sr), 2),
        "clippedSamples": clipped,
    }


def synth_chunk(
    uvx: str,
    idx: int,
    text: str,
    out_wav: Path,
    voice: str,
    lang: str,
    base_seed: int,
    force: bool = False,
) -> float:
    clean_text = strip_pause_tags(text)
    if not clean_text:
        raise ValueError(f"Chunk {idx} is empty after stripping pause tags.")
    if not force and out_wav.exists() and out_wav.stat().st_size > 2000:
        return 0.0
    t0 = time.time()
    tmp_wav = out_wav.with_suffix(".tmp.wav")
    cmd = [
        uvx,
        "ptts",
        "--lang",
        lang,
        "-v",
        voice,
        "-s",
        str(base_seed + idx),
        "-o",
        str(tmp_wav),
        clean_text,
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    os.replace(tmp_wav, out_wav)
    return time.time() - t0


def build_parser(cfg: Dict[str, Any]) -> argparse.ArgumentParser:
    pacing = cfg["pacing"]
    parser = argparse.ArgumentParser(
        description=(
            f"Synthesize episode voiceovers with Phonon 31M (ptts, "
            f"default voice: {cfg['defaultVoice']}, lang: {cfg['lang']}, {cfg['license']}) "
            f"using pure Python broadcast DSP."
        )
    )
    parser.add_argument(
        "--script",
        type=Path,
        default=None,
        help="Path to episode script (.json, .md, or .txt). Defaults to scripts/episodes/airplane-seats.json.",
    )
    parser.add_argument(
        "--channel",
        choices=sorted(CHANNEL_DEFAULT_SPEEDS.keys()),
        default=None,
        help="Channel preset for default speed (drawn-logic=0.925, opsskill-ai=0.945). Auto-detected from paths if omitted.",
    )
    parser.add_argument(
        "--speed",
        type=float,
        default=None,
        help="Varispeed resampling factor via resample_poly (default: 0.925 for drawn-logic, 0.945 for opsskill-ai).",
    )
    parser.add_argument(
        "--voice",
        default=str(cfg["defaultVoice"]),
        help=f"Phonon 31M voice name (default: {cfg['defaultVoice']}).",
    )
    parser.add_argument(
        "--lang",
        default=str(cfg["lang"]),
        help=f"Language code for ptts (default: {cfg['lang']}).",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=DEFAULT_OUT_WAV_48K,
        help="Output 48 kHz stereo PCM16 WAV path (default: public/voiceover.wav; e.g. ./assets/<channel>/<episode>/voiceover_clean.wav).",
    )
    parser.add_argument(
        "--out-16k",
        type=Path,
        default=DEFAULT_OUT_WAV_16K,
        help="Output 16 kHz mono WAV path for Whisper (default: tmp/voiceover-16k.wav).",
    )
    parser.add_argument(
        "--export-raw",
        type=Path,
        default=None,
        help="Optional path to export the stitched pre-DSP raw WAV (48 kHz mono PCM16) for A/B comparison.",
    )
    parser.add_argument(
        "--timings",
        type=Path,
        default=DEFAULT_OUT_TIMINGS,
        help="Output chunk timings JSON path (default: tmp/ptts_chunk_timings.json).",
    )
    parser.add_argument(
        "--chunks-dir",
        type=Path,
        default=None,
        help="Cache directory for per-chunk WAVs (default: tmp/ptts_chunks, or tmp/ptts_chunks/<script_stem> with --script).",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=None,
        help=f"Base deterministic seed (default: script seed or {cfg['baseSeed']}).",
    )
    parser.add_argument(
        "--act-gap",
        type=float,
        default=float(pacing["actGapSec"]),
        help=f"Legacy act gap flag preserved for compatibility (default: {pacing['actGapSec']}).",
    )
    parser.add_argument(
        "--hook-gap",
        type=float,
        default=float(pacing["hookGapSec"]),
        help=f"Legacy hook gap flag preserved for compatibility (default: {pacing['hookGapSec']}).",
    )
    parser.add_argument(
        "--chunk-gap",
        type=float,
        default=float(pacing["chunkGapSec"]),
        help=f"Legacy chunk gap flag preserved for compatibility (default: {pacing['chunkGapSec']}).",
    )
    parser.add_argument(
        "--sync-whisper",
        action="store_true",
        help="Run scripts/prep-audio.mjs --transcribe-only --model base.en after mastering.",
    )
    parser.add_argument(
        "--output-transcript",
        type=Path,
        default=None,
        help="Optional transcript JSON path forwarded to prep-audio.mjs when --sync-whisper is enabled.",
    )
    parser.add_argument(
        "--output-srt",
        type=Path,
        default=None,
        help="Optional captions SRT path forwarded to prep-audio.mjs when --sync-whisper is enabled.",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Re-synthesize all chunks even if cached WAV files already exist.",
    )
    parser.add_argument(
        "--list-voices",
        action="store_true",
        help="List available Phonon 31M voices via uvx ptts --list-voices and exit.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Parse script and display resolved voice/config/chunk summary without writing any audio.",
    )
    return parser


def main() -> None:
    cfg = load_voice_config()
    parser = build_parser(cfg)
    args = parser.parse_args()

    if args.list_voices:
        uvx = find_uvx()
        subprocess.run([uvx, "ptts", "--list-voices"], check=True)
        return

    script_path = args.script.resolve() if args.script is not None else None
    out_wav_48k = args.out
    channel = infer_channel(args.channel, script_path, out_wav_48k)
    speed = float(args.speed) if args.speed is not None else CHANNEL_DEFAULT_SPEEDS[channel]

    title, script_chunks, meta = load_script_chunks(script_path)

    voice = args.voice
    lang = args.lang
    target_sr = int(cfg["sampleRate"])
    target_lufs = TARGET_LUFS
    ceiling_db = LIMITER_CEILING_DBFS
    base_seed = int(args.seed if args.seed is not None else meta.get("seed", cfg["baseSeed"]))

    if args.chunks_dir is not None:
        chunks_dir = args.chunks_dir
    elif script_path is not None:
        chunks_dir = DEFAULT_CHUNKS_DIR / script_path.stem
    else:
        chunks_dir = DEFAULT_CHUNKS_DIR

    out_wav_16k = args.out_16k
    out_timings = args.timings

    if args.dry_run:
        acts = sorted({act for act, _, _ in script_chunks})
        print("[ptts-vo] DRY RUN — no audio files written")
        print(f"  Title      : {title}")
        print(f"  Channel    : {channel} (speed={speed:.3f})")
        print(f"  Engine     : {cfg['engine']} ({cfg['model']}, {cfg['license']})")
        print(f"  Voice      : {voice} (lang={lang}, seed={base_seed})")
        print(f"  Mastering  : pure Python DSP | {target_sr} Hz stereo | target={target_lufs} LUFS | limiter={ceiling_db} dBFS")
        print(f"  Pacing     : blank={BLANK_LINE_PAUSE_SEC}s, divider(---)={DIVIDER_PAUSE_SEC}s, [PAUSE:x.x]=exact")
        print(f"  Chunks dir : {chunks_dir}")
        print(f"  Outputs    : {out_wav_48k} | {out_wav_16k} | {out_timings}")
        print(f"  Acts       : {acts} ({len(script_chunks)} chunks total)")
        for idx, (act, text, pause_after) in enumerate(script_chunks, start=1):
            print(
                f"    [{idx:02d}/{len(script_chunks)}] Act {act} | pause_after={pause_after:.2f}s | "
                f"{text[:68]}{'...' if len(text) > 68 else ''}"
            )
        return

    uvx = find_uvx()
    chunks_dir.mkdir(parents=True, exist_ok=True)

    print(
        f"[ptts-vo] Synthesizing {len(script_chunks)} chunks for \"{title}\" "
        f"(channel={channel}, speed={speed:.3f}, voice={voice}, lang={lang}, seed={base_seed})..."
    )
    total_synth_sec = 0.0
    raw_chunks: List[Tuple[int, int, str, float, np.ndarray, int]] = []

    for idx, (act, text, pause_after) in enumerate(script_chunks, start=1):
        wav_path = chunks_dir / f"chunk_{idx:02d}.wav"
        elapsed = synth_chunk(
            uvx, idx, text, wav_path, voice=voice, lang=lang, base_seed=base_seed, force=args.force
        )
        total_synth_sec += elapsed
        audio, sr = read_wav_mono(wav_path)
        trimmed = trim_chunk_edges(audio, sr, thresh_db=-45.0, pad_ms=25.0)
        trimmed = apply_cosine_fades(trimmed, sr, fade_ms=10.0)
        print(
            f"  [{idx:02d}/{len(script_chunks)}] Act {act} | {trimmed.size / sr:5.2f}s "
            f"(gen {elapsed:4.1f}s, pause {pause_after:.2f}s) | {text[:52]}..."
        )
        raw_chunks.append((idx, act, text, pause_after, trimmed, sr))

    # Stitch chunks with varispeed resampling (resample_poly) and dynamic pause pacing
    pieces: List[np.ndarray] = []
    timings: List[Dict[str, Any]] = []

    lead_in = np.zeros(int(round(target_sr * 0.06)), dtype=np.float64)
    pieces.append(lead_in)
    cursor_samples = lead_in.size

    for i, (idx, act, text, pause_after, audio, sr) in enumerate(raw_chunks):
        audio_target = resample_varispeed(audio, sr=sr, target_sr=target_sr, speed=speed)

        start_sec = cursor_samples / float(target_sr)
        pieces.append(audio_target)
        cursor_samples += audio_target.size
        end_sec = cursor_samples / float(target_sr)

        actual_gap = pause_after if i + 1 < len(raw_chunks) else 0.0
        timings.append(
            {
                "index": idx,
                "act": act,
                "startSec": round(start_sec, 3),
                "endSec": round(end_sec, 3),
                "durationSec": round(end_sec - start_sec, 3),
                "pauseAfterSec": round(actual_gap, 3),
                "text": text,
            }
        )

        if i + 1 < len(raw_chunks) and actual_gap > 0.0:
            gap = np.zeros(int(round(target_sr * actual_gap)), dtype=np.float64)
            pieces.append(gap)
            cursor_samples += gap.size

    tail_pad = np.zeros(int(round(target_sr * 0.35)), dtype=np.float64)
    pieces.append(tail_pad)
    full_raw = np.concatenate(pieces)

    if args.export_raw is not None:
        write_wav_pcm16(args.export_raw, full_raw, target_sr, stereo=False)

    raw_metrics = compute_audio_metrics(full_raw, target_sr)
    print(
        f"[ptts-vo] Mastering {full_raw.size / target_sr:.2f}s stitched audio "
        f"(pure Python DSP: HP75 + 4-band EQ + RMS comp + {target_lufs} LUFS + {ceiling_db} dBFS limiter)..."
    )
    mastered, dsp_info = apply_studio_dsp_chain(
        full_raw, sr=target_sr, target_lufs=target_lufs, ceiling_db=ceiling_db
    )
    master_metrics = compute_audio_metrics(mastered, target_sr)

    # Export 48 kHz stereo PCM16 (main output)
    write_wav_pcm16(out_wav_48k, mastered, target_sr, stereo=True)

    # Export 16 kHz mono PCM16 for Whisper purely via scipy.signal.resample_poly
    gcd = int(math.gcd(16_000, target_sr))
    master_16k = signal.resample_poly(mastered, 16_000 // gcd, target_sr // gcd).astype(np.float64)
    master_16k = soft_peak_limiter(master_16k, ceiling_db=ceiling_db)
    write_wav_pcm16(out_wav_16k, master_16k, 16_000, stereo=False)

    act1_timings = [t["endSec"] for t in timings if t["act"] == 1]
    act1_end = max(act1_timings) if act1_timings else 0.0
    dur_sec = master_metrics["durationSec"]

    out_timings.parent.mkdir(parents=True, exist_ok=True)
    out_timings.write_text(json.dumps(timings, indent=2) + "\n", encoding="utf-8")

    print(f"[ptts-vo] DONE in {total_synth_sec:.1f}s synth time.")
    print(
        f"[ptts-vo] BEFORE (raw stitched): RMS={raw_metrics['rmsDb']:.2f} dBFS | "
        f"Peak={raw_metrics['peakDb']:.2f} dBFS | LUFS={raw_metrics['lufs']:.2f} | Clipped={raw_metrics['clippedSamples']}"
    )
    print(
        f"[ptts-vo] AFTER  (studio DSP)  : RMS={master_metrics['rmsDb']:.2f} dBFS | "
        f"Peak={master_metrics['peakDb']:.2f} dBFS | LUFS={master_metrics['lufs']:.2f} | "
        f"Makeup={dsp_info['gain_db']:+.2f} dB | Clipped={master_metrics['clippedSamples']}"
    )
    print(
        f"[ptts-vo] Act 1 ends at: {act1_end:.2f}s | Total duration: {dur_sec:.2f}s "
        f"({int(np.ceil((dur_sec + 1.5) * 30))} frames @ 30 FPS)"
    )
    print(f"[ptts-vo] Outputs -> {out_wav_48k}, {out_wav_16k}, {out_timings}")

    if args.sync_whisper:
        prep_cmd = [
            "node",
            str(ROOT / "scripts" / "prep-audio.mjs"),
            "--transcribe-only",
            "--model",
            "base.en",
            "--output-audio",
            str(out_wav_48k),
            "--output-16k",
            str(out_wav_16k),
        ]
        if args.output_transcript is not None:
            prep_cmd.extend(["--output-transcript", str(args.output_transcript)])
        if args.output_srt is not None:
            prep_cmd.extend(["--output-srt", str(args.output_srt)])
        print(f"[ptts-vo] Running Whisper sync: {' '.join(prep_cmd)}")
        subprocess.run(prep_cmd, cwd=str(ROOT), check=True)


if __name__ == "__main__":
    main()
