#!/usr/bin/env python3
"""Deepen and slightly slow down synthesized voiceover with gentle chest warmth."""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfiltfilt


def deepen_and_slow_voice(
    input_wav: str,
    output_wav: str,
    speed_ratio: float = 0.93,  # 0.93 = ~7% slower AND ~1.25 semitones deeper (try 0.91-0.95)
    warmth_db: float = 2.0,     # subtle low-end chest warmth around 120-220 Hz
) -> None:
    audio, sr = sf.read(input_wav, dtype="float32")
    if audio.ndim > 1:
        audio = audio.mean(axis=1)

    # 1. Varispeed resample: slows delivery AND naturally deepens vocal formants cleanly
    up = 1000
    down = int(round(1000 * speed_ratio))
    deep_audio = resample_poly(audio, up, down).astype(np.float32)

    # 2. Gentle chest warmth boost (low-shelf approximation via parallel lowpass blend)
    sos_low = butter(2, 220, btype="lowpass", fs=sr, output="sos")
    low_band = sosfiltfilt(sos_low, deep_audio)
    boost_gain = (10 ** (warmth_db / 20.0)) - 1.0
    warmed = deep_audio + (low_band * boost_gain)

    # 3. Highpass at 65 Hz to keep bass clean (no rumble) + soft peak limit at -1.5 dBFS
    sos_hp = butter(2, 65, btype="highpass", fs=sr, output="sos")
    warmed = sosfiltfilt(sos_hp, warmed).astype(np.float32)

    peak = np.max(np.abs(warmed)) + 1e-9
    target_peak = 10 ** (-1.5 / 20.0)
    if peak > target_peak:
        warmed = warmed * (target_peak / peak)

    out_path = Path(output_wav)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    # Write stereo PCM_16 WAV for consistent Remotion playback across platforms.
    stereo = np.column_stack((warmed, warmed))
    sf.write(str(out_path), stereo, sr, subtype="PCM_16")

    dur_in = len(audio) / sr
    dur_out = len(warmed) / sr
    rms_db = 20.0 * np.log10(float(np.sqrt(np.mean(warmed ** 2) + 1e-12)))
    peak_db = 20.0 * np.log10(float(np.max(np.abs(warmed)) + 1e-12))
    print(
        f"[deepen-vo] {input_wav} ({dur_in:.2f}s) -> {output_wav} ({dur_out:.2f}s) "
        f"@ {sr}Hz stereo | RMS={rms_db:.2f} dBFS | Peak={peak_db:.2f} dBFS"
    )


def main() -> None:
    if len(sys.argv) < 3:
        print("Usage: deepen-voiceover.py <input_wav> <output_wav> [speed_ratio] [warmth_db]")
        sys.exit(1)
    in_wav = sys.argv[1]
    out_wav = sys.argv[2]
    speed_ratio = float(sys.argv[3]) if len(sys.argv) >= 4 else 0.93
    warmth_db = float(sys.argv[4]) if len(sys.argv) >= 5 else 2.0
    deepen_and_slow_voice(in_wav, out_wav, speed_ratio=speed_ratio, warmth_db=warmth_db)


if __name__ == "__main__":
    main()
