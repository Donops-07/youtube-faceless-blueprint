#!/usr/bin/env python3
"""
Synthesize Drawn Logic episode voiceovers using Phonon 31M
(ptts, default Apache 2.0 English model, default voice: Miles).

Defaults are loaded from assets/drawn-logic/brand/voice-config.json so all
subsequent episodes share the same narrator, loudness, and pacing.

Usage examples:
  python3 scripts/generate-ptts-voiceover.py --dry-run
  python3 scripts/generate-ptts-voiceover.py --script scripts/episodes/my-video.md --sync-whisper
  python3 scripts/generate-ptts-voiceover.py --list-voices

Outputs (configurable via flags):
  - public/voiceover.wav (48 kHz, stereo, PCM16 WAV, two-pass linear loudnorm)
  - tmp/voiceover-16k.wav (16 kHz, mono, PCM16 WAV for Whisper base.en)
  - tmp/ptts_chunk_timings.json (exact chunk start/end seconds)
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import time
import wave
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parent.parent
VOICE_CONFIG_PATH = ROOT / "assets" / "drawn-logic" / "brand" / "voice-config.json"
DEFAULT_SCRIPT_PATH = ROOT / "scripts" / "episodes" / "airplane-seats.json"
DEFAULT_CHUNKS_DIR = ROOT / "tmp" / "ptts_chunks"
DEFAULT_OUT_WAV_48K = ROOT / "public" / "voiceover.wav"
DEFAULT_OUT_WAV_16K = ROOT / "tmp" / "voiceover-16k.wav"
DEFAULT_OUT_TIMINGS = ROOT / "tmp" / "ptts_chunk_timings.json"
FFMPEG_BUNDLED = ROOT / "node_modules" / "@remotion" / "compositor-linux-x64-gnu" / "ffmpeg"

FALLBACK_VOICE_CONFIG: Dict[str, Any] = {
    "channel": "Drawn Logic",
    "handle": "@drawnlogiclab",
    "engine": "ptts",
    "model": "phonon-31m-en",
    "license": "Apache-2.0",
    "lang": "en",
    "defaultVoice": "Miles",
    "sampleRate": 48_000,
    "targetLufs": -13.5,
    "truePeakDb": -1.2,
    "baseSeed": 140680,
    "pacing": {
        "actGapSec": 0.36,
        "hookGapSec": 0.13,
        "chunkGapSec": 0.20,
    },
}

DEFAULT_SCRIPT_CHUNKS: List[Tuple[int, str]] = [
    (1, "You paid six hundred eighty dollars for seat fourteen B. The person right next to you in fourteen A paid one hundred forty dollars."),
    (1, "Same legroom. Same flight."),
    (1, "You'd swear the airline is cheating you. They're not."),
    (1, "Remove just ten expensive tickets, and this packed plane loses money."),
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


def load_script_chunks(script_path: Optional[Path]) -> Tuple[str, List[Tuple[int, str]], Dict[str, Any]]:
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

        chunks: List[Tuple[int, str]] = []
        for item in items:
            if isinstance(item, dict):
                act = int(item.get("act", 1))
                text = str(item.get("text", "")).strip()
            elif isinstance(item, list) and len(item) == 2:
                act = int(item[0])
                text = str(item[1]).strip()
            else:
                raise ValueError(f"Invalid chunk entry in {target}: {item!r}")
            if text:
                chunks.append((act, text))
        if not chunks:
            raise ValueError(f"No spoken chunks found in {target}")
        return title, chunks, meta

    # Markdown or plain text: strip HTML comments, track "# Act N" headings, split on blank lines
    cleaned = re.sub(r"<!--.*?-->", "", raw, flags=re.DOTALL)
    title = target.stem
    current_act = 1
    chunks = []
    para_lines: List[str] = []

    def flush_para() -> None:
        nonlocal para_lines
        if para_lines:
            joined = " ".join(line.strip() for line in para_lines if line.strip())
            joined = re.sub(r"\s+", " ", joined).strip()
            if joined:
                chunks.append((current_act, joined))
            para_lines = []

    for line in cleaned.splitlines():
        stripped = line.strip()
        if not stripped:
            flush_para()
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

    if not chunks:
        raise ValueError(f"No spoken paragraphs found in {target}")
    return title, chunks, meta


def find_ffmpeg() -> str:
    if FFMPEG_BUNDLED.exists():
        return str(FFMPEG_BUNDLED)
    sys_ff = shutil.which("ffmpeg")
    if sys_ff:
        return sys_ff
    raise RuntimeError("Could not find bundled or system ffmpeg.")


def find_uvx() -> str:
    for candidate in [shutil.which("uvx"), "/opt/pipx/bin/uvx"]:
        if candidate and Path(candidate).exists():
            return str(candidate)
    raise RuntimeError("Could not find uvx binary.")


def read_wav_mono(path: Path) -> Tuple[np.ndarray, int]:
    with wave.open(str(path), "rb") as wf:
        sr = wf.getframerate()
        nch = wf.getnchannels()
        sw = wf.getsampwidth()
        nframes = wf.getnframes()
        raw = wf.readframes(nframes)
    if sw != 2:
        raise ValueError(f"Expected 16-bit PCM WAV, got {sw * 8}-bit in {path}")
    data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if nch > 1:
        data = data.reshape(-1, nch).mean(axis=1)
    return data, sr


def write_wav_pcm16(path: Path, samples: np.ndarray, sr: int, stereo: bool) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    clipped = np.clip(samples, -1.0, 1.0)
    pcm = np.round(clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2 if stereo else 1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        if stereo and pcm.ndim == 1:
            wf.writeframes(np.column_stack((pcm, pcm)).tobytes())
        else:
            wf.writeframes(pcm.tobytes())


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
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0.0, np.pi, n, dtype=np.float32))
    out = audio.copy()
    out[:n] *= ramp
    out[-n:] *= ramp[::-1]
    return out


def apply_studio_eq(audio: np.ndarray, sr: int) -> np.ndarray:
    # 75 Hz 2nd-order Butterworth high-pass (clean low-end rumble)
    sos_hp = signal.butter(2, 75.0 / (sr * 0.5), btype="highpass", output="sos")
    out = signal.sosfiltfilt(sos_hp, audio).astype(np.float32)

    # Gentle peaking warmth (+1.3 dB @ 165 Hz, Q=0.8) & presence (+1.6 dB @ 3.2 kHz, Q=1.0)
    def peaking_biquad(f0: float, gain_db: float, q: float) -> Tuple[np.ndarray, np.ndarray]:
        amp = 10.0 ** (gain_db / 40.0)
        w0 = 2.0 * np.pi * f0 / sr
        alpha = np.sin(w0) / (2.0 * q)
        b0 = 1.0 + alpha * amp
        b1 = -2.0 * np.cos(w0)
        b2 = 1.0 - alpha * amp
        a0 = 1.0 + alpha / amp
        a1 = -2.0 * np.cos(w0)
        a2 = 1.0 - alpha / amp
        return np.array([b0 / a0, b1 / a0, b2 / a0]), np.array([1.0, a1 / a0, a2 / a0])

    for f0, gdb, q in [(165.0, 1.3, 0.8), (3200.0, 1.6, 1.0)]:
        b, a = peaking_biquad(f0, gdb, q)
        out = signal.filtfilt(b, a, out).astype(np.float32)

    # Normalize RMS slightly before gentle broadcast soft-knee compression (keeps peaks crisp & rich)
    rms = float(np.sqrt(np.mean(out ** 2) + 1e-12))
    out = out * (0.22 / rms)
    # Gentle soft-knee warmth/density (preserves speech naturalness while lifting quiet syllables)
    out = np.tanh(out * 1.15).astype(np.float32) / float(np.tanh(1.15))

    # Peak safety before loudnorm
    peak = float(np.max(np.abs(out)) + 1e-9)
    if peak > 0.92:
        out *= 0.92 / peak
    return out


def two_pass_loudnorm(
    ffmpeg: str,
    in_wav: Path,
    out_48k: Path,
    out_16k: Path,
    target_sr: int,
    target_lufs: float,
    true_peak_db: float,
) -> None:
    # Pass 1: measure loudness JSON (NO afade, NO volumedetect!)
    cmd1 = [
        ffmpeg, "-y", "-hide_banner", "-i", str(in_wav),
        "-af", f"loudnorm=I={target_lufs}:TP={true_peak_db}:LRA=9:print_format=json",
        "-f", "null", "-",
    ]
    res1 = subprocess.run(cmd1, capture_output=True, text=True, check=True)
    stderr = res1.stderr
    j_start = stderr.rfind("{")
    j_end = stderr.rfind("}")
    if j_start < 0 or j_end <= j_start:
        raise RuntimeError(f"Could not parse loudnorm JSON from ffmpeg stderr:\n{stderr[-600:]}")
    stats = json.loads(stderr[j_start:j_end + 1])

    ln_filter = (
        f"loudnorm=I={target_lufs}:TP={true_peak_db}:LRA=9:linear=true"
        f":measured_I={stats['input_i']}"
        f":measured_LRA={stats['input_lra']}"
        f":measured_TP={stats['input_tp']}"
        f":measured_thresh={stats['input_thresh']}"
        f":offset={stats['target_offset']}"
    )

    out_48k.parent.mkdir(parents=True, exist_ok=True)
    out_16k.parent.mkdir(parents=True, exist_ok=True)

    # Pass 2: export stereo PCM16
    subprocess.run([
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(in_wav),
        "-af", ln_filter,
        "-ar", str(target_sr), "-ac", "2", "-c:a", "pcm_s16le",
        str(out_48k),
    ], check=True)

    # Export 16 kHz mono PCM16 for Whisper
    subprocess.run([
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(out_48k),
        "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le",
        str(out_16k),
    ], check=True)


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
    if not force and out_wav.exists() and out_wav.stat().st_size > 2000:
        return 0.0
    t0 = time.time()
    tmp_wav = out_wav.with_suffix(".tmp.wav")
    cmd = [
        uvx, "ptts",
        "--lang", lang,
        "-v", voice,
        "-s", str(base_seed + idx),
        "-o", str(tmp_wav),
        text,
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    tmp_wav.replace(out_wav)
    return time.time() - t0


def build_parser(cfg: Dict[str, Any]) -> argparse.ArgumentParser:
    pacing = cfg["pacing"]
    parser = argparse.ArgumentParser(
        description=(
            f"Synthesize Drawn Logic voiceovers with Phonon 31M (ptts, "
            f"default voice: {cfg['defaultVoice']}, lang: {cfg['lang']}, {cfg['license']})."
        )
    )
    parser.add_argument(
        "--script",
        type=Path,
        default=None,
        help="Path to episode script (.json, .md, or .txt). Defaults to scripts/episodes/airplane-seats.json.",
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
        help="Output 48 kHz stereo PCM16 WAV path (default: public/voiceover.wav).",
    )
    parser.add_argument(
        "--out-16k",
        type=Path,
        default=DEFAULT_OUT_WAV_16K,
        help="Output 16 kHz mono WAV path for Whisper (default: tmp/voiceover-16k.wav).",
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
        help=f"Silence gap between acts in seconds (default: {pacing['actGapSec']}).",
    )
    parser.add_argument(
        "--hook-gap",
        type=float,
        default=float(pacing["hookGapSec"]),
        help=f"Silence gap between Act 1 hook chunks in seconds (default: {pacing['hookGapSec']}).",
    )
    parser.add_argument(
        "--chunk-gap",
        type=float,
        default=float(pacing["chunkGapSec"]),
        help=f"Silence gap between chunks within Acts 2+ in seconds (default: {pacing['chunkGapSec']}).",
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
    title, script_chunks, meta = load_script_chunks(script_path)

    voice = args.voice
    lang = args.lang
    target_sr = int(cfg["sampleRate"])
    target_lufs = float(cfg["targetLufs"])
    true_peak_db = float(cfg["truePeakDb"])
    base_seed = int(args.seed if args.seed is not None else meta.get("seed", cfg["baseSeed"]))

    if args.chunks_dir is not None:
        chunks_dir = args.chunks_dir
    elif script_path is not None:
        chunks_dir = DEFAULT_CHUNKS_DIR / script_path.stem
    else:
        chunks_dir = DEFAULT_CHUNKS_DIR

    out_wav_48k = args.out
    out_wav_16k = args.out_16k
    out_timings = args.timings

    if args.dry_run:
        acts = sorted({act for act, _ in script_chunks})
        print(f"[ptts-vo] DRY RUN — no audio files written")
        print(f"  Title      : {title}")
        print(f"  Engine     : {cfg['engine']} ({cfg['model']}, {cfg['license']})")
        print(f"  Voice      : {voice} (lang={lang}, seed={base_seed})")
        print(f"  Mastering  : {target_sr} Hz stereo, I={target_lufs} LUFS, TP={true_peak_db} dBTP")
        print(f"  Pacing     : hook={args.hook_gap}s, chunk={args.chunk_gap}s, act={args.act_gap}s")
        print(f"  Chunks dir : {chunks_dir}")
        print(f"  Outputs    : {out_wav_48k} | {out_wav_16k} | {out_timings}")
        print(f"  Acts       : {acts} ({len(script_chunks)} chunks total)")
        for idx, (act, text) in enumerate(script_chunks, start=1):
            print(f"    [{idx:02d}/{len(script_chunks)}] Act {act} | {text[:72]}{'...' if len(text) > 72 else ''}")
        return

    uvx = find_uvx()
    ffmpeg = find_ffmpeg()
    chunks_dir.mkdir(parents=True, exist_ok=True)

    print(
        f"[ptts-vo] Synthesizing {len(script_chunks)} chunks for \"{title}\" "
        f"with Phonon 31M (voice={voice}, lang={lang}, seed={base_seed})..."
    )
    total_synth_sec = 0.0
    raw_chunks: List[Tuple[int, int, str, np.ndarray, int]] = []

    for idx, (act, text) in enumerate(script_chunks, start=1):
        wav_path = chunks_dir / f"chunk_{idx:02d}.wav"
        elapsed = synth_chunk(
            uvx, idx, text, wav_path, voice=voice, lang=lang, base_seed=base_seed, force=args.force
        )
        total_synth_sec += elapsed
        audio, sr = read_wav_mono(wav_path)
        trimmed = trim_chunk_edges(audio, sr, thresh_db=-45.0, pad_ms=25.0)
        trimmed = apply_cosine_fades(trimmed, sr, fade_ms=10.0)
        print(f"  [{idx:02d}/{len(script_chunks)}] Act {act} | {trimmed.size / sr:5.2f}s (gen {elapsed:4.1f}s) | {text[:56]}...")
        raw_chunks.append((idx, act, text, trimmed, sr))

    # Resample each chunk cleanly to target sample rate using scipy.signal.resample_poly
    pieces: List[np.ndarray] = []
    timings = []

    lead_in = np.zeros(int(target_sr * 0.06), dtype=np.float32)
    pieces.append(lead_in)
    cursor_samples = lead_in.size

    for i, (idx, act, text, audio, sr) in enumerate(raw_chunks):
        if sr != target_sr:
            gcd = int(np.gcd(target_sr, sr))
            up = target_sr // gcd
            down = sr // gcd
            audio_target = signal.resample_poly(audio, up, down).astype(np.float32)
        else:
            audio_target = audio

        start_sec = cursor_samples / target_sr
        pieces.append(audio_target)
        cursor_samples += audio_target.size
        end_sec = cursor_samples / target_sr

        timings.append({
            "index": idx,
            "act": act,
            "startSec": round(start_sec, 3),
            "endSec": round(end_sec, 3),
            "durationSec": round(end_sec - start_sec, 3),
            "text": text,
        })

        if i + 1 < len(raw_chunks):
            next_act = raw_chunks[i + 1][1]
            if next_act != act:
                gap_sec = args.act_gap
            elif act == 1:
                gap_sec = args.hook_gap
            else:
                gap_sec = args.chunk_gap
            gap = np.zeros(int(target_sr * gap_sec), dtype=np.float32)
            pieces.append(gap)
            cursor_samples += gap.size

    tail_pad = np.zeros(int(target_sr * 0.35), dtype=np.float32)
    pieces.append(tail_pad)
    full = np.concatenate(pieces)

    print(f"[ptts-vo] Mastering {full.size / target_sr:.2f}s stitched audio (EQ + two-pass loudnorm I={target_lufs} LUFS)...")
    eq_audio = apply_studio_eq(full, target_sr)
    pre_master = ROOT / "tmp" / "ptts_premaster_48k.wav"
    write_wav_pcm16(pre_master, eq_audio, target_sr, stereo=False)

    two_pass_loudnorm(
        ffmpeg, pre_master, out_wav_48k, out_wav_16k, target_sr=target_sr, target_lufs=target_lufs, true_peak_db=true_peak_db
    )

    # Pure Python PCM verification (no volumedetect!)
    master_16k, sr_16 = read_wav_mono(out_wav_16k)
    rms_db = 20.0 * np.log10(float(np.sqrt(np.mean(master_16k ** 2) + 1e-12)))
    peak_db = 20.0 * np.log10(float(np.max(np.abs(master_16k)) + 1e-12))

    act1_timings = [t["endSec"] for t in timings if t["act"] == 1]
    act1_end = max(act1_timings) if act1_timings else 0.0
    dur_sec = master_16k.size / sr_16

    out_timings.parent.mkdir(parents=True, exist_ok=True)
    out_timings.write_text(json.dumps(timings, indent=2) + "\n", encoding="utf-8")

    print(f"[ptts-vo] DONE in {total_synth_sec:.1f}s synth time.")
    print(f"[ptts-vo] Act 1 ends at: {act1_end:.2f}s | Total duration: {dur_sec:.2f}s ({int(np.ceil((dur_sec + 1.5) * 30))} frames @ 30 FPS)")
    print(f"[ptts-vo] Master levels: RMS={rms_db:.2f} dBFS | Peak={peak_db:.2f} dBFS")
    print(f"[ptts-vo] Outputs -> {out_wav_48k}, {out_wav_16k}, {out_timings}")

    if args.sync_whisper:
        prep_cmd = [
            "node",
            str(ROOT / "scripts" / "prep-audio.mjs"),
            "--transcribe-only",
            "--model", "base.en",
            "--output-audio", str(out_wav_48k),
            "--output-16k", str(out_wav_16k),
        ]
        if args.output_transcript is not None:
            prep_cmd.extend(["--output-transcript", str(args.output_transcript)])
        if args.output_srt is not None:
            prep_cmd.extend(["--output-srt", str(args.output_srt)])
        print(f"[ptts-vo] Running Whisper sync: {' '.join(prep_cmd)}")
        subprocess.run(prep_cmd, cwd=str(ROOT), check=True)


if __name__ == "__main__":
    main()
