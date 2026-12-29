"""Studio-grade voiceover splicer, denoiser, EQ/compressor, gate, and loudness master.

Uses bundled FFmpeg strictly for decoding, resampling, and two-pass linear loudnorm
(never afade). All WAV I/O uses Python stdlib `wave` + numpy (zero libsndfile dependency).
"""

from __future__ import annotations

import argparse
import json
import math
import os
import subprocess
import tempfile
import wave
from pathlib import Path

import noisereduce as nr
import numpy as np
from scipy.signal import butter, resample_poly, sosfilt, sosfiltfilt

SAMPLE_RATE = 48_000
TARGET_LUFS = -14.0
TARGET_TP = -1.5
TARGET_LRA = 11.0
LOUDNORM_SPEC = f"loudnorm=I={TARGET_LUFS}:TP={TARGET_TP}:LRA={TARGET_LRA}"


def run_ffmpeg(ffmpeg_path: str, args: list[str], timeout: int = 300) -> subprocess.CompletedProcess[str]:
    cmd = [ffmpeg_path, "-y", "-hide_banner", *args]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg failed ({proc.returncode}): {proc.stderr.strip()}")
    return proc


def read_wav_mono_f64(wav_path: Path) -> tuple[np.ndarray, int]:
    with wave.open(str(wav_path), "rb") as wf:
        sr = wf.getframerate()
        nch = wf.getnchannels()
        sw = wf.getsampwidth()
        nframes = wf.getnframes()
        raw = wf.readframes(nframes)

    if sw == 2:
        data = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32768.0
    elif sw == 3:
        b = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 3)
        signed = (
            b[:, 0].astype(np.int32)
            | (b[:, 1].astype(np.int32) << 8)
            | (b[:, 2].astype(np.int32) << 16)
        )
        signed = np.where(signed >= 0x800000, signed - 0x1000000, signed)
        data = signed.astype(np.float64) / 8388608.0
    elif sw == 4:
        data = np.frombuffer(raw, dtype="<i4").astype(np.float64) / 2147483648.0
    else:
        raise ValueError(f"Unsupported sample width: {sw} bytes")

    if nch > 1:
        data = data.reshape(-1, nch).mean(axis=1)
    return data, sr


def write_wav_pcm16(path: Path, audio: np.ndarray, sr: int, stereo: bool = False) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    x = np.asarray(audio, dtype=np.float64)
    x = np.clip(x, -1.0, 32767.0 / 32768.0)
    pcm = np.round(x * 32767.0).astype("<i2")
    if stereo:
        pcm = np.repeat(pcm[:, None], 2, axis=1).reshape(-1)
        nch = 2
    else:
        nch = 1

    tmp = path.with_name(f"{path.stem}.tmp.{os.getpid()}{path.suffix}")
    try:
        with wave.open(str(tmp), "wb") as wf:
            wf.setnchannels(nch)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(pcm.tobytes())
        os.replace(tmp, path)
    finally:
        if tmp.exists():
            tmp.unlink(missing_ok=True)


