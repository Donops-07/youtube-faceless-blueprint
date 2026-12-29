"""Local, zero-cloud voiceover cleanup pipeline for money-math-studio.

Usage:
    python clean_voice.py                                    # Auto-detect ./assets/voiceover.{wav,mp3,m4a}
    python clean_voice.py --channel opsskill-ai --episode ep01
    python clean_voice.py --input path.m4a                   # Specify an explicit input file
    python clean_voice.py --model base                       # Override Whisper model (tiny/base/small/medium)
    python clean_voice.py --self-test                        # Verify pipeline end-to-end in a temp directory

The original recording is NEVER modified, overwritten, or deleted.
"""

from __future__ import annotations

import argparse
import ctypes
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import warnings
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

SAMPLE_RATE = 48_000
TARGET_LOUDNORM = "loudnorm=I=-14:TP=-1.5:LRA=11"
AUTO_INPUT_CANDIDATES = ("voiceover.wav", "voiceover.mp3", "voiceover.m4a")
SAFE_SLUG_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]*$")

FILLER_WORDS = frozenset({"um", "uh", "uhm", "erm", "er", "ah", "hmm"})
REVIEW_SINGLE_WORDS = frozenset({"like", "so", "actually", "basically"})
REVIEW_BIGRAMS = frozenset({("you", "know")})

MAX_STUTTER_GAP_SEC = 0.35
FILLER_CUT_INSET_SEC = 0.025
KEEP_WORD_GUARD_SEC = 0.015

PAUSE_MIN_TRIGGER_SEC = 0.45
PAUSE_TARGET_KEEP_SEC = 0.18
PAUSE_EDGE_GUARD_SEC = 0.040
SILENCE_FRAME_SEC = 0.010
SILENCE_THRESHOLD_DBFS = -40.0

CROSSFADE_SEC = 0.018  # 18 ms raised-cosine crossfade (within 15-20 ms spec)
PREVIEW_DURATION_SEC = 30.0
SRT_MAX_CHARS = 42


@dataclass(frozen=True)
class FfmpegInfo:
    path: str
    source: str
    filters: frozenset[str]


@dataclass(frozen=True)
class WordToken:
    raw: str
    norm: str
    start: float
    end: float


@dataclass(frozen=True)
class CutRecord:
    kind: str  # "filler" | "stutter"
    word: str
    start: float
    end: float
    reason: str


@dataclass(frozen=True)
class ReviewFlag:
    phrase: str
    start: float
    end: float


def normalize_word(text: str) -> str:
    return re.sub(r"[^a-z0-9']+", "", text.strip().lower()).strip("'")


