"""Speech-only vocal leveler with zero timestamp drift and zero noise pumping.

Reads:
    assets/opsskill-ai/ep01/voiceover_clean.wav   (never modified)
    src/channels/opsskill-ai/data/ep01_transcript.json
Writes:
    public/opsskill-ai/ep01/voiceover_leveled.wav (exact same duration & sample count)
"""

from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

TARGET_ACTIVE_RMS_DBFS = -13.5
MIN_GAIN_DB = -3.0
MAX_GAIN_DB = 11.0
FRAME_SEC = 0.010
PAD_BEFORE_SEC = 0.120
PAD_AFTER_SEC = 0.220
RAMP_SEC = 0.150
WINDOW_HALF_SEC = 1.0
LIMITER_CEILING_DBFS = -1.5


def merge_intervals(intervals: list[tuple[float, float]], duration: float) -> list[tuple[float, float]]:
    clamped = sorted((max(0.0, s), min(duration, e)) for s, e in intervals if e > s)
    if not clamped:
        return []
    merged: list[tuple[float, float]] = [clamped[0]]
    for s, e in clamped[1:]:
        ps, pe = merged[-1]
        if s <= pe:
            merged[-1] = (ps, max(pe, e))
        else:
            merged.append((s, e))
    return merged


def apply_soft_limiter(audio: np.ndarray, ceiling_db: float = LIMITER_CEILING_DBFS) -> np.ndarray:
    x = np.asarray(audio, dtype=np.float64)
    ceiling = 10.0 ** (ceiling_db / 20.0)
    knee = ceiling * 0.85
    abs_x = np.abs(x)
    over = abs_x > knee
    if np.any(over):
        span = ceiling - knee
        x[over] = np.sign(x[over]) * (knee + span * np.tanh((abs_x[over] - knee) / span))
    return np.clip(x, -ceiling, ceiling).astype(np.float32)


