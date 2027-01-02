# Studio Repository Rules

This single shared monorepo powers two separate YouTube channels using one Remotion, Python, FFmpeg, and Whisper engine. Never duplicate `.venv`, `node_modules`, or Whisper models, and never let one channel's edits or styling bleed into the other.

## Repository Layout
- `generate-ptts-voiceover.py` — Shared local TTS narration engine (Phonon 31M / Miles, pure `numpy`/`scipy`/`soundfile` broadcast DSP, dynamic `[PAUSE:x.x]` parsing).
- `clean_voice.py` — Phone voiceover cleanup ONLY. Never run on TTS output from `generate-ptts-voiceover.py`.
- `scripts/prep-episode-assets.mjs` — Captures `sites.txt` URLs via headless Edge, normalizes B-roll to 30 FPS CFR H.264 (`-an`), and mirrors assets into `public/`.
- `scripts/batch-render.mjs` — Crash-resumable sequential chapter renderer (`concurrency=1`) + lossless FFmpeg concat.
- `src/channels/drawn-logic/` — Drawn Logic channel components, data, and episodes.
- `src/channels/opsskill-ai/` — OpsSkill AI hybrid kit (`kit/`), data, and episodes.
- `assets/<channel>/<episode>/` — Source scripts, `sites.txt`, raw clips, and master `voiceover_clean.wav`.
- `public/<channel>/<episode>/` — Mirrored runtime assets served by Remotion `staticFile()`. Never point `staticFile()` at `./assets/`.

## Strict Channel Separation
1. **Drawn Logic (`drawn-logic`) — Warm Paper Sketchbook ONLY**
   - Canvas `#F5F2EB` with subtle 6% `#18181B` SVG dot grid, cards `#FFFDF9` with `2px solid #18181B` and `4px 4px 0 #18181B` offset ink shadow, Rough.js deterministic seeds, amber/yellow `#D97706`/`#FDE68A`, forest green `#15803D`, crimson `#DC2626`.
   - Default TTS speed: `0.925`.
   - **Never** use dark mode or dark navy pills for Drawn Logic.

2. **OpsSkill AI (`opsskill-ai`) — Dark-Mode AI Hybrid Documentary ONLY**
   - Focus: Explaining AI, models, architectures, benchmarks, and tools using real websites/papers/UIs (`BrowserSpotlight`), dark-mode diagrams (`DiagramFlow`, `TerminalProof`, `VerdictScoreboard`), and graded B-roll (`BrollChapterCard`).
   - Canvas `#111827` with 4% blueprint grid, cards `#1F2937` with `1px solid #374151`, emerald `#10B981`/`#22C55E`, off-white `#F9FAFB`, crimson `#EF4444`.
   - Default TTS speed: `0.945`.
   - Dark mode is exclusive to OpsSkill AI.

## Hardware, Audio & Render Guardrails (8 GB RAM Target)
- Keep `Config.setConcurrency(1)` in `remotion.config.ts` and `--concurrency=1` in render scripts.
- **Ban** CSS `backdrop-filter: blur()`, heavy multi-layer drop shadows, and per-frame SVG blur filters.
- Always set `gradientUnits="userSpaceOnUse"` on horizontal/vertical SVG `<line>` gradients.
- **Never** use FFmpeg `afade` (omitted in Remotion's slim bundled FFmpeg); use Remotion `<Audio volume={(f) => ...} />` or Python DSP instead.
- Do not regenerate `voiceover_clean.wav` or re-run Whisper if `<episode>_transcript.json` already exists. Use `faster-whisper` `base` or `small` in `int8` only.
- Final MP4 renders must pass `--image-format=png --color-space=bt709 --pixel-format=yuv420p`.
- **Verification Gate:** Always pass `npm run typecheck` and render a 10–15s preview clip + 3 mid-video PNG stills before any full render.

## Git & Cloud Sandbox Rules
- Never commit `.venv/`, `node_modules/`, `out/`, or large `.mp4`/`.wav`/`.mp3` blobs.
- Keep Python dependencies listed in `requirements.txt` so cloud sandboxes can install them temporarily without committing a virtual environment.
- Register channel compositions under separate `<Folder name="Drawn-Logic">` and `<Folder name="OpsSkill-AI">` containers in `src/Root.tsx`.