def format_timestamp(seconds: float) -> str:
    s = max(0.0, seconds)
    mins = int(s // 60)
    secs = s - mins * 60
    return f"{mins:02d}:{secs:05.2f}"


def format_srt_timestamp(seconds: float) -> str:
    total_ms = max(0, int(round(seconds * 1000)))
    hours, rem = divmod(total_ms, 3_600_000)
    minutes, rem = divmod(rem, 60_000)
    secs, millis = divmod(rem, 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"


def get_free_ram_mb() -> int | None:
    if sys.platform == "win32":
        class MemoryStatusEx(ctypes.Structure):
            _fields_ = [
                ("dwLength", ctypes.c_ulong),
                ("dwMemoryLoad", ctypes.c_ulong),
                ("ullTotalPhys", ctypes.c_ulonglong),
                ("ullAvailPhys", ctypes.c_ulonglong),
                ("ullTotalPageFile", ctypes.c_ulonglong),
                ("ullAvailPageFile", ctypes.c_ulonglong),
                ("ullTotalVirtual", ctypes.c_ulonglong),
                ("ullAvailVirtual", ctypes.c_ulonglong),
                ("sullAvailExtendedVirtual", ctypes.c_ulonglong),
            ]

        stat = MemoryStatusEx()
        stat.dwLength = ctypes.sizeof(MemoryStatusEx)
        if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(stat)):
            return int(stat.ullAvailPhys // (1024 * 1024))
    return None


def select_whisper_model(override: str | None) -> str:
    if override:
        return override
    free_mb = get_free_ram_mb()
    if free_mb is not None and free_mb < 2500:
        print(f"[whisper] Free RAM is {free_mb} MB (<2500 MB); selecting 'base' int8 model.")
        return "base"
    print(f"[whisper] Free RAM is {free_mb if free_mb is not None else 'unknown'} MB; selecting 'small' int8 model.")
    return "small"


def probe_ffmpeg_filters(ffmpeg_path: str) -> frozenset[str]:
    proc = subprocess.run(
        [ffmpeg_path, "-hide_banner", "-filters"],
        capture_output=True,
        text=True,
        check=True,
        timeout=15,
    )
    filters: set[str] = set()
    for line in proc.stdout.splitlines():
        parts = line.strip().split()
        if len(parts) >= 2 and re.fullmatch(r"[A-Za-z0-9_]+", parts[1]):
            filters.add(parts[1])
    return frozenset(filters)


def locate_ffmpeg(workspace: Path) -> FfmpegInfo:
    candidates: list[tuple[str, str]] = []

    on_path = shutil.which("ffmpeg")
    if on_path:
        candidates.append((on_path, "PATH"))

    if sys.platform == "win32":
        local_app_data = os.environ.get("LOCALAPPDATA")
        if local_app_data:
            winget_link = Path(local_app_data) / "Microsoft" / "WinGet" / "Links" / "ffmpeg.exe"
            if winget_link.is_file():
                candidates.append((str(winget_link), "WinGet Links"))

    remotion_dir = workspace / "node_modules" / "@remotion"
    if remotion_dir.is_dir():
        exe_name = "ffmpeg.exe" if sys.platform == "win32" else "ffmpeg"
        for child in remotion_dir.iterdir():
            if child.is_dir() and child.name.startswith("compositor-"):
                candidate = child / exe_name
                if candidate.is_file():
                    candidates.append((str(candidate), f"@remotion/{child.name}"))

    for bin_path, source in candidates:
        try:
            subprocess.run([bin_path, "-version"], capture_output=True, check=True, timeout=10)
            filters = probe_ffmpeg_filters(bin_path)
            return FfmpegInfo(path=bin_path, source=source, filters=filters)
        except Exception:
            continue

    raise RuntimeError(
        "FFmpeg not found on PATH, WinGet Links, or node_modules/@remotion/compositor-*."
    )


def detect_input_audio(assets_dir: Path, explicit_input: str | None) -> Path:
    if explicit_input:
        path = Path(explicit_input).resolve()
        if not path.is_file():
            raise FileNotFoundError(f"Input file not found: {path}")
        return path

    for name in AUTO_INPUT_CANDIDATES:
        candidate = assets_dir / name
        if candidate.is_file():
            return candidate.resolve()

    expected = ", ".join(str(assets_dir / n) for n in AUTO_INPUT_CANDIDATES)
    raise FileNotFoundError(
        f"No raw voiceover found in {assets_dir}. Expected one of: {expected}\n"
        "Place your recording there (never overwritten) and re-run, or pass --input <file>."
    )


def atomic_write_wav(path: Path, audio, sr: int = SAMPLE_RATE, subtype: str = "PCM_16") -> None:
    import numpy as np
    import soundfile as sf

    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_name(f"{path.stem}.tmp.{os.getpid()}{path.suffix}")
    try:
        arr = np.asarray(audio, dtype=np.float32)
        if arr.size == 0 or not np.all(np.isfinite(arr)):
            raise ValueError(f"Refusing to write empty or non-finite audio buffer to {path}")
        sf.write(str(tmp_path), arr, sr, subtype=subtype)
        os.replace(tmp_path, path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)


def run_ffmpeg(ffmpeg: FfmpegInfo, args: list[str], timeout: int = 300) -> None:
    cmd = [ffmpeg.path, "-y", "-hide_banner", "-loglevel", "error", *args]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg failed ({proc.returncode}): {proc.stderr.strip()}")


def stage1_standardize_working_copy(ffmpeg: FfmpegInfo, input_path: Path, working_raw_path: Path) -> tuple[object, float]:
    import soundfile as sf

    working_raw_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_wav = working_raw_path.with_name(f"{working_raw_path.stem}.tmp.{os.getpid()}.wav")
    try:
        run_ffmpeg(
            ffmpeg,
            [
                "-i",
                str(input_path),
                "-vn",
                "-ac",
                "1",
                "-ar",
                str(SAMPLE_RATE),
                "-c:a",
                "pcm_s24le",
                str(tmp_wav),
            ],
        )
        if not tmp_wav.is_file() or tmp_wav.stat().st_size < 1000:
            raise RuntimeError("Decoded working WAV is missing or unexpectedly small.")
        os.replace(tmp_wav, working_raw_path)
    finally:
        if tmp_wav.exists():
            tmp_wav.unlink(missing_ok=True)

    audio, sr = sf.read(str(working_raw_path), dtype="float32", always_2d=False)
    if sr != SAMPLE_RATE or audio.ndim != 1 or audio.size == 0:
        raise RuntimeError(f"Unexpected working WAV format: sr={sr}, shape={audio.shape}")
    duration_sec = float(audio.size) / float(sr)
    print(f"[stage 1] Working copy ready: {working_raw_path} ({duration_sec:.2f}s, {sr} Hz mono 24-bit)")
    return audio, duration_sec


def merge_float_intervals(intervals: list[tuple[float, float]], duration_sec: float) -> list[tuple[float, float]]:
    clamped = sorted(
        (max(0.0, s), min(duration_sec, e)) for s, e in intervals if e > s and duration_sec > 0.0
    )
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


def detect_speech_intervals(audio, words_raw: Iterable[dict], sr: int = SAMPLE_RATE) -> list[tuple[float, float]]:
    import numpy as np

    duration_sec = float(audio.size) / float(sr)
    word_intervals = [
        (float(w["start"]), float(w["end"]))
        for w in words_raw
        if float(w["end"]) > float(w["start"])
    ]
    if word_intervals:
        return merge_float_intervals(word_intervals, duration_sec)

    # Fallback when Whisper finds zero words (e.g., synthetic tone self-test)
    frame_len = max(1, int(sr * SILENCE_FRAME_SEC))
    n_frames = int(audio.size) // frame_len
    if n_frames == 0:
        return []
    trimmed = audio[: n_frames * frame_len].reshape(n_frames, frame_len)
    rms = np.sqrt(np.mean(trimmed * trimmed, axis=1) + 1e-12)
    rms_db = 20.0 * np.log10(np.maximum(rms, 1e-6))
    p10_db = float(np.percentile(rms_db, 10))
    p90_db = float(np.percentile(rms_db, 90))
    thresh_db = min(-28.0, max(-44.0, p10_db + 6.0)) if (p90_db - p10_db >= 14.0) else SILENCE_THRESHOLD_DBFS
    active = rms_db >= thresh_db

    intervals: list[tuple[float, float]] = []
    idx = 0
    while idx < n_frames:
        if not active[idx]:
            idx += 1
            continue
        start_f = idx
        while idx < n_frames and active[idx]:
            idx += 1
        intervals.append((start_f * SILENCE_FRAME_SEC, idx * SILENCE_FRAME_SEC))
    return merge_float_intervals(intervals, duration_sec)


def _compute_nonspeech_mask(
    n_frames: int,
    speech_intervals: list[tuple[float, float]],
    pad_before_sec: float = 0.100,
    pad_after_sec: float = 0.220,
):
    import numpy as np

    mask = np.ones(n_frames, dtype=bool)
    for start_s, end_s in speech_intervals:
        f0 = max(0, int(math.floor((start_s - pad_before_sec) / SILENCE_FRAME_SEC)))
        f1 = min(n_frames, int(math.ceil((end_s + pad_after_sec) / SILENCE_FRAME_SEC)))
        mask[f0:f1] = False
    return mask


def measure_nonspeech_noise_floor_dbfs(
    audio, speech_intervals: list[tuple[float, float]], sr: int = SAMPLE_RATE
) -> float:
    import numpy as np

    frame_len = max(1, int(sr * SILENCE_FRAME_SEC))
    n_frames = int(audio.size) // frame_len
    if n_frames == 0:
        return -90.0
    frames = np.asarray(audio[: n_frames * frame_len], dtype=np.float32).reshape(n_frames, frame_len)
    rms = np.sqrt(np.mean(frames * frames, axis=1) + 1e-12)
    rms_db = 20.0 * np.log10(np.maximum(rms, 1e-6))

    nonspeech_mask = _compute_nonspeech_mask(n_frames, speech_intervals, 0.100, 0.220)
    candidate_db = rms_db[nonspeech_mask & (rms_db > -90.0)]
    if candidate_db.size < 5:
        valid = rms_db[rms_db > -90.0]
        if valid.size == 0:
            return -90.0
        return float(np.percentile(valid, 10))
    return float(np.median(candidate_db))


def measure_speech_p90_dbfs(audio, sr: int = SAMPLE_RATE) -> float:
    import numpy as np

    frame_len = max(1, int(sr * SILENCE_FRAME_SEC))
    n_frames = int(audio.size) // frame_len
    if n_frames == 0:
        return -90.0
    frames = np.asarray(audio[: n_frames * frame_len], dtype=np.float32).reshape(n_frames, frame_len)
    rms = np.sqrt(np.mean(frames * frames, axis=1) + 1e-12)
    rms_db = 20.0 * np.log10(np.maximum(rms, 1e-6))
    return float(np.percentile(rms_db, 90))


def extract_room_noise_profile(
    audio, speech_intervals: list[tuple[float, float]], sr: int = SAMPLE_RATE
):
    import numpy as np

    frame_len = max(1, int(sr * SILENCE_FRAME_SEC))
    n_frames = int(audio.size) // frame_len
    if n_frames == 0:
        return None, -90.0
    frames = np.asarray(audio[: n_frames * frame_len], dtype=np.float32).reshape(n_frames, frame_len)
    rms = np.sqrt(np.mean(frames * frames, axis=1) + 1e-12)
    rms_db = 20.0 * np.log10(np.maximum(rms, 1e-6))

    min_frames = int(round(0.5 / SILENCE_FRAME_SEC))
    max_frames = int(round(2.0 / SILENCE_FRAME_SEC))
    fallback_frames = int(round(0.75 / SILENCE_FRAME_SEC))

    nonspeech_mask = _compute_nonspeech_mask(n_frames, speech_intervals, 0.100, 0.220)
    nonspeech_indices = np.flatnonzero(nonspeech_mask & (rms_db > -90.0))

    if nonspeech_indices.size >= min_frames:
        ns_db = rms_db[nonspeech_indices]
        low_db = float(np.percentile(ns_db, 40))
        high_db = float(np.percentile(ns_db, 85))
        median_db = float(np.median(ns_db))
        band_indices = nonspeech_indices[(ns_db >= low_db) & (ns_db <= high_db)]
        if band_indices.size < min_frames:
            band_indices = nonspeech_indices
        # Pick frames closest to the representative non-speech median RMS (steady room tone)
        order = np.argsort(np.abs(rms_db[band_indices] - median_db))
        chosen = band_indices[order[:max_frames]]
        chosen.sort()
    else:
        valid_indices = np.flatnonzero(rms_db > -90.0)
        if valid_indices.size == 0:
            return None, -90.0
        order = np.argsort(rms_db[valid_indices])
        chosen = valid_indices[order[: min(fallback_frames, valid_indices.size)]]
        chosen.sort()

    noise_clip = frames[chosen].reshape(-1).astype(np.float32)
    profile_db = float(np.median(rms_db[chosen]))
    return noise_clip, profile_db


def stage2_denoise(
    ffmpeg: FfmpegInfo,
    audio,
    speech_intervals: list[tuple[float, float]],
    tmp_dir: Path,
) -> tuple[object, str]:
    import numpy as np
    import soundfile as sf

    # Best-effort DeepFilterNet on CPU (skipped automatically when not installed)
    try:
        import torch  # type: ignore
        from df.enhance import enhance, init_df  # type: ignore

        model, df_state, _ = init_df()
        tensor = torch.from_numpy(np.asarray(audio, dtype=np.float32)).unsqueeze(0)
        enhanced = enhance(model, df_state, tensor, atten_lim_db=12.0)
        denoised = enhanced.squeeze(0).detach().cpu().numpy().astype(np.float32)
        if denoised.size != audio.size or not np.all(np.isfinite(denoised)):
            raise RuntimeError("DeepFilterNet returned invalid output shape or NaN values.")
        print("[stage 3] Denoiser used: DeepFilterNet (CPU, atten_lim_db=12)")
        return denoised, "DeepFilterNet (CPU, atten_lim_db=12)"
    except Exception as exc:
        print(f"[stage 3] DeepFilterNet unavailable ({exc.__class__.__name__}: {exc}); using room-noise profile noisereduce.")

    import noisereduce as nr

    raw_f32 = np.asarray(audio, dtype=np.float32)
    y_noise, profile_db = extract_room_noise_profile(raw_f32, speech_intervals, SAMPLE_RATE)

    if y_noise is not None and y_noise.size > 0:
        noise_sec = float(y_noise.size) / float(SAMPLE_RATE)
        print(
            f"[stage 3] Extracted {noise_sec:.2f}s representative room-noise profile "
            f"(p40-p85 band, median={profile_db:.1f} dBFS)."
        )
        denoised = nr.reduce_noise(
            y=raw_f32,
            y_noise=y_noise,
            sr=SAMPLE_RATE,
            stationary=True,
            prop_decrease=0.88,
            n_fft=2048,
        ).astype(np.float32)
        label = (
            f"noisereduce (room-noise profile {noise_sec:.2f}s @ {profile_db:.1f} dBFS, "
            "stationary=True, prop_decrease=0.88)"
        )
    else:
        print("[stage 3] Insufficient non-speech frames for y_noise profile; using stationary blind pass.")
        denoised = nr.reduce_noise(
            y=raw_f32,
            sr=SAMPLE_RATE,
            stationary=True,
            prop_decrease=0.80,
            n_fft=2048,
        ).astype(np.float32)
        label = "noisereduce (stationary=True, prop_decrease=0.80)"

    if not np.all(np.isfinite(denoised)):
        raise RuntimeError("noisereduce stationary pass produced non-finite samples.")

    residual_floor_db = measure_nonspeech_noise_floor_dbfs(denoised, speech_intervals, SAMPLE_RATE)
    print(f"[stage 3] Residual non-speech noise floor after stationary pass: {residual_floor_db:.1f} dBFS")
    if residual_floor_db > -58.0:
        denoised = nr.reduce_noise(
            y=denoised,
            sr=SAMPLE_RATE,
            stationary=False,
            prop_decrease=0.25,
            time_constant_s=1.5,
            n_fft=2048,
        ).astype(np.float32)
        if not np.all(np.isfinite(denoised)):
            raise RuntimeError("noisereduce non-stationary pass produced non-finite samples.")
        residual_floor_2_db = measure_nonspeech_noise_floor_dbfs(denoised, speech_intervals, SAMPLE_RATE)
        print(
            f"[stage 3] Residual non-speech noise floor after light non-stationary pass: "
            f"{residual_floor_2_db:.1f} dBFS"
        )
        label += " + light non-stationary (prop_decrease=0.25)"

    if "afftdn" in ffmpeg.filters:
        nr_wav = tmp_dir / "nr_pre_afftdn.wav"
        afftdn_wav = tmp_dir / "nr_afftdn.wav"
        atomic_write_wav(nr_wav, denoised, SAMPLE_RATE, subtype="PCM_24")
        run_ffmpeg(
            ffmpeg,
            ["-i", str(nr_wav), "-af", "afftdn=nf=-25", "-ac", "1", "-ar", str(SAMPLE_RATE), "-c:a", "pcm_s24le", str(afftdn_wav)],
        )
        denoised, _ = sf.read(str(afftdn_wav), dtype="float32", always_2d=False)
        label += " + FFmpeg afftdn=nf=-25"

    print(f"[stage 3] Denoiser used: {label}")
    return denoised, label


def apply_soft_noise_gate(
    audio,
    speech_intervals: list[tuple[float, float]],
    sr: int = SAMPLE_RATE,
    pad_before_sec: float = 0.100,
    pad_after_sec: float = 0.220,
    attenuation_db: float = -20.0,
    fade_in_sec: float = 0.040,
    fade_out_sec: float = 0.120,
):
    import numpy as np

    x = np.asarray(audio, dtype=np.float32)
    n_samples = int(x.size)
    if n_samples == 0 or not speech_intervals:
        return x

    duration_sec = float(n_samples) / float(sr)
    padded = merge_float_intervals(
        [(s - pad_before_sec, e + pad_after_sec) for s, e in speech_intervals],
        duration_sec,
    )

    floor_gain = float(10.0 ** (attenuation_db / 20.0))
    env = np.full(n_samples, floor_gain, dtype=np.float32)
    fade_in_n = max(1, int(round(fade_in_sec * sr)))
    fade_out_n = max(1, int(round(fade_out_sec * sr)))

    for start_s, end_s in padded:
        s0 = max(0, int(round(start_s * sr)))
        e0 = min(n_samples, int(round(end_s * sr)))
        if e0 <= s0:
            continue
        env[s0:e0] = 1.0

        fi_start = max(0, s0 - fade_in_n)
        fi_len = s0 - fi_start
        if fi_len > 0:
            t = np.linspace(0.0, math.pi, fi_len, dtype=np.float32)
            ramp_in = floor_gain + (1.0 - floor_gain) * 0.5 * (1.0 - np.cos(t))
            env[fi_start:s0] = np.maximum(env[fi_start:s0], ramp_in)

        fo_end = min(n_samples, e0 + fade_out_n)
        fo_len = fo_end - e0
        if fo_len > 0:
            t = np.linspace(0.0, math.pi, fo_len, dtype=np.float32)
            ramp_out = floor_gain + (1.0 - floor_gain) * 0.5 * (1.0 + np.cos(t))
            env[e0:fo_end] = np.maximum(env[e0:fo_end], ramp_out)

    print(
        f"[stage 4] Soft noise gate applied ({len(padded)} speech regions, "
        f"pad=-{int(pad_before_sec*1000)}/+{int(pad_after_sec*1000)}ms, "
        f"atten={attenuation_db:.0f} dB, fade={int(fade_in_sec*1000)}/{int(fade_out_sec*1000)}ms)"
    )
    return (x * env).astype(np.float32)


def rbj_peaking_sos(freq_hz: float, gain_db: float, q: float, sr: int = SAMPLE_RATE):
    import numpy as np

    a_amp = 10.0 ** (gain_db / 40.0)
    w0 = 2.0 * math.pi * freq_hz / float(sr)
    alpha = math.sin(w0) / (2.0 * q)
    cos_w0 = math.cos(w0)

    b0 = 1.0 + alpha * a_amp
    b1 = -2.0 * cos_w0
    b2 = 1.0 - alpha * a_amp
    a0 = 1.0 + alpha / a_amp
    a1 = -2.0 * cos_w0
    a2 = 1.0 - alpha / a_amp

    return np.array([[b0 / a0, b1 / a0, b2 / a0, 1.0, a1 / a0, a2 / a0]], dtype=np.float64)


def apply_soft_limiter(audio, ceiling_db: float = -1.5):
    import numpy as np

    x = np.asarray(audio, dtype=np.float64)
    ceiling = 10.0 ** (ceiling_db / 20.0)
    knee_start = ceiling * 0.85
    abs_x = np.abs(x)
    over_lim = abs_x > knee_start
    if np.any(over_lim):
        span = ceiling - knee_start
        excess = (abs_x[over_lim] - knee_start) / span
        limited = knee_start + span * np.tanh(excess)
        x[over_lim] = np.sign(x[over_lim]) * limited
    return np.clip(x, -ceiling, ceiling).astype(np.float32)


def apply_python_vocal_chain(audio, sr: int = SAMPLE_RATE):
    import numpy as np
    from scipy.signal import butter, sosfilt, sosfiltfilt

    x = np.asarray(audio, dtype=np.float64)

    # 1. Anti-hiss band-limit: highpass 95 Hz + lowpass 10,500 Hz
    hp_sos = butter(2, 95.0, btype="highpass", fs=float(sr), output="sos")
    lp_sos = butter(2, 10500.0, btype="lowpass", fs=float(sr), output="sos")
    if x.size > 64:
        x = sosfiltfilt(hp_sos, x)
        x = sosfiltfilt(lp_sos, x)
    else:
        x = sosfilt(hp_sos, x)
        x = sosfilt(lp_sos, x)

    # 2. Anti-hiss voiceover EQ chain
    for freq_hz, gain_db, q in (
        (180.0, 1.0, 1.2),    # subtle warmth
        (350.0, -2.5, 1.5),   # low-mid mud cut
        (3500.0, 1.0, 1.5),   # gentle presence (no hiss amplification)
    ):
        x = sosfilt(rbj_peaking_sos(freq_hz, gain_db, q, sr), x)

    # 3. Gentler soft-knee RMS compressor (2.0:1, -20 dBFS, 0 dB makeup)
    frame_len = max(1, int(sr * 0.010))
    hop_sq = x * x
    kernel = np.ones(frame_len, dtype=np.float64) / float(frame_len)
    rms = np.sqrt(np.convolve(hop_sq, kernel, mode="same") + 1e-12)
    level_db = 20.0 * np.log10(np.maximum(rms, 1e-6))

    threshold_db = -20.0
    ratio = 2.0
    knee_db = 6.0
    half_knee = knee_db / 2.0

    over = level_db - threshold_db
    gr_db = np.zeros_like(level_db)
    in_knee = (over > -half_knee) & (over < half_knee)
    above = over >= half_knee
    slope = 1.0 - 1.0 / ratio
    gr_db[in_knee] = slope * ((over[in_knee] + half_knee) ** 2) / (2.0 * knee_db)
    gr_db[above] = slope * over[above]

    smooth_len = max(1, int(sr * 0.045))
    if x.size > smooth_len:
        smooth_win = np.hanning(smooth_len)
        smooth_win /= np.sum(smooth_win)
        gr_db = np.convolve(gr_db, smooth_win, mode="same")

    comp_gain = 10.0 ** (-gr_db / 20.0)
    x = x * comp_gain

    # 4. Soft peak limiter at -1.5 dBFS
    return apply_soft_limiter(x, ceiling_db=-1.5)


def _extract_last_json_object(text: str) -> dict | None:
    end = text.rfind("}")
    while end != -1:
        start = text.rfind("{", 0, end)
        while start != -1:
            candidate = text[start : end + 1]
            try:
                parsed = json.loads(candidate)
                if isinstance(parsed, dict) and ("input_i" in parsed or "normalization_type" in parsed):
                    return parsed
            except json.JSONDecodeError:
                pass
            start = text.rfind("{", 0, start)
        end = text.rfind("}", 0, end)
    return None


def apply_loudnorm_linear(ffmpeg: FfmpegInfo, audio, tmp_dir: Path, tag: str) -> tuple[object, str]:
    import numpy as np
    import soundfile as sf

    in_wav = tmp_dir / f"{tag}_pre_ln.wav"
    out_wav = tmp_dir / f"{tag}_post_ln.wav"
    atomic_write_wav(in_wav, audio, SAMPLE_RATE, subtype="PCM_24")

    measured_i: float | None = None
    if "loudnorm" in ffmpeg.filters:
        try:
            # Pass 1: measure integrated loudness without modifying audio
            p1 = subprocess.run(
                [
                    ffmpeg.path,
                    "-y",
                    "-hide_banner",
                    "-i",
                    str(in_wav),
                    "-af",
                    f"{TARGET_LOUDNORM}:print_format=json",
                    "-f",
                    "null",
                    "-",
                ],
                capture_output=True,
                text=True,
                timeout=300,
            )
            stats1 = _extract_last_json_object(p1.stderr) if p1.returncode == 0 else None
            if stats1 is not None:
                raw_i = float(stats1.get("input_i", "-inf"))
                raw_tp = float(stats1.get("input_tp", "-inf"))
                raw_lra = float(stats1.get("input_lra", "0"))
                raw_thresh = float(stats1.get("input_thresh", "-inf"))
                raw_offset = float(stats1.get("target_offset", "0"))
                if all(math.isfinite(v) for v in (raw_i, raw_tp, raw_lra, raw_thresh, raw_offset)):
                    measured_i = raw_i
                    # Pass 2: apply fixed linear gain (no dynamic pumping)
                    ln_pass2 = (
                        f"{TARGET_LOUDNORM}"
                        f":measured_I={raw_i:.2f}"
                        f":measured_TP={raw_tp:.2f}"
                        f":measured_LRA={raw_lra:.2f}"
                        f":measured_thresh={raw_thresh:.2f}"
                        f":offset={raw_offset:.2f}"
                        f":linear=true:print_format=json"
                    )
                    p2 = subprocess.run(
                        [
                            ffmpeg.path,
                            "-y",
                            "-hide_banner",
                            "-i",
                            str(in_wav),
                            "-af",
                            ln_pass2,
                            "-ac",
                            "1",
                            "-ar",
                            str(SAMPLE_RATE),
                            "-c:a",
                            "pcm_s24le",
                            str(out_wav),
                        ],
                        capture_output=True,
                        text=True,
                        timeout=300,
                    )
                    stats2 = _extract_last_json_object(p2.stderr) if p2.returncode == 0 else None
                    norm_type = str(stats2.get("normalization_type", "")).lower() if stats2 else ""
                    if norm_type == "linear" and out_wav.is_file():
                        normalized, _ = sf.read(str(out_wav), dtype="float32", always_2d=False)
                        print(
                            f"[stage 7] Loudness: FFmpeg two-pass loudnorm (linear=true, "
                            f"input={raw_i:.1f} -> target=-14.0 LUFS)"
                        )
                        return normalized, "FFmpeg two-pass loudnorm (linear=true)"
                    print(
                        f"[stage 7] FFmpeg loudnorm fell back to '{norm_type or 'error'}'; "
                        "using fixed linear Python gain instead of dynamic pumping."
                    )
        except Exception as exc:
            print(f"[stage 7] FFmpeg two-pass loudnorm error ({exc}); using fixed linear Python gain.")

    # Fixed linear Python gain fallback to -14 LUFS + -1.5 dBFS soft limiter (zero dynamic pumping)
    x = np.asarray(audio, dtype=np.float64)
    if measured_i is not None and math.isfinite(measured_i):
        gain_db = max(-12.0, min(24.0, -14.0 - measured_i))
    else:
        rms = float(np.sqrt(np.mean(x * x) + 1e-12))
        est_db = 20.0 * math.log10(max(rms, 1e-6))
        gain_db = max(-12.0, min(24.0, -14.0 - est_db))

    scaled = x * (10.0 ** (gain_db / 20.0))
    limited = apply_soft_limiter(scaled, ceiling_db=-1.5)
    print(f"[stage 7] Loudness: Python fixed linear gain ({gain_db:+.1f} dB) + -1.5 dBFS soft limiter")
    return limited, f"Python fixed linear gain ({gain_db:+.1f} dB) + -1.5 dBFS soft limiter"


def stage3_vocal_chain(ffmpeg: FfmpegInfo, gated_audio, tmp_dir: Path) -> tuple[object, str]:
    import soundfile as sf

    full_ff_filters = {"highpass", "lowpass", "equalizer", "acompressor", "alimiter"}
    if full_ff_filters.issubset(ffmpeg.filters):
        in_wav = tmp_dir / "vc_in.wav"
        out_wav = tmp_dir / "vc_out.wav"
        atomic_write_wav(in_wav, gated_audio, SAMPLE_RATE, subtype="PCM_24")
        chain = ",".join(
            [
                "highpass=f=95",
                "lowpass=f=10500",
                "equalizer=f=180:t=q:w=1.2:g=1.0",
                "equalizer=f=350:t=q:w=1.5:g=-2.5",
                "equalizer=f=3500:t=q:w=1.5:g=1.0",
                "acompressor=threshold=-20dB:ratio=2.0:attack=15:release=140:knee=6:makeup=0",
                "alimiter=limit=-1.5dB:attack=5:release=60",
            ]
        )
        run_ffmpeg(
            ffmpeg,
            ["-i", str(in_wav), "-af", chain, "-ac", "1", "-ar", str(SAMPLE_RATE), "-c:a", "pcm_s24le", str(out_wav)],
        )
        processed, _ = sf.read(str(out_wav), dtype="float32", always_2d=False)
        backend = "FFmpeg anti-hiss vocal chain (HP 95 / LP 10.5k / 2.0:1 comp)"
    else:
        processed = apply_python_vocal_chain(gated_audio, SAMPLE_RATE)
        backend = "Python scipy anti-hiss vocal chain (HP 95 / LP 10.5k / 2.0:1 comp)"

    print(f"[stage 5] Vocal chain complete: {backend}")
    return processed, backend


def transcribe_with_faster_whisper(
    audio_48k, model_name: str, cached_model=None
) -> tuple[object, dict]:
    import numpy as np
    from faster_whisper import WhisperModel
    from scipy.signal import resample_poly

    # Resample 48 kHz -> 16 kHz in memory and pass a float32 array directly so
    # faster-whisper bypasses PyAV (av>=19 removed metadata_errors in av.open).
    audio_16k = resample_poly(np.asarray(audio_48k, dtype=np.float32), 1, 3).astype(np.float32)

    model = cached_model or WhisperModel(model_name, device="cpu", compute_type="int8")
    segments_iter, info = model.transcribe(
        audio_16k,
        language="en",
        word_timestamps=True,
        vad_filter=True,
        beam_size=5,
    )

    segments_out: list[dict] = []
    words_out: list[dict] = []
    for seg in segments_iter:
        seg_words: list[dict] = []
        for w in seg.words or []:
            w_item = {
                "word": w.word.strip(),
                "start": round(float(w.start), 3),
                "end": round(float(w.end), 3),
                "probability": round(float(w.probability), 4),
            }
            seg_words.append(w_item)
            words_out.append(w_item)
        segments_out.append(
            {
                "id": int(seg.id),
                "start": round(float(seg.start), 3),
                "end": round(float(seg.end), 3),
                "text": seg.text.strip(),
                "words": seg_words,
            }
        )

    transcript = {
        "language": info.language,
        "duration": round(float(info.duration), 3),
        "model": model_name,
        "segments": segments_out,
        "words": words_out,
    }
    return model, transcript


def detect_fillers_and_flags(
    words_raw: Iterable[dict], total_duration: float
) -> tuple[list[CutRecord], list[ReviewFlag]]:
    tokens = [
        WordToken(
            raw=str(w["word"]),
            norm=normalize_word(str(w["word"])),
            start=float(w["start"]),
            end=float(w["end"]),
        )
        for w in words_raw
        if str(w["word"]).strip()
    ]

    removed_indices: set[int] = set()
    cuts: list[CutRecord] = []
    flags: list[ReviewFlag] = []

    for idx, tok in enumerate(tokens):
        if tok.norm in FILLER_WORDS:
            removed_indices.add(idx)

    for idx in range(len(tokens) - 1):
        curr = tokens[idx]
        nxt = tokens[idx + 1]
        if (
            idx not in removed_indices
            and curr.norm
            and curr.norm == nxt.norm
            and (nxt.start - curr.end) <= MAX_STUTTER_GAP_SEC
        ):
            removed_indices.add(idx)

    for idx, tok in enumerate(tokens):
        if idx not in removed_indices:
            if tok.norm in REVIEW_SINGLE_WORDS:
                flags.append(ReviewFlag(phrase=tok.raw, start=tok.start, end=tok.end))
            if idx < len(tokens) - 1:
                nxt = tokens[idx + 1]
                if (tok.norm, nxt.norm) in REVIEW_BIGRAMS:
                    flags.append(
                        ReviewFlag(
                            phrase=f"{tok.raw} {nxt.raw}",
                            start=tok.start,
                            end=nxt.end,
                        )
                    )
            continue

        prev_kept = next((tokens[j] for j in range(idx - 1, -1, -1) if j not in removed_indices), None)
        next_kept = next((tokens[j] for j in range(idx + 1, len(tokens)) if j not in removed_indices), None)

        cut_start = tok.start + FILLER_CUT_INSET_SEC
        cut_end = tok.end - FILLER_CUT_INSET_SEC

        if prev_kept is not None:
            cut_start = max(cut_start, prev_kept.end + KEEP_WORD_GUARD_SEC)
        if next_kept is not None:
            cut_end = min(cut_end, next_kept.start - KEEP_WORD_GUARD_SEC)

        cut_start = max(0.0, cut_start)
        cut_end = min(total_duration, cut_end)
        if cut_end - cut_start < 0.04:
            continue

        is_filler = tok.norm in FILLER_WORDS
        cuts.append(
            CutRecord(
                kind="filler" if is_filler else "stutter",
                word=tok.raw,
                start=cut_start,
                end=cut_end,
                reason="non-word filler" if is_filler else "back-to-back stutter repeat",
            )
        )

    cuts.sort(key=lambda c: c.start)
    flags.sort(key=lambda f: f.start)
    return cuts, flags


def merge_intervals(intervals: list[tuple[int, int]]) -> list[tuple[int, int]]:
    if not intervals:
        return []
    ordered = sorted((s, e) for s, e in intervals if e > s)
    if not ordered:
        return []
    merged: list[tuple[int, int]] = [ordered[0]]
    for s, e in ordered[1:]:
        ps, pe = merged[-1]
        if s <= pe:
            merged[-1] = (ps, max(pe, e))
        else:
            merged.append((s, e))
    return merged


def detect_pause_cuts(
    audio, words_raw: Iterable[dict], sr: int = SAMPLE_RATE
) -> tuple[list[tuple[int, int]], float]:
    import numpy as np

    n_samples = int(audio.size)
    frame_len = max(1, int(sr * SILENCE_FRAME_SEC))
    n_frames = n_samples // frame_len
    if n_frames == 0:
        return [], SILENCE_THRESHOLD_DBFS

    trimmed = audio[: n_frames * frame_len].reshape(n_frames, frame_len)
    rms = np.sqrt(np.mean(trimmed * trimmed, axis=1) + 1e-12)
    rms_db = 20.0 * np.log10(np.maximum(rms, 1e-6))

    p10_db = float(np.percentile(rms_db, 10))
    p90_db = float(np.percentile(rms_db, 90))
    if p90_db - p10_db >= 14.0:
        threshold_db = min(-28.0, max(-44.0, p10_db + 6.0))
    else:
        threshold_db = SILENCE_THRESHOLD_DBFS

    is_silent = rms_db < threshold_db

    # Protect Whisper word spans + edge guard so quiet consonants are never treated as silence
    edge_frames = int(math.ceil(PAUSE_EDGE_GUARD_SEC / SILENCE_FRAME_SEC))
    for w in words_raw:
        ws = max(0, int(math.floor(float(w["start"]) / SILENCE_FRAME_SEC)) - edge_frames)
        we = min(n_frames, int(math.ceil(float(w["end"]) / SILENCE_FRAME_SEC)) + edge_frames)
        is_silent[ws:we] = False

    trigger_frames = int(math.ceil(PAUSE_MIN_TRIGGER_SEC / SILENCE_FRAME_SEC))
    keep_half_samples = int(round((PAUSE_TARGET_KEEP_SEC / 2.0) * sr))

    pause_cuts: list[tuple[int, int]] = []
    idx = 0
    while idx < n_frames:
        if not is_silent[idx]:
            idx += 1
            continue
        start_f = idx
        while idx < n_frames and is_silent[idx]:
            idx += 1
        end_f = idx
        if (end_f - start_f) <= trigger_frames:
            continue

        gap_start = start_f * frame_len
        gap_end = end_f * frame_len
        cut_start = gap_start + keep_half_samples
        cut_end = gap_end - keep_half_samples
        if cut_end > cut_start:
            pause_cuts.append((cut_start, cut_end))

    return pause_cuts, threshold_db


def splice_with_crossfades(audio, cut_intervals: list[tuple[int, int]], sr: int = SAMPLE_RATE):
    import numpy as np

    n_samples = int(audio.size)
    merged_cuts = merge_intervals(
        [(max(0, s), min(n_samples, e)) for s, e in cut_intervals]
    )
    if not merged_cuts:
        return np.asarray(audio, dtype=np.float32), 0

    keep_segments: list[tuple[int, int]] = []
    cursor = 0
    for cs, ce in merged_cuts:
        if cs > cursor:
            keep_segments.append((cursor, cs))
        cursor = max(cursor, ce)
    if cursor < n_samples:
        keep_segments.append((cursor, n_samples))

    if not keep_segments:
        return np.asarray(audio, dtype=np.float32), 0

    fade_samples = int(round(CROSSFADE_SEC * sr))
    out = np.asarray(audio[keep_segments[0][0] : keep_segments[0][1]], dtype=np.float32)

    for seg_start, seg_end in keep_segments[1:]:
        nxt = np.asarray(audio[seg_start:seg_end], dtype=np.float32)
        if nxt.size == 0:
            continue
        xf = min(fade_samples, out.size, nxt.size)
        if xf > 1:
            t = np.linspace(0.0, math.pi / 2.0, xf, dtype=np.float32)
            fade_out = np.cos(t)
            fade_in = np.sin(t)
            blended = out[-xf:] * fade_out + nxt[:xf] * fade_in
            out = np.concatenate([out[:-xf], blended, nxt[xf:]])
        else:
            out = np.concatenate([out, nxt])

    return out, len(merged_cuts)


def write_srt(segments: Iterable[dict], out_path: Path) -> None:
    cues: list[str] = []
    cue_num = 1
    for seg in segments:
        words = seg.get("words") or []
        if not words:
            text = str(seg.get("text", "")).strip()
            if not text:
                continue
            start_s = float(seg["start"])
            end_s = max(start_s + 0.1, float(seg["end"]))
            cues.append(
                f"{cue_num}\n{format_srt_timestamp(start_s)} --> {format_srt_timestamp(end_s)}\n{text}\n"
            )
            cue_num += 1
            continue

        chunk: list[dict] = []
        chunk_len = 0
        for w in words:
            token = str(w["word"]).strip()
            if not token:
                continue
            projected = chunk_len + (1 if chunk else 0) + len(token)
            if chunk and projected > SRT_MAX_CHARS:
                start_s = float(chunk[0]["start"])
                end_s = max(start_s + 0.1, float(chunk[-1]["end"]))
                line = " ".join(str(x["word"]).strip() for x in chunk)
                cues.append(
                    f"{cue_num}\n{format_srt_timestamp(start_s)} --> {format_srt_timestamp(end_s)}\n{line}\n"
                )
                cue_num += 1
                chunk = [w]
                chunk_len = len(token)
            else:
                chunk.append(w)
                chunk_len = projected

        if chunk:
            start_s = float(chunk[0]["start"])
            end_s = max(start_s + 0.1, float(chunk[-1]["end"]))
            line = " ".join(str(x["word"]).strip() for x in chunk)
            cues.append(
                f"{cue_num}\n{format_srt_timestamp(start_s)} --> {format_srt_timestamp(end_s)}\n{line}\n"
            )
            cue_num += 1

    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = out_path.with_name(f"{out_path.stem}.tmp.{os.getpid()}{out_path.suffix}")
    try:
        tmp_path.write_text("\n".join(cues), encoding="utf-8")
        os.replace(tmp_path, out_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)


def write_json_atomic(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_name(f"{path.stem}.tmp.{os.getpid()}{path.suffix}")
    try:
        tmp_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
        os.replace(tmp_path, path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)


def write_cut_log(
    log_path: Path,
    input_path: Path,
    denoiser_label: str,
    vocal_chain_label: str,
    norm_backend: str,
    model_name: str,
    original_dur: float,
    final_dur: float,
    noise_floor_before_db: float,
    noise_floor_after_db: float,
    speech_p90_before_db: float,
    speech_p90_after_db: float,
    pause_cuts_count: int,
    cuts: list[CutRecord],
    flags: list[ReviewFlag],
) -> None:
    trimmed = max(0.0, original_dur - final_dur)
    floor_drop_db = noise_floor_before_db - noise_floor_after_db
    snr_before_db = speech_p90_before_db - noise_floor_before_db
    snr_after_db = speech_p90_after_db - noise_floor_after_db
    snr_gain_db = snr_after_db - snr_before_db
    lines = [
        "CLEAN VOICE REPORT",
        "==================",
        f"Input file:           {input_path}",
        f"Denoiser used:        {denoiser_label}",
        f"Vocal chain backend:  {vocal_chain_label}",
        f"Loudness backend:     {norm_backend}",
        f"Whisper model:        faster-whisper ({model_name}, cpu, int8)",
        f"Noise floor BEFORE:   {noise_floor_before_db:.1f} dBFS (speech p90: {speech_p90_before_db:.1f} dBFS, SNR: {snr_before_db:.1f} dB)",
        f"Noise floor AFTER:    {noise_floor_after_db:.1f} dBFS (speech p90: {speech_p90_after_db:.1f} dBFS, SNR: {snr_after_db:.1f} dB)",
        f"Floor / SNR delta:    absolute drop {floor_drop_db:.1f} dB | loudness-matched SNR gain +{snr_gain_db:.1f} dB",
        f"Original duration:    {original_dur:.2f}s ({format_timestamp(original_dur)})",
        f"Final duration:       {final_dur:.2f}s ({format_timestamp(final_dur)})",
        f"Total time trimmed:   {trimmed:.2f}s",
        f"Fillers/stutters cut: {len(cuts)}",
        f"Long pauses trimmed:  {pause_cuts_count} (> {PAUSE_MIN_TRIGGER_SEC:.2f}s -> {PAUSE_TARGET_KEEP_SEC:.2f}s, {int(CROSSFADE_SEC * 1000)} ms crossfade)",
        "",
        "AUTO-REMOVED FILLERS & STUTTERS",
        "-------------------------------",
    ]
    if cuts:
        for c in cuts:
            lines.append(
                f"  - [{format_timestamp(c.start)} -> {format_timestamp(c.end)}] "
                f"{c.kind.upper()} \"{c.word}\" ({c.reason})"
            )
    else:
        lines.append("  (none detected)")

    lines.extend(
        [
            "",
            "FLAGGED FOR MANUAL REVIEW (NOT DELETED)",
            "---------------------------------------",
        ]
    )
    if flags:
        for f in flags:
            lines.append(
                f"  - [{format_timestamp(f.start)} -> {format_timestamp(f.end)}] \"{f.phrase}\""
            )
    else:
        lines.append("  (none detected)")

    log_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = log_path.with_name(f"{log_path.stem}.tmp.{os.getpid()}{log_path.suffix}")
    try:
        tmp_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        os.replace(tmp_path, log_path)
    finally:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)


def run_pipeline(
    workspace: Path,
    input_path: Path,
    assets_dir: Path,
    out_dir: Path,
    transcript_path: Path,
    model_override: str | None = None,
) -> dict:
    ffmpeg = locate_ffmpeg(workspace)
    print(f"[ffmpeg] Using {ffmpeg.path} ({ffmpeg.source})")

    model_name = select_whisper_model(model_override)
    working_raw_path = assets_dir / "_working_raw.wav"
    final_clean_path = assets_dir / "voiceover_clean.wav"
    before_30s_path = out_dir / "voiceover_before_30s.wav"
    after_30s_path = out_dir / "voiceover_after_30s.wav"
    log_path = out_dir / "clean_cut_log.txt"
    srt_path = out_dir / "captions.srt"

    with tempfile.TemporaryDirectory(prefix="clean_voice_") as tmp_str:
        tmp_dir = Path(tmp_str)

        raw_audio, original_dur = stage1_standardize_working_copy(ffmpeg, input_path, working_raw_path)

        print(f"[stage 2] Running faster-whisper ({model_name}, int8) on working copy for speech & filler map...")
        whisper_model, initial_transcript = transcribe_with_faster_whisper(raw_audio, model_name)
        speech_intervals = detect_speech_intervals(raw_audio, initial_transcript["words"], SAMPLE_RATE)
        noise_floor_before_db = measure_nonspeech_noise_floor_dbfs(raw_audio, speech_intervals, SAMPLE_RATE)
        speech_p90_before_db = measure_speech_p90_dbfs(raw_audio, SAMPLE_RATE)
        snr_before_db = speech_p90_before_db - noise_floor_before_db
        print(
            f"[stage 2] Noise floor BEFORE: {noise_floor_before_db:.1f} dBFS "
            f"(speech p90: {speech_p90_before_db:.1f} dBFS, SNR: {snr_before_db:.1f} dB, "
            f"{len(speech_intervals)} speech intervals)"
        )

        denoised_audio, denoiser_label = stage2_denoise(ffmpeg, raw_audio, speech_intervals, tmp_dir)
        gated_audio = apply_soft_noise_gate(denoised_audio, speech_intervals, SAMPLE_RATE)
        del denoised_audio

        polished_audio, vocal_chain_label = stage3_vocal_chain(ffmpeg, gated_audio, tmp_dir)
        del gated_audio

        cuts, flags = detect_fillers_and_flags(initial_transcript["words"], original_dur)
        filler_intervals = [(int(round(c.start * SAMPLE_RATE)), int(round(c.end * SAMPLE_RATE))) for c in cuts]
        pause_intervals, silence_thresh_db = detect_pause_cuts(
            polished_audio, initial_transcript["words"], SAMPLE_RATE
        )

        print(
            f"[stage 6] Splicing {len(cuts)} filler/stutter cut(s) and "
            f"{len(pause_intervals)} long pause(s) (threshold={silence_thresh_db:.1f} dBFS) "
            f"with {int(CROSSFADE_SEC * 1000)} ms crossfades..."
        )
        spliced_audio, total_merged_cuts = splice_with_crossfades(
            polished_audio, [*filler_intervals, *pause_intervals], SAMPLE_RATE
        )
        del polished_audio

        # Two-pass linear loudness normalization after splicing (zero dynamic pumping)
        final_audio, norm_backend = apply_loudnorm_linear(ffmpeg, spliced_audio, tmp_dir, "final")
        del spliced_audio
        atomic_write_wav(final_clean_path, final_audio, SAMPLE_RATE, subtype="PCM_16")

        preview_samples = int(PREVIEW_DURATION_SEC * SAMPLE_RATE)
        atomic_write_wav(before_30s_path, raw_audio[:preview_samples], SAMPLE_RATE, subtype="PCM_16")
        atomic_write_wav(after_30s_path, final_audio[:preview_samples], SAMPLE_RATE, subtype="PCM_16")

        final_dur = float(final_audio.size) / float(SAMPLE_RATE)

        print("[stage 8] Re-transcribing final audio for synced captions & transcript.json...")
        _, final_transcript = transcribe_with_faster_whisper(
            final_audio, model_name, cached_model=whisper_model
        )
        final_speech_intervals = detect_speech_intervals(
            final_audio, final_transcript["words"], SAMPLE_RATE
        )
        noise_floor_after_db = measure_nonspeech_noise_floor_dbfs(
            final_audio, final_speech_intervals, SAMPLE_RATE
        )
        speech_p90_after_db = measure_speech_p90_dbfs(final_audio, SAMPLE_RATE)
        snr_after_db = speech_p90_after_db - noise_floor_after_db
        snr_gain_db = snr_after_db - snr_before_db
        floor_drop_db = noise_floor_before_db - noise_floor_after_db
        print(f"Noise floor BEFORE: {noise_floor_before_db:.1f} dBFS (speech p90: {speech_p90_before_db:.1f} dBFS, SNR: {snr_before_db:.1f} dB)")
        print(f"Noise floor AFTER:  {noise_floor_after_db:.1f} dBFS (speech p90: {speech_p90_after_db:.1f} dBFS, SNR: {snr_after_db:.1f} dB)")
        print(f"Absolute noise floor drop: {floor_drop_db:.1f} dB | Loudness-matched SNR gain: {snr_gain_db:+.1f} dB")

        write_cut_log(
            log_path=log_path,
            input_path=input_path,
            denoiser_label=denoiser_label,
            vocal_chain_label=vocal_chain_label,
            norm_backend=norm_backend,
            model_name=model_name,
            original_dur=original_dur,
            final_dur=final_dur,
            noise_floor_before_db=noise_floor_before_db,
            noise_floor_after_db=noise_floor_after_db,
            speech_p90_before_db=speech_p90_before_db,
            speech_p90_after_db=speech_p90_after_db,
            pause_cuts_count=len(pause_intervals),
            cuts=cuts,
            flags=flags,
        )

        write_json_atomic(transcript_path, final_transcript)
        write_srt(final_transcript["segments"], srt_path)

    summary = {
        "input": str(input_path),
        "denoiser": denoiser_label,
        "vocal_chain": vocal_chain_label,
        "loudness_backend": norm_backend,
        "whisper_model": model_name,
        "noise_floor_before_dbfs": round(noise_floor_before_db, 1),
        "noise_floor_after_dbfs": round(noise_floor_after_db, 1),
        "noise_floor_drop_db": round(floor_drop_db, 1),
        "speech_p90_before_dbfs": round(speech_p90_before_db, 1),
        "speech_p90_after_dbfs": round(speech_p90_after_db, 1),
        "snr_before_db": round(snr_before_db, 1),
        "snr_after_db": round(snr_after_db, 1),
        "snr_gain_db": round(snr_gain_db, 1),
        "original_duration_sec": round(original_dur, 2),
        "final_duration_sec": round(final_dur, 2),
        "trimmed_sec": round(max(0.0, original_dur - final_dur), 2),
        "fillers_removed": len(cuts),
        "pauses_trimmed": len(pause_intervals),
        "merged_cuts": total_merged_cuts,
        "flagged_review": len(flags),
        "clean_wav": str(final_clean_path),
        "before_30s": str(before_30s_path),
        "after_30s": str(after_30s_path),
        "cut_log": str(log_path),
        "transcript_json": str(transcript_path),
        "captions_srt": str(srt_path),
    }
    print(json.dumps(summary, indent=2))
    return summary


def run_self_test(workspace: Path, model_override: str | None) -> None:
    import numpy as np

    print("[self-test] Running isolated end-to-end verification in temporary directory...")
    with tempfile.TemporaryDirectory(prefix="clean_voice_selftest_") as root_str:
        root = Path(root_str)
        assets_dir = root / "assets"
        out_dir = root / "out"
        transcript_path = root / "src" / "data" / "transcript.json"
        assets_dir.mkdir(parents=True, exist_ok=True)

        # Build a 6.0s synthetic WAV with gentle noise + two voice-like tone bursts separated by a 1.5s pause
        rng = np.random.default_rng(42)
        n = int(6.0 * SAMPLE_RATE)
        t = np.arange(n, dtype=np.float32) / float(SAMPLE_RATE)
        noise = (rng.normal(0.0, 0.008, size=n)).astype(np.float32)
        tone_a = np.where((t >= 0.4) & (t <= 1.8), 0.18 * np.sin(2.0 * math.pi * 220.0 * t), 0.0)
        tone_b = np.where((t >= 3.3) & (t <= 5.0), 0.18 * np.sin(2.0 * math.pi * 330.0 * t), 0.0)
        synthetic = np.clip(noise + tone_a + tone_b, -0.95, 0.95).astype(np.float32)
        synth_input = assets_dir / "voiceover.wav"
        atomic_write_wav(synth_input, synthetic, SAMPLE_RATE, subtype="PCM_16")

        summary = run_pipeline(
            workspace=workspace,
            input_path=synth_input,
            assets_dir=assets_dir,
            out_dir=out_dir,
            transcript_path=transcript_path,
            model_override=model_override,
        )

        # Verify every required output artifact exists and pause trimming actually shortened the 1.5s gap
        for key in ("clean_wav", "before_30s", "after_30s", "cut_log", "transcript_json", "captions_srt"):
            out_path = Path(summary[key])
            if not out_path.is_file():
                raise AssertionError(f"Self-test missing output artifact {key}: {out_path}")
        if summary["pauses_trimmed"] < 1 or summary["final_duration_sec"] >= summary["original_duration_sec"]:
            raise AssertionError(
                f"Expected pause trimming to shorten synthetic clip, got summary={summary}"
            )
        if not synth_input.is_file():
            raise AssertionError("Original input file was unexpectedly removed!")

        print("[self-test] PASS: All 6 stages and output artifacts verified cleanly.")


def resolve_pipeline_paths(
    workspace: Path, channel: str | None, episode: str | None
) -> tuple[Path, Path, Path]:
    if bool(channel) != bool(episode):
        raise ValueError("Both --channel and --episode must be provided together.")

    if channel is not None and episode is not None:
        if not SAFE_SLUG_RE.fullmatch(channel):
            raise ValueError(
                f"Invalid --channel '{channel}': use only letters, numbers, hyphens, or underscores."
            )
        if not SAFE_SLUG_RE.fullmatch(episode):
            raise ValueError(
                f"Invalid --episode '{episode}': use only letters, numbers, hyphens, or underscores."
            )
        assets_dir = workspace / "assets" / channel / episode
        out_dir = workspace / "out" / channel / episode
        transcript_path = workspace / "src" / "channels" / channel / "data" / f"{episode}_transcript.json"
        return assets_dir, out_dir, transcript_path

    return (
        workspace / "assets",
        workspace / "out",
        workspace / "src" / "data" / "transcript.json",
    )


def main() -> int:
    warnings.filterwarnings("ignore", category=UserWarning)
    parser = argparse.ArgumentParser(description="Clean local voiceover recordings for YouTube.")
    parser.add_argument(
        "--channel",
        type=str,
        default=None,
        help="Optional channel slug (e.g., opsskill-ai). Requires --episode.",
    )
    parser.add_argument(
        "--episode",
        type=str,
        default=None,
        help="Optional episode ID (e.g., ep01). Requires --channel.",
    )
    parser.add_argument("--input", type=str, default=None, help="Override auto-detected input audio path.")
    parser.add_argument(
        "--model",
        type=str,
        default=None,
        choices=("tiny", "base", "small", "medium"),
        help="Override Whisper model (default: auto based on free RAM).",
    )
    parser.add_argument(
        "--self-test",
        action="store_true",
        help="Run an isolated end-to-end test in a temporary directory without touching ./assets/.",
    )
    args = parser.parse_args()

    workspace = Path.cwd().resolve()
    if args.self_test:
        run_self_test(workspace, args.model)
        return 0

    assets_dir, out_dir, transcript_path = resolve_pipeline_paths(
        workspace, args.channel, args.episode
    )

    input_path = detect_input_audio(assets_dir, args.input)
    run_pipeline(
        workspace=workspace,
        input_path=input_path,
        assets_dir=assets_dir,
        out_dir=out_dir,
        transcript_path=transcript_path,
        model_override=args.model,
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"[clean_voice] ERROR: {exc}", file=sys.stderr)
        raise SystemExit(1)