def write_wav_pcm24_mono(path: Path, audio: np.ndarray, sr: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    x = np.clip(np.asarray(audio, dtype=np.float64), -1.0, 8388607.0 / 8388608.0)
    ints = np.round(x * 8388607.0).astype(np.int32)
    b0 = (ints & 0xFF).astype(np.uint8)
    b1 = ((ints >> 8) & 0xFF).astype(np.uint8)
    b2 = ((ints >> 16) & 0xFF).astype(np.uint8)
    packed = np.stack([b0, b1, b2], axis=1).reshape(-1).tobytes()
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(3)
        wf.setframerate(sr)
        wf.writeframes(packed)


def decode_to_mono_48k(ffmpeg_path: str, src: Path, tmp_dir: Path, name: str) -> np.ndarray:
    out_wav = tmp_dir / f"{name}_48k.wav"
    run_ffmpeg(
        ffmpeg_path,
        [
            "-loglevel",
            "error",
            "-i",
            str(src),
            "-vn",
            "-ac",
            "1",
            "-ar",
            str(SAMPLE_RATE),
            "-c:a",
            "pcm_s16le",
            str(out_wav),
        ],
    )
    audio, sr = read_wav_mono_f64(out_wav)
    if sr != SAMPLE_RATE or audio.size == 0:
        raise RuntimeError(f"Decoded audio invalid for {src}: sr={sr}, len={audio.size}")
    return audio


def frame_rms_db(audio: np.ndarray, sr: int = SAMPLE_RATE, win_sec: float = 0.010) -> np.ndarray:
    fl = max(1, int(round(sr * win_sec)))
    nf = max(1, audio.size // fl)
    if audio.size < fl:
        rms = math.sqrt(float(np.mean(audio * audio)) + 1e-12)
        return np.array([20.0 * math.log10(max(rms, 1e-6))], dtype=np.float64)
    mat = audio[: nf * fl].reshape(nf, fl)
    rms = np.sqrt(np.mean(mat * mat, axis=1) + 1e-12)
    return 20.0 * np.log10(np.maximum(rms, 1e-6))


def rbj_peaking_sos(freq_hz: float, gain_db: float, q: float, sr: int = SAMPLE_RATE) -> np.ndarray:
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


def soft_limiter(audio: np.ndarray, ceiling_db: float = -1.5) -> np.ndarray:
    x = np.asarray(audio, dtype=np.float64)
    ceiling = 10.0 ** (ceiling_db / 20.0)
    knee = ceiling * 0.85
    ax = np.abs(x)
    over = ax > knee
    if np.any(over):
        span = ceiling - knee
        x = x.copy()
        x[over] = np.sign(x[over]) * (knee + span * np.tanh((ax[over] - knee) / span))
    return np.clip(x, -ceiling, ceiling)


def crossfade_join(a: np.ndarray, b: np.ndarray, gap_sec: float = 0.0, fade_sec: float = 0.018) -> np.ndarray:
    if gap_sec > 0:
        gap = np.zeros(int(round(gap_sec * SAMPLE_RATE)), dtype=np.float64)
        mid = np.concatenate([a, gap])
        return crossfade_join(mid, b, gap_sec=0.0, fade_sec=fade_sec)
    ov = min(int(round(fade_sec * SAMPLE_RATE)), a.size, b.size)
    if ov <= 1:
        return np.concatenate([a, b])
    t = np.linspace(0.0, math.pi, ov, dtype=np.float64)
    w_in = 0.5 * (1.0 - np.cos(t))
    w_out = 1.0 - w_in
    blended = a[-ov:] * w_out + b[:ov] * w_in
    return np.concatenate([a[:-ov], blended, b[ov:]])


def find_leading_speech_sample(audio: np.ndarray, sr: int = SAMPLE_RATE, keep_lead_sec: float = 0.12) -> int:
    db = frame_rms_db(audio, sr, 0.010)
    valid = db[db > -90.0]
    if valid.size == 0:
        return 0
    p20 = float(np.percentile(valid, 20))
    p90 = float(np.percentile(valid, 90))
    thresh = max(p20 + 8.0, p90 - 22.0)
    hits = np.flatnonzero(db >= thresh)
    if hits.size == 0:
        return 0
    first_s = max(0.0, hits[0] * 0.010 - keep_lead_sec)
    return int(round(first_s * sr))


def find_end_of_speech_in_window(
    audio: np.ndarray, search_start_s: float, search_end_s: float, sr: int = SAMPLE_RATE, tail_pad_s: float = 0.15
) -> int:
    """Find the last active speech frame inside [search_start_s, search_end_s] + tail pad."""
    s0 = max(0, int(round(search_start_s * sr)))
    s1 = min(audio.size, int(round(search_end_s * sr)))
    db = frame_rms_db(audio[s0:s1], sr, 0.010)
    valid = db[db > -90.0]
    if valid.size == 0:
        return s1
    p15 = float(np.percentile(valid, 15))
    p90 = float(np.percentile(valid, 90))
    thresh = min(p90 - 16.0, max(p15 + 10.0, -56.0))
    hits = np.flatnonzero(db >= thresh)
    if hits.size == 0:
        return s1
    end_idx = s0 + int((hits[-1] + 1) * 0.010 * sr) + int(round(tail_pad_s * sr))
    return min(audio.size, end_idx)


def find_onset_of_fuel(
    audio: np.ndarray, search_start_s: float = 44.30, search_end_s: float = 45.25, sr: int = SAMPLE_RATE
) -> int:
    """Find exact gap/dip after 'locked in.' (~44.4-44.8s) and onset of 'Fuel' (~44.8-45.1s)."""
    s0 = max(0, int(round(search_start_s * sr)))
    s1 = min(audio.size, int(round(search_end_s * sr)))
    db = frame_rms_db(audio[s0:s1], sr, 0.010)
    if db.size < 10:
        return s0
    # Find the quietest 40ms valley in [44.30, 44.95] separating 'locked in.' from 'Fuel'
    win = 4
    smooth = np.convolve(db, np.ones(win) / win, mode="valid")
    valley_rel = int(np.argmin(smooth[: min(smooth.size, 65)]))
    valley_s = search_start_s + (valley_rel + win / 2) * 0.010
    # Step forward from the valley until speech energy rises strongly for 'Fuel'
    after_idx = min(db.size - 1, valley_rel + win)
    p90 = float(np.percentile(db, 90))
    onset_thresh = min(p90 - 14.0, float(smooth[valley_rel]) + 8.0)
    onset_rel = after_idx
    for k in range(after_idx, db.size):
        if db[k] >= onset_thresh:
            onset_rel = k
            break
    # Keep 50 ms pre-pad so 'F' fricative is completely intact
    onset_s = max(valley_s, search_start_s + onset_rel * 0.010 - 0.055)
    return max(0, min(audio.size - 1, int(round(onset_s * sr))))


def detect_loud_regime_boundary(audio: np.ndarray, sr: int = SAMPLE_RATE) -> int:
    """Find where the recording jumps permanently from quiet mic (~-49 dBFS) to loud mic (~-15 dBFS)."""
    block = int(round(0.25 * sr))
    nb = audio.size // block
    if nb < 8:
        return audio.size
    bdb = np.array(
        [
            20.0 * math.log10(max(math.sqrt(float(np.mean(audio[i * block : (i + 1) * block] ** 2)) + 1e-12), 1e-6))
            for i in range(nb)
        ]
    )
    # Require sustained loud energy (>= -30 dBFS for >= 1.5s = 6 blocks)
    for i in range(nb - 6):
        if np.all(bdb[i : i + 6] >= -32.0):
            # Step back to the last quiet 10ms frame before speech jumps
            start_s = max(0, (i - 2) * block)
            fine = frame_rms_db(audio[start_s : min(audio.size, (i + 2) * block)], sr, 0.010)
            hits = np.flatnonzero(fine >= -30.0)
            if hits.size > 0:
                return max(0, start_s + int((hits[0] * 0.010 - 0.06) * sr))
            return i * block
    return audio.size


def measure_noise_and_speech(audio: np.ndarray, sr: int = SAMPLE_RATE) -> tuple[float, float]:
    db = frame_rms_db(audio, sr, 0.010)
    valid = db[db > -95.0]
    if valid.size < 10:
        return -90.0, -90.0
    return float(np.percentile(valid, 15)), float(np.percentile(valid, 85))


def denoise_section(sec: np.ndarray, is_quiet: bool, label: str, sr: int = SAMPLE_RATE) -> np.ndarray:
    """Two-pass spectral denoising tailored to each mic regime's own noise floor."""
    # Remove sub-rumble/hum first so noise profile focuses on real hiss/room tone
    hp_sos = butter(4, 75.0, btype="highpass", fs=float(sr), output="sos")
    x = sosfiltfilt(hp_sos, sec) if x_size_ok(sec) else sosfilt(hp_sos, sec)

    noise_before_db, speech_before_db = measure_noise_and_speech(x, sr)

    # Extract >= 1.0s representative non-zero steady room-noise clip
    fl = int(round(0.010 * sr))
    nf = x.size // fl
    frames = x[: nf * fl].reshape(nf, fl)
    db = np.array(
        [20.0 * math.log10(max(math.sqrt(float(np.mean(f * f)) + 1e-12), 1e-6)) for f in frames]
    )
    nonzero_db = db[db > -95.0]
    y_noise = None
    if nonzero_db.size >= 100:
        lo = float(np.percentile(nonzero_db, 10))
        hi = float(np.percentile(nonzero_db, 42))
        mask = (db > -95.0) & (db >= lo) & (db <= hi)
        idxs = np.flatnonzero(mask)
        if idxs.size >= 50:
            pick = idxs[: min(idxs.size, 250)]  # up to 2.5s of room tone
            y_noise = frames[pick].reshape(-1).astype(np.float32)

    x32 = x.astype(np.float32)
    prop1 = 0.92 if is_quiet else 0.85
    if y_noise is not None and y_noise.size >= sr // 2:
        y_nr1 = nr.reduce_noise(
            y=x32,
            y_noise=y_noise,
            sr=sr,
            stationary=True,
            prop_decrease=prop1,
            n_fft=2048,
            freq_mask_smooth_hz=400,
            time_mask_smooth_ms=64,
        )
    else:
        y_nr1 = nr.reduce_noise(
            y=x32,
            sr=sr,
            stationary=True,
            prop_decrease=prop1,
            n_fft=2048,
            freq_mask_smooth_hz=400,
            time_mask_smooth_ms=64,
        )

    prop2 = 0.35 if is_quiet else 0.22
    y_nr2 = nr.reduce_noise(
        y=y_nr1,
        sr=sr,
        stationary=False,
        prop_decrease=prop2,
        time_constant_s=1.2,
        n_fft=2048,
        freq_mask_smooth_hz=400,
        time_mask_smooth_ms=64,
    ).astype(np.float64)

    noise_after_db, speech_after_db = measure_noise_and_speech(y_nr2, sr)
    print(
        f"[enhance] Denoise {label}: noise p15 {noise_before_db:.1f} -> {noise_after_db:.1f} dBFS "
        f"(speech p85 {speech_before_db:.1f} -> {speech_after_db:.1f} dBFS, "
        f"SNR {speech_before_db - noise_before_db:.1f} -> {speech_after_db - noise_after_db:.1f} dB)"
    )
    return y_nr2


def x_size_ok(arr: np.ndarray) -> bool:
    return arr.size > 128


def match_section_rms(audio: np.ndarray, target_p85_db: float = -17.0, sr: int = SAMPLE_RATE) -> np.ndarray:
    db = frame_rms_db(audio, sr, 0.010)
    valid = db[db > -80.0]
    if valid.size == 0:
        return audio
    # Focus strictly on active speech frames (above p55) so pauses don't skew matching
    active = valid[valid >= float(np.percentile(valid, 55))]
    cur_db = float(np.percentile(active, 75)) if active.size > 0 else float(np.percentile(valid, 85))
    gain_db = max(-18.0, min(42.0, target_p85_db - cur_db))
    print(f"[enhance] Level match: active RMS {cur_db:.1f} dBFS -> {target_p85_db:.1f} dBFS (gain {gain_db:+.1f} dB)")
    return soft_limiter(audio * (10.0 ** (gain_db / 20.0)), ceiling_db=-1.0)


def apply_compressor(
    audio: np.ndarray,
    threshold_db: float,
    ratio: float,
    knee_db: float,
    smooth_ms: float,
    sr: int = SAMPLE_RATE,
) -> np.ndarray:
    x = np.asarray(audio, dtype=np.float64)
    win = max(1, int(round(sr * 0.010)))
    kernel = np.ones(win, dtype=np.float64) / float(win)
    rms = np.sqrt(np.convolve(x * x, kernel, mode="same") + 1e-12)
    level_db = 20.0 * np.log10(np.maximum(rms, 1e-6))

    half_k = knee_db / 2.0
    over = level_db - threshold_db
    gr_db = np.zeros_like(level_db)
    in_k = (over > -half_k) & (over < half_k)
    above = over >= half_k
    slope = 1.0 - 1.0 / ratio
    gr_db[in_k] = slope * ((over[in_k] + half_k) ** 2) / (2.0 * knee_db)
    gr_db[above] = slope * over[above]

    smooth_n = max(3, int(round(sr * (smooth_ms / 1000.0))))
    if x.size > smooth_n:
        hann = np.hanning(smooth_n)
        hann /= np.sum(hann)
        gr_db = np.convolve(gr_db, hann, mode="same")
    return x * (10.0 ** (-gr_db / 20.0))


def apply_broadcast_vocal_chain(audio: np.ndarray, sr: int = SAMPLE_RATE) -> np.ndarray:
    x = np.asarray(audio, dtype=np.float64)

    # 1. Zero-phase band-limit: HP 85 Hz (rumble) + LP 11 kHz (mic hiss ceiling)
    hp = butter(4, 85.0, btype="highpass", fs=float(sr), output="sos")
    lp = butter(2, 11000.0, btype="lowpass", fs=float(sr), output="sos")
    x = sosfiltfilt(hp, x)
    x = sosfiltfilt(lp, x)

    # 2. Warm broadcast RBJ peaking EQ
    eq_bands = (
        (145.0, 3.2, 0.9),   # chest warmth / fullness
        (340.0, -3.0, 1.4),  # boxiness / mud cut
        (2900.0, 2.2, 1.2),  # articulation & presence
        (6800.0, -1.8, 2.2), # de-ess / hiss smoothing
    )
    for freq_hz, gain_db, q in eq_bands:
        x = sosfilt(rbj_peaking_sos(freq_hz, gain_db, q, sr), x)

    # 3. Gentle harmonic analog warmth
    x = 0.95 * x + 0.05 * np.tanh(2.2 * x)

    # 4. Dual-stage vocal compression (leveling + peak glue)
    x = apply_compressor(x, threshold_db=-22.0, ratio=2.8, knee_db=6.0, smooth_ms=45.0, sr=sr)
    x = apply_compressor(x, threshold_db=-14.0, ratio=2.0, knee_db=4.0, smooth_ms=15.0, sr=sr)

    # 5. Normalize lightly before gating so gate threshold is rock-solid
    _, p85_db = measure_noise_and_speech(x, sr)
    x = x * (10.0 ** ((-16.0 - p85_db) / 20.0))
    return soft_limiter(x, ceiling_db=-1.0)


def apply_speech_soft_gate(
    audio: np.ndarray,
    sr: int = SAMPLE_RATE,
    atten_db: float = -28.0,
    pad_before_s: float = 0.080,
    pad_after_s: float = 0.200,
    fade_in_s: float = 0.035,
    fade_out_s: float = 0.110,
) -> tuple[np.ndarray, np.ndarray]:
    """Attenuate non-speech pauses smoothly by -28 dB for studio-quiet gaps without word clipping."""
    x = np.asarray(audio, dtype=np.float64)
    fl = int(round(0.010 * sr))
    nf = x.size // fl
    db = frame_rms_db(x, sr, 0.010)
    p15 = float(np.percentile(db, 15))
    p85 = float(np.percentile(db, 85))
    # Anchor gate threshold cleanly between denoised floor and leveled speech
    gate_thresh_db = max(p15 + 9.0, min(-30.0, p85 - 20.0))
    raw_active = db >= gate_thresh_db

    # Close tiny 60ms intra-word dips so consonants don't chatter
    closed = raw_active.copy()
    gap_run = 0
    for i in range(raw_active.size):
        if raw_active[i]:
            if 0 < gap_run <= 6:
                closed[i - gap_run : i] = True
            gap_run = 0
        else:
            gap_run += 1

    # Ignore isolated < 30ms mic clicks
    speech_runs: list[tuple[float, float]] = []
    i = 0
    while i < closed.size:
        if not closed[i]:
            i += 1
            continue
        s = i
        while i < closed.size and closed[i]:
            i += 1
        if (i - s) >= 3:
            t0 = max(0.0, s * 0.010 - pad_before_s)
            t1 = min(x.size / sr, i * 0.010 + pad_after_s)
            if speech_runs and t0 <= speech_runs[-1][1]:
                speech_runs[-1] = (speech_runs[-1][0], max(speech_runs[-1][1], t1))
            else:
                speech_runs.append((t0, t1))

    floor_gain = 10.0 ** (atten_db / 20.0)
    env = np.full(x.size, floor_gain, dtype=np.float64)
    fi_n = max(1, int(round(fade_in_s * sr)))
    fo_n = max(1, int(round(fade_out_s * sr)))

    for t0, t1 in speech_runs:
        s0 = max(0, int(round(t0 * sr)))
        e0 = min(x.size, int(round(t1 * sr)))
        env[s0:e0] = 1.0
        fi0 = max(0, s0 - fi_n)
        if s0 > fi0:
            t = np.linspace(0.0, math.pi, s0 - fi0, dtype=np.float64)
            ramp = floor_gain + (1.0 - floor_gain) * 0.5 * (1.0 - np.cos(t))
            env[fi0:s0] = np.maximum(env[fi0:s0], ramp)
        fo1 = min(x.size, e0 + fo_n)
        if fo1 > e0:
            t = np.linspace(0.0, math.pi, fo1 - e0, dtype=np.float64)
            ramp = floor_gain + (1.0 - floor_gain) * 0.5 * (1.0 + np.cos(t))
            env[e0:fo1] = np.maximum(env[e0:fo1], ramp)

    # Also return frame-level speech mask aligned to 10ms frames for pause trimming
    active_frames = np.zeros(nf, dtype=bool)
    for t0, t1 in speech_runs:
        f0 = max(0, int(math.floor(t0 / 0.010)))
        f1 = min(nf, int(math.ceil(t1 / 0.010)))
        active_frames[f0:f1] = True

    print(
        f"[enhance] Soft gate: {len(speech_runs)} speech regions, thresh={gate_thresh_db:.1f} dBFS "
        f"(p15={p15:.1f}, p85={p85:.1f}), atten={atten_db:.0f} dB"
    )
    return x * env, active_frames


def trim_long_pauses(
    audio: np.ndarray,
    active_frames: np.ndarray,
    sr: int = SAMPLE_RATE,
    max_pause_s: float = 0.45,
    keep_pause_s: float = 0.22,
    edge_trigger_s: float = 0.20,
    edge_keep_s: float = 0.12,
    xf_s: float = 0.018,
) -> tuple[np.ndarray, int, float]:
    """Shorten internal silent gaps > 0.45s down to 0.22s with smooth raised-cosine crossfades."""
    fl = int(round(0.010 * sr))
    n_frames = active_frames.size
    max_p_f = int(round(max_pause_s / 0.010))
    keep_half_f = int(round((keep_pause_s / 2.0) / 0.010))
    edge_trig_f = int(round(edge_trigger_s / 0.010))
    edge_keep_f = int(round(edge_keep_s / 0.010))

    ranges: list[tuple[int, int]] = []
    seg_start = 0
    cursor = 0
    cuts = 0
    removed_s = 0.0

    while cursor < n_frames:
        if active_frames[cursor]:
            cursor += 1
            continue
        sil_s = cursor
        while cursor < n_frames and not active_frames[cursor]:
            cursor += 1
        sil_e = cursor
        sil_len = sil_e - sil_s

        if sil_s == 0 and sil_len > edge_trig_f:
            seg_start = max(0, (sil_e - edge_keep_f) * fl)
            removed_s += seg_start / sr
            cuts += 1
        elif sil_e == n_frames and sil_len > edge_trig_f:
            keep_end = min(audio.size, (sil_s + edge_keep_f) * fl)
            if keep_end > seg_start:
                ranges.append((seg_start, keep_end))
            removed_s += (audio.size - keep_end) / sr
            seg_start = audio.size
            cuts += 1
        elif 0 < sil_s and sil_e < n_frames and sil_len > max_p_f:
            cut_s = (sil_s + keep_half_f) * fl
            cut_e = (sil_e - keep_half_f) * fl
            if cut_e > cut_s and cut_s > seg_start:
                ranges.append((seg_start, cut_s))
                seg_start = cut_e
                removed_s += (cut_e - cut_s) / sr
                cuts += 1

    if seg_start < audio.size:
        ranges.append((seg_start, audio.size))

    if not ranges:
        return audio, 0, 0.0

    out = audio[ranges[0][0] : ranges[0][1]]
    for a, b in ranges[1:]:
        out = crossfade_join(out, audio[a:b], gap_sec=0.0, fade_sec=xf_s)
    return out, cuts, removed_s


def extract_last_loudnorm_json(text: str) -> dict[str, object] | None:
    end = text.rfind("}")
    while end != -1:
        start = text.rfind("{", 0, end)
        while start != -1:
            cand = text[start : end + 1]
            try:
                parsed = json.loads(cand)
                if isinstance(parsed, dict) and ("input_i" in parsed or "normalization_type" in parsed):
                    return parsed
            except json.JSONDecodeError:
                pass
            start = text.rfind("{", 0, start)
        end = text.rfind("}", 0, end)
    return None


def apply_two_pass_loudnorm(
    ffmpeg_path: str, audio: np.ndarray, tmp_dir: Path, sr: int = SAMPLE_RATE
) -> tuple[np.ndarray, dict[str, str]]:
    in_wav = tmp_dir / "pre_loudnorm.wav"
    out_wav = tmp_dir / "post_loudnorm.wav"
    write_wav_pcm24_mono(in_wav, audio, sr)

    p1 = subprocess.run(
        [
            ffmpeg_path,
            "-y",
            "-hide_banner",
            "-i",
            str(in_wav),
            "-af",
            f"{LOUDNORM_SPEC}:print_format=json",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        timeout=300,
    )
    stats1 = extract_last_loudnorm_json(p1.stderr) if p1.returncode == 0 else None
    if stats1 is not None:
        raw_i = float(stats1["input_i"])
        raw_tp = float(stats1["input_tp"])
        raw_lra = float(stats1["input_lra"])
        raw_thresh = float(stats1["input_thresh"])
        raw_offset = float(stats1["target_offset"])
        if all(math.isfinite(v) for v in (raw_i, raw_tp, raw_lra, raw_thresh, raw_offset)):
            af2 = (
                f"{LOUDNORM_SPEC}"
                f":measured_I={raw_i:.2f}"
                f":measured_TP={raw_tp:.2f}"
                f":measured_LRA={raw_lra:.2f}"
                f":measured_thresh={raw_thresh:.2f}"
                f":offset={raw_offset:.2f}"
                ":linear=true:print_format=json"
            )
            p2 = subprocess.run(
                [
                    ffmpeg_path,
                    "-y",
                    "-hide_banner",
                    "-i",
                    str(in_wav),
                    "-af",
                    af2,
                    "-ac",
                    "1",
                    "-ar",
                    str(sr),
                    "-c:a",
                    "pcm_s24le",
                    str(out_wav),
                ],
                capture_output=True,
                text=True,
                timeout=300,
            )
            stats2 = extract_last_loudnorm_json(p2.stderr) if p2.returncode == 0 else None
            if stats2 is not None and out_wav.is_file():
                mastered, _ = read_wav_mono_f64(out_wav)
                return mastered, {
                    "mode": f"two-pass loudnorm ({stats2.get('normalization_type', 'linear')})",
                    "input_i": f"{raw_i:.2f} LUFS",
                    "output_i": f"{float(stats2.get('output_i', TARGET_LUFS)):.2f} LUFS",
                    "output_tp": f"{float(stats2.get('output_tp', TARGET_TP)):.2f} dBTP",
                }

    # Fixed linear fallback if loudnorm JSON failed
    _, p85 = measure_noise_and_speech(audio, sr)
    gain_db = max(-6.0, min(18.0, -14.0 - p85))
    mastered = soft_limiter(audio * (10.0 ** (gain_db / 20.0)), ceiling_db=-1.5)
    return mastered, {
        "mode": f"linear gain fallback ({gain_db:+.1f} dB)",
        "input_i": "n/a",
        "output_i": f"{measure_noise_and_speech(mastered, sr)[1]:.1f} dBFS p85",
        "output_tp": "-1.5 dBFS",
    }


def apply_edge_fades(audio: np.ndarray, fade_in_s: float = 0.015, fade_out_s: float = 0.040, sr: int = SAMPLE_RATE) -> np.ndarray:
    x = audio.copy()
    fi = min(x.size, int(round(fade_in_s * sr)))
    fo = min(x.size, int(round(fade_out_s * sr)))
    if fi > 1:
        x[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float64)
    if fo > 1:
        x[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float64)
    return x


def print_uniformity_report(audio: np.ndarray, sr: int = SAMPLE_RATE) -> None:
    win = 20 * sr
    p85s: list[float] = []
    print("[enhance] 20s-window speech uniformity (p85 active RMS dBFS):")
    for s in range(0, audio.size, win):
        seg = audio[s : min(audio.size, s + win)]
        if seg.size < sr:
            continue
        p15, p85 = measure_noise_and_speech(seg, sr)
        p85s.append(p85)
        print(f"   {s/sr:5.0f}s - {min(audio.size, s+win)/sr:5.0f}s | speech p85={p85:5.1f} dBFS | floor p15={p15:5.1f} dBFS")
    if p85s:
        print(f"   spread: min={min(p85s):.1f}, median={float(np.median(p85s)):.1f}, max={max(p85s):.1f} dBFS (span {max(p85s)-min(p85s):.1f} dB)")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--intro", default="", help="Optional clean intro recording (e.g. Dec_29_at_14_22.m4a)")
    ap.add_argument("--main", required=True, help="Main full voiceover recording (e.g. assets/voiceover.m4a)")
    ap.add_argument("--out-wav", required=True, help="Output 48 kHz stereo PCM WAV path")
    ap.add_argument("--out-16k", required=True, help="Output 16 kHz mono PCM WAV path for Whisper")
    ap.add_argument("--ffmpeg", required=True, help="Path to FFmpeg binary")
    args = ap.parse_args()

    main_path = Path(args.main).resolve()
    intro_path = Path(args.intro).resolve() if args.intro else None
    out_wav = Path(args.out_wav).resolve()
    out_16k = Path(args.out_16k).resolve()
    ffmpeg_path = str(Path(args.ffmpeg).resolve())

    with tempfile.TemporaryDirectory(prefix="enhance_vo_") as td:
        tmp_dir = Path(td)
        main_audio = decode_to_mono_48k(ffmpeg_path, main_path, tmp_dir, "main")
        main_dur_s = main_audio.size / SAMPLE_RATE
        print(f"[enhance] Loaded main: {main_path.name} ({main_dur_s:.2f}s)")

        # Detect quiet/loud mic boundary in main recording
        loud_idx = detect_loud_regime_boundary(main_audio, SAMPLE_RATE)
        has_two_regimes = 10 * SAMPLE_RATE < loud_idx < main_audio.size - 10 * SAMPLE_RATE

        if intro_path and intro_path.is_file():
            intro_audio = decode_to_mono_48k(ffmpeg_path, intro_path, tmp_dir, "intro")
            intro_dur_s = intro_audio.size / SAMPLE_RATE
            print(f"[enhance] Loaded intro: {intro_path.name} ({intro_dur_s:.2f}s)")

            intro_lead = find_leading_speech_sample(intro_audio, SAMPLE_RATE, keep_lead_sec=0.12)
            # In Dec_29_at_14_22.m4a, 'locked in.' ends right around 48.10-48.60s
            intro_end = find_end_of_speech_in_window(
                intro_audio, max(0.0, intro_dur_s - 5.5), min(intro_dur_s, 49.0), SAMPLE_RATE, tail_pad_s=0.14
            )
            intro_clip = intro_audio[intro_lead:intro_end]

            # In Dec_29_at_14_02.m4a, 'Fuel' starts right around 44.75-44.95s after 'locked in.'
            fuel_onset = find_onset_of_fuel(main_audio, 44.30, 45.25, SAMPLE_RATE)
            print(
                f"[enhance] Splice plan: intro [{intro_lead/SAMPLE_RATE:.2f}s .. {intro_end/SAMPLE_RATE:.2f}s] "
                f"({intro_clip.size/SAMPLE_RATE:.2f}s) + 0.22s pause + main [{fuel_onset/SAMPLE_RATE:.2f}s .. {main_dur_s:.2f}s]"
            )
            if has_two_regimes:
                sec_a_raw = crossfade_join(intro_clip, main_audio[fuel_onset:loud_idx], gap_sec=0.22, fade_sec=0.018)
                sec_b_raw = main_audio[loud_idx:]
            else:
                sec_a_raw = crossfade_join(intro_clip, main_audio[fuel_onset:], gap_sec=0.22, fade_sec=0.018)
                sec_b_raw = np.array([], dtype=np.float64)
        else:
            print("[enhance] Single-file mode (no intro splice).")
            if has_two_regimes:
                sec_a_raw = main_audio[:loud_idx]
                sec_b_raw = main_audio[loud_idx:]
            else:
                sec_a_raw = main_audio
                sec_b_raw = np.array([], dtype=np.float64)

        if sec_b_raw.size > 0:
            print(
                f"[enhance] Split regimes at {loud_idx/SAMPLE_RATE:.2f}s of main "
                f"(Section A quiet={sec_a_raw.size/SAMPLE_RATE:.2f}s, Section B loud={sec_b_raw.size/SAMPLE_RATE:.2f}s)"
            )
            sec_a_clean = match_section_rms(denoise_section(sec_a_raw, True, "Section A (quiet)", SAMPLE_RATE), -17.0)
            sec_b_clean = match_section_rms(denoise_section(sec_b_raw, False, "Section B (loud)", SAMPLE_RATE), -17.0)
            stitched = crossfade_join(sec_a_clean, sec_b_clean, gap_sec=0.0, fade_sec=0.018)
        else:
            stitched = match_section_rms(denoise_section(sec_a_raw, False, "Full track", SAMPLE_RATE), -17.0)

        spliced_dur_s = stitched.size / SAMPLE_RATE
        print(f"[enhance] Spliced + denoised duration: {spliced_dur_s:.2f}s")

        # Broadcast warmth, EQ, harmonic richness & dual-stage compression
        shaped = apply_broadcast_vocal_chain(stitched, SAMPLE_RATE)

        # Speech-aware soft noise gate (-28 dB in pauses)
        gated, active_frames = apply_speech_soft_gate(shaped, SAMPLE_RATE)

        # Trim pauses > 0.45s down to 0.22s with raised-cosine crossfades
        trimmed, n_cuts, removed_s = trim_long_pauses(gated, active_frames, SAMPLE_RATE)
        print(
            f"[enhance] Pause trim: {spliced_dur_s:.2f}s -> {trimmed.size/SAMPLE_RATE:.2f}s "
            f"(removed {removed_s:.2f}s across {n_cuts} cuts)"
        )

        # Two-pass linear FFmpeg loudnorm (-14 LUFS / -1.5 dBTP)
        mastered, ln_info = apply_two_pass_loudnorm(ffmpeg_path, trimmed, tmp_dir, SAMPLE_RATE)
        mastered = apply_edge_fades(soft_limiter(mastered, ceiling_db=-1.5), 0.015, 0.040, SAMPLE_RATE)

        print(
            f"[enhance] Loudness master: {ln_info['mode']} | input={ln_info['input_i']} -> "
            f"output={ln_info['output_i']} | true peak={ln_info['output_tp']}"
        )
        print_uniformity_report(mastered, SAMPLE_RATE)

        write_wav_pcm16(out_wav, mastered, SAMPLE_RATE, stereo=True)
        audio_16k = resample_poly(mastered, 1, 3)
        write_wav_pcm16(out_16k, audio_16k, 16_000, stereo=False)

        print(
            f"[enhance] PASS: {out_wav} ({mastered.size/SAMPLE_RATE:.2f}s, 48kHz stereo PCM) "
            f"& {out_16k} (16kHz mono PCM)"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