def print_window_stats(label: str, audio: np.ndarray, sr: int) -> None:
    fl = int(0.010 * sr)
    w = 20 * sr
    print(f"--- {label} (20s window p85 speech dBFS) ---")
    p85_vals: list[float] = []
    for i in range(0, audio.size, w):
        seg = audio[i : i + w]
        nf = seg.size // fl
        if nf < 10:
            continue
        r = np.sqrt(np.mean(seg[: nf * fl].reshape(nf, fl) ** 2, axis=1) + 1e-12)
        db = 20.0 * np.log10(np.maximum(r, 1e-6))
        p85 = float(np.percentile(db, 85))
        p85_vals.append(p85)
        if p85 < -14.0 or (i // w) in (0, 4, 11, 12, 13, 19, 20):
            print(f"  {i/sr:5.0f}s-{min(audio.size, i+w)/sr:5.0f}s | p85={p85:5.1f} dBFS")
    if p85_vals:
        print(f"  range: min={min(p85_vals):.1f} dBFS, median={float(np.median(p85_vals)):.1f} dBFS, max={max(p85_vals):.1f} dBFS")


def main() -> int:
    workspace = Path.cwd().resolve()
    in_wav = Path(sys.argv[1]) if len(sys.argv) > 1 else workspace / "assets" / "opsskill-ai" / "ep01" / "voiceover_clean.wav"
    transcript_path = Path(sys.argv[2]) if len(sys.argv) > 2 else workspace / "src" / "channels" / "opsskill-ai" / "data" / "ep01_transcript.json"
    out_wav = Path(sys.argv[3]) if len(sys.argv) > 3 else workspace / "public" / "opsskill-ai" / "ep01" / "voiceover_leveled.wav"

    if not in_wav.is_file():
        raise FileNotFoundError(f"Missing input WAV: {in_wav}")
    if not transcript_path.is_file():
        raise FileNotFoundError(f"Missing transcript JSON: {transcript_path}")

    audio, sr = sf.read(str(in_wav), dtype="float32", always_2d=False)
    if audio.ndim != 1:
        audio = audio.mean(axis=1).astype(np.float32)
    n_samples = int(audio.size)
    duration = float(n_samples) / float(sr)

    transcript = json.loads(transcript_path.read_text(encoding="utf-8"))
    words = transcript.get("words") or []
    word_intervals = [
        (float(w["start"]) - PAD_BEFORE_SEC, float(w["end"]) + PAD_AFTER_SEC)
        for w in words
        if float(w["end"]) > float(w["start"])
    ]
    speech_regions = merge_intervals(word_intervals, duration)

    # Frame-level energy mask (10 ms)
    fl = max(1, int(round(FRAME_SEC * sr)))
    n_frames = n_samples // fl
    trimmed = audio[: n_frames * fl].reshape(n_frames, fl)
    frame_pow = np.mean(trimmed.astype(np.float64) ** 2, axis=1)
    frame_db = 10.0 * np.log10(np.maximum(frame_pow, 1e-12))

    transcript_mask = np.zeros(n_frames, dtype=bool)
    for s, e in speech_regions:
        f0 = max(0, int(math.floor(s / FRAME_SEC)))
        f1 = min(n_frames, int(math.ceil(e / FRAME_SEC)))
        transcript_mask[f0:f1] = True

    active_mask = transcript_mask & (frame_db > -38.0)

    # Compute smooth per-frame target gain (only during speech regions; 0 dB in pauses!)
    gain_db_frames = np.zeros(n_frames, dtype=np.float64)
    half_win_f = max(1, int(round(WINDOW_HALF_SEC / FRAME_SEC)))
    ramp_f = max(1, int(round(RAMP_SEC / FRAME_SEC)))

    for s, e in speech_regions:
        f0 = max(0, int(math.floor(s / FRAME_SEC)))
        f1 = min(n_frames, int(math.ceil(e / FRAME_SEC)))
        if f1 <= f0:
            continue
        reg_active = active_mask[f0:f1]
        if not np.any(reg_active):
            continue
        # Local 2.0s speech-only sliding window RMS for every frame in this region
        reg_gain = np.zeros(f1 - f0, dtype=np.float64)
        for idx in range(f0, f1):
            w0 = max(f0, idx - half_win_f)
            w1 = min(f1, idx + half_win_f)
            sel = frame_pow[w0:w1][active_mask[w0:w1]]
            if sel.size < 3:
                sel = frame_pow[f0:f1][reg_active]
            local_rms_db = 10.0 * math.log10(max(float(np.mean(sel)), 1e-12))
            target_g = TARGET_ACTIVE_RMS_DBFS - local_rms_db
            reg_gain[idx - f0] = max(MIN_GAIN_DB, min(MAX_GAIN_DB, target_g))
        gain_db_frames[f0:f1] = reg_gain

    # Smooth gain curve with a 150 ms raised-cosine kernel so transitions are invisible
    win_len = ramp_f * 2 + 1
    hann = np.hanning(win_len)
    hann /= np.sum(hann)
    smoothed_db = np.convolve(gain_db_frames, hann, mode="same")
    # Ensure non-speech silence frames stay tapered cleanly near 0 dB (zero room-tone pumping)
    fade_mask = np.convolve(transcript_mask.astype(np.float64), hann, mode="same")
    smoothed_db = smoothed_db * np.clip(fade_mask, 0.0, 1.0)

    # Upsample per-frame dB curve linearly to sample resolution
    frame_centers = (np.arange(n_frames, dtype=np.float64) + 0.5) * fl
    sample_idx = np.arange(n_samples, dtype=np.float64)
    sample_gain_db = np.interp(sample_idx, frame_centers, smoothed_db)
    sample_gain = (10.0 ** (sample_gain_db / 20.0)).astype(np.float32)

    leveled = apply_soft_limiter(audio * sample_gain, ceiling_db=LIMITER_CEILING_DBFS)
    if leveled.size != n_samples:
        raise RuntimeError(f"Sample count drift detected: {leveled.size} != {n_samples}")

    print_window_stats("BEFORE leveling", audio, sr)
    print_window_stats("AFTER  leveling", leveled, sr)

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    tmp = out_wav.with_name(f"{out_wav.stem}.tmp.{os.getpid()}{out_wav.suffix}")
    try:
        sf.write(str(tmp), leveled, sr, subtype="PCM_16")
        os.replace(tmp, out_wav)
    finally:
        if tmp.exists():
            tmp.unlink(missing_ok=True)

    print(f"[leveler] PASS: {out_wav} ({duration:.3f}s, {n_samples} samples, exact sync preserved)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
