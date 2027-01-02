# youtube-faceless-blueprint

Local code-driven YouTube explainer studio supporting two channels — **Drawn-Logic** and **OpsSkill-AI** — powered by [Remotion](https://www.remotion.dev/) `4.0.551`, bundled FFmpeg, **Phonon 31M (`ptts`, Apache 2.0)** narration, and local Whisper transcription (`base.en` / `tiny.en`).

## Channels

- **Drawn-Logic (`@drawnlogiclab`)** — Hand-drawn paper-sketchbook math explainers (`AirplaneSeatExplainer`, `AirplaneSeatShort`, `MoneyFlowTest`, `DrawnLogicSketchTest`, `DrawnLogic-ChannelIntro`, `DrawnLogic-SubscribeOutro`) using `roughjs`, `@remotion/paths`, and `@remotion/google-fonts`. Includes reusable brand & retention components:
  - `src/lib/drawEngine.ts` + `SketchPathGroup`, `SketchDrawSvg`, `SketchText`, `SketchCard` (pure self-drawing ink engine: stroke-by-stroke outlines → hachure scribbles/marker-sweep fills → left-to-right ink text writing, no visible pen/hand)
  - `src/config/drawnLogicBrand.ts` + `assets/drawn-logic/brand/voice-config.json` (canonical logo, channel profile screenshot, Subscribe button bounding box, and default **Miles** voice config)
  - `PaperBackground` (cached SVG dot-grid tile + optional `showBrandLogo` top-right branding)
  - `CabinPassengerSimulation` (clutter-free 2-seat cabin cutaway + cruising narrowbody jetliner)
  - `KeywordArtifactPop` (bottom-left keyword-synced sketchbook artifact badges)
  - `SubscribeOutroCard` + `DrawnLogic-ChannelIntro` / `DrawnLogic-SubscribeOutro`
  - `SfxCue` + `scripts/generate-drawn-audio.mjs` (120 BPM sketchbook music loop + 7 tactile SFX + brand staging)
- **OpsSkill-AI** — Dark-charcoal blueprint AI workflow explainers (`OpsSkillEp01Starter`, `OpsSkill-ChannelIntro`, `OpsSkill-SubscribeOutro`, `OpsSkill-EP01-AIWriting`) with reusable brand intro/outro components, transcript-synced animations, speech-leveling utilities, and synthesized UI sound effects.

## Default Narrator Voice (Drawn-Logic)

All new Drawn-Logic episodes default to **Miles** via **Phonon 31M** (`uvx ptts --lang en -v Miles`, Apache 2.0), configured centrally in:

- `assets/drawn-logic/brand/voice-config.json` (source of truth read by Python scripts)
- `src/config/drawnLogicBrand.ts` (TypeScript mirror for Remotion compositions)

Defaults: `engine: "ptts"`, `model: "phonon-31m-en"`, `lang: "en"`, `defaultVoice: "Miles"`, `sampleRate: 48000`, `targetLufs: -13.5`, `truePeakDb: -1.2`, `baseSeed: 140680`, pacing (`hookGapSec: 0.13`, `chunkGapSec: 0.2`, `actGapSec: 0.36`).

## Building Subsequent Drawn-Logic Videos

1. **Copy the episode script template:**
   ```bash
   cp scripts/episodes/TEMPLATE.md scripts/episodes/my-next-video.md
   ```
   Use `# Act 1`–`# Act 4` headings with blank-line separated spoken paragraphs (JSON scripts matching `scripts/episodes/airplane-seats.json` are also supported).
2. **Generate mastered voiceover (Miles) + Whisper word timestamps & SRT:**
   ```bash
   npm run voice:ptts -- --script scripts/episodes/my-next-video.md --dry-run
   npm run voice:ptts -- --script scripts/episodes/my-next-video.md --sync-whisper
   ```
3. **Stage Drawn-Logic audio & brand assets, verify math/types, and render resumably:**
   ```bash
   npm run audio:drawn-sfx
   npm run verify:math
   npm run typecheck
   npm run render:chunked -- --comp AirplaneSeatExplainer --out out/airplane-seat-explainer.mp4
   ```
   `scripts/render-chunked.mjs` defaults to `--concurrency=1` for 8 GB RAM laptops (`remotion.config.ts` stays at `1`) and supports `--chunk-size`, `--max-chunks`, `--browser-executable`, `--gl`, `--scale`, and `--stitch-only` for resumable cloud or local renders.

## Key Commands

| Command | Description |
| --- | --- |
| `npm run studio` | Launch Remotion Studio (`src/index.ts`) |
| `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run verify:math` | Verify integer-cent math invariants (`scripts/verify-math.mjs`) |
| `npm run voice:ptts` | Synthesize default episode (`airplane-seats.json`) with Miles (`ptts`) |
| `npm run voice:ptts:sync` | Synthesize with Miles and run Whisper `base.en` timestamp sync |
| `npm run audio:drawn-sfx` | Generate Drawn-Logic 120 BPM groove + 7 SFX WAVs and stage brand assets |
| `npm run audio:prep` | Prep external voiceover from `./assets` and run Whisper sync |
| `npm run audio:generate` | Generate test audio via bundled FFmpeg |
| `npm run whisper:setup` | Set up local Whisper.cpp |
| `npm run render:chunked` | Generic resumable chunked renderer (defaults to `--concurrency=1`) |
| `npm run render:test` | Render `MoneyFlowTest` test composition |
| `npm run render:sketch-stills` | Render Drawn-Logic sketchbook verification stills |
| `npm run render:sketch-test` | Render `DrawnLogicSketchTest` (10s @ 24 FPS) |
| `npm run render:drawn-logic-brand` | Render standalone Drawn-Logic intro (`3.5s`) and subscribe outro (`5.5s`) MP4s |
| `npm run render:drawn-logic-intro` | Render standalone `DrawnLogic-ChannelIntro` MP4 |
| `npm run render:drawn-logic-outro` | Render standalone `DrawnLogic-SubscribeOutro` MP4 |
| `npm run voice:clean -- --channel opsskill-ai --episode ep01` | Run local voiceover denoising, pause trimming, loudness leveling, and Whisper transcript generation |
| `npm run render:opsskill-brand` | Render standalone OpsSkill-AI intro (`3.5s`) and subscribe outro (`5.5s`) MP4s |
| `npm run render:opsskill-intro` | Render standalone `OpsSkill-ChannelIntro` MP4 |
| `npm run render:opsskill-outro` | Render standalone `OpsSkill-SubscribeOutro` MP4 |
| `npm run render:opsskill-ep01-preview` | Render OpsSkill-AI EP01 15s preview and verification stills |
| `npm run render:opsskill-ep01` | Render full OpsSkill-AI EP01 video |
| `npm run verify:all` | Run typecheck, audio generation, and test render |

## Notes on Ignored / Regenerable Artifacts

To keep the repository lightweight and free of runtime artifacts, the following are excluded via `.gitignore`:

- `node_modules/`, `.venv/`, `whisper.cpp/`, `tmp/`, `__pycache__/`, `*.pyc`, `*.pyo`
- `out/` (rendered videos, previews, stills, cut logs, captions)
- `public/opsskill-ai/`, `public/drawn-logic/`, `public/voiceover.wav` (staged/regenerable media copies synced by scripts)
- `assets/airplane-seats/`, `assets/voiceover*.m4a`, `test_*.wav`, `test_*.mp4` (raw/test audio)
- `**/_working_raw.wav` and `**/voiceover_clean.wav`
