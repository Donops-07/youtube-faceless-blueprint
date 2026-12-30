#!/usr/bin/env python3
"""Align word-level timestamps on voiceover_clean.wav using faster-whisper base.en int8."""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path
from typing import List

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
from scipy.signal import resample_poly

FPS = 30
TARGET_SR = 16000


def format_srt_time(seconds: float) -> str:
    total_ms = max(0, int(round(seconds * 1000)))
    hours = total_ms // 3_600_000
    mins = (total_ms % 3_600_000) // 60_000
    secs = (total_ms % 60_000) // 1000
    ms = total_ms % 1000
    return f"{hours:02d}:{mins:02d}:{secs:02d},{ms:03d}"


def wrap_srt_text(text: str, max_chars: int = 42) -> str:
    words = [w for w in text.strip().split() if w]
    if not words:
        return ""
    joined = " ".join(words)
    if len(joined) <= max_chars:
        return joined

    target = math.ceil(len(joined) / 2)
    best_idx = 1
    best_diff = 10**9
    cur = 0
    for i in range(len(words) - 1):
        cur += len(words[i]) + (1 if i > 0 else 0)
        diff = abs(cur - target)
        if diff < best_diff:
            best_diff = diff
            best_idx = i + 1
    return " ".join(words[:best_idx]) + "\n" + " ".join(words[best_idx:])


def write_srt(words: List[dict], srt_path: Path) -> int:
    cues = []
    bucket: List[dict] = []
    char_count = 0

    def flush() -> None:
        nonlocal bucket, char_count
        if not bucket:
            return
        start = float(bucket[0]["start"])
        end = max(start + 0.5, float(bucket[-1]["end"]))
        text = " ".join(str(w["word"]).strip() for w in bucket).strip()
        for p in [",", ".", ";", "!", "?", ":"]:
            text = text.replace(f" {p}", p)
        if text:
            cues.append((start, end, text))
        bucket = []
        char_count = 0

    for w in words:
        if bucket and float(w["start"]) - float(bucket[-1]["end"]) > 0.65:
            flush()
        bucket.append(w)
        char_count += len(str(w["word"])) + 1
        dur = float(w["end"]) - float(bucket[0]["start"])
        ends_sent = str(w["word"]).strip().endswith((".", "?", "!"))
        if ends_sent and len(bucket) >= 4:
            flush()
        elif char_count >= 72 or len(bucket) >= 12 or dur >= 4.2:
            flush()
    flush()

    blocks = [
        f"{idx}\n{format_srt_time(s)} --> {format_srt_time(e)}\n{wrap_srt_text(t)}"
        for idx, (s, e, t) in enumerate(cues, start=1)
    ]
    srt_path.parent.mkdir(parents=True, exist_ok=True)
    srt_path.write_text("\n\n".join(blocks) + "\n", encoding="utf-8")
    return len(cues)


def main() -> None:
    if len(sys.argv) < 4:
        print("Usage: align-spotify-whisper.py <input_wav> <output_json> <output_srt> [model_name]")
        sys.exit(1)

    input_wav = Path(sys.argv[1])
    output_json = Path(sys.argv[2])
    output_srt = Path(sys.argv[3])
    model_name = sys.argv[4] if len(sys.argv) >= 5 else "base.en"

    audio, sr = sf.read(str(input_wav), dtype="float32")
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    duration = float(len(audio) / sr)

    if sr != TARGET_SR:
        g = int(np.gcd(TARGET_SR, sr))
        up = TARGET_SR // g
        down = sr // g
        audio_16k = resample_poly(audio, up, down).astype(np.float32)
    else:
        audio_16k = audio.astype(np.float32)

    print(f"[whisper-align] Loaded {input_wav} ({duration:.3f}s, {sr}Hz -> 16kHz in memory)")
    print(f"[whisper-align] Running faster-whisper model={model_name} (cpu, int8)...")
    model = WhisperModel(model_name, device="cpu", compute_type="int8")

    raw_segments, info = model.transcribe(
        audio_16k,
        language="en",
        word_timestamps=True,
        beam_size=1,
        vad_filter=False,
    )

    segments_out = []
    words_out = []
    seg_id = 0
    for seg in raw_segments:
        seg_id += 1
        seg_words = []
        for w in seg.words or []:
            tok = w.word.strip()
            if not tok:
                continue
            ws = max(0.0, float(w.start))
            we = max(ws + 0.02, float(w.end))
            entry = {
                "word": tok,
                "start": round(ws, 3),
                "end": round(we, 3),
                "startFrame": int(round(ws * FPS)),
                "endFrame": int(round(we * FPS)),
                "probability": round(float(getattr(w, "probability", 1.0)), 4),
            }
            seg_words.append(entry)
            words_out.append(
                {
                    "word": tok,
                    "start": entry["start"],
                    "end": entry["end"],
                    "startFrame": entry["startFrame"],
                    "endFrame": entry["endFrame"],
                }
            )
        seg_start = float(seg.start)
        seg_end = float(seg.end)
        seg_text = seg.text.strip()
        segments_out.append(
            {
                "id": seg_id,
                "start": round(seg_start, 3),
                "end": round(seg_end, 3),
                "startFrame": int(round(seg_start * FPS)),
                "endFrame": int(round(seg_end * FPS)),
                "text": seg_text,
                "words": seg_words,
            }
        )
        print(f"  [{seg_id:02d}] {seg_start:6.2f}s - {seg_end:6.2f}s | {seg_text}")

    payload = {
        "language": getattr(info, "language", "en"),
        "duration": round(duration, 4),
        "fps": FPS,
        "durationInFrames": int(math.ceil(duration * FPS)) + 45,
        "model": model_name,
        "segments": segments_out,
        "words": words_out,
    }
    output_json.parent.mkdir(parents=True, exist_ok=True)
    output_json.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")

    cue_count = write_srt(words_out, output_srt)
    print(
        f"[whisper-align] DONE: {len(segments_out)} segments, {len(words_out)} words, "
        f"{cue_count} SRT cues | duration={duration:.3f}s ({payload['durationInFrames']} frames @ {FPS}fps)"
    )
    print(f"[whisper-align] Wrote -> {output_json}")
    print(f"[whisper-align] Wrote -> {output_srt}")


if __name__ == "__main__":
    main()
