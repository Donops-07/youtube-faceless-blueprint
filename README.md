# youtube-faceless-blueprint

Local code-driven YouTube explainer studio supporting two channels — **Drawn-Logic** and **OpsSkill-AI** — powered by [Remotion](https://www.remotion.dev/) `4.0.551`, bundled FFmpeg, and local `faster-whisper` transcription.

## Channels

- **Drawn-Logic** — Hand-drawn sketchbook payment-math explainers (`MoneyFlowTest`, `DrawnLogicSketchTest`, `DrawnLogic-ChannelIntro`, `DrawnLogic-SubscribeOutro`) using `roughjs`, `@remotion/paths`, `@remotion/google-fonts`, and reusable brand intro/outro components.
- **OpsSkill-AI** — Dark-charcoal blueprint AI workflow explainers (`OpsSkillEp01Starter`, `OpsSkill-ChannelIntro`, `OpsSkill-SubscribeOutro`, `OpsSkill-EP01-AIWriting`) with reusable brand intro/outro components, transcript-synced animations, speech-leveling utilities, and synthesized UI sound effects.

## Project Structure

```text
.
├── assets/
│   ├── drawn-logic/             # Drawn-Logic media assets
│   ├── opsskill-ai/
│   │   ├── brand/               # Permanent channel logo and subscribe screenshot
│   │   └── ep01/                # Episode 1 raw audio (generated WAVs are gitignored)
│   └── test_audio.wav
├── public/
│   └── test_audio.wav           # Remotion static audio (public/opsskill-ai/ is gitignored)
├── scripts/                     # Build, audio, FFmpeg locator, and render scripts
├── src/
│   ├── Root.tsx                 # Remotion compositions grouped by channel folder
│   └── channels/
│       └── opsskill-ai/         # Theme, components, transcripts, and episode timelines
├── clean_voice.py               # Local voiceover cleanup pipeline (denoise, gate, EQ, Whisper)
├── package.json
├── remotion.config.ts           # Configured with Config.setConcurrency(1) for 8 GB RAM laptops
└── tsconfig.json
```

## Quick Start

### 1. Install Dependencies

- **Node.js `>=20.0.0`**

```powershell
npm install
```

- **Python `3.12` (`.venv`)** for local voiceover cleanup (`clean_voice.py`):

  Install `numpy`, `scipy`, `soundfile`, `noisereduce`, and `faster-whisper` inside `.venv`.

### 2. Key Commands

| Command | Description |
| --- | --- |
| `npm run studio` | Launch Remotion Studio (`src/index.ts`) |
| `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run audio:generate` | Generate test audio via bundled FFmpeg |
| `npm run whisper:setup` | Set up local Whisper.cpp |
| `npm run render:test` | Render `MoneyFlowTest` test composition |
| `npm run render:sketch-stills` | Render Drawn-Logic sketchbook verification stills |
| `npm run render:sketch-test` | Render `DrawnLogicSketchTest` (10s @ 24 FPS) |
| `npm run render:drawn-logic-brand` | Prepare brand SFX and render both standalone Drawn-Logic intro (`3.5s`) and subscribe outro (`5.5s`) MP4s |
| `npm run render:drawn-logic-intro` | Render standalone `DrawnLogic-ChannelIntro` MP4 (`out/drawn-logic/brand/drawn_logic_intro_3.5s.mp4`) |
| `npm run render:drawn-logic-outro` | Render standalone `DrawnLogic-SubscribeOutro` MP4 (`out/drawn-logic/brand/drawn_logic_subscribe_outro.mp4`) |
| `npm run voice:clean -- --channel opsskill-ai --episode ep01` | Run local voiceover denoising, pause trimming, loudness leveling, and Whisper transcript generation |
| `npm run render:opsskill-brand` | Prepare brand SFX and render both standalone OpsSkill-AI intro (`3.5s`) and subscribe outro (`5.5s`) MP4s |
| `npm run render:opsskill-intro` | Render standalone `OpsSkill-ChannelIntro` MP4 (`out/opsskill-ai/brand/opsskill_intro_3.5s.mp4`) |
| `npm run render:opsskill-outro` | Render standalone `OpsSkill-SubscribeOutro` MP4 (`out/opsskill-ai/brand/opsskill_subscribe_outro.mp4`) |
| `npm run render:opsskill-ep01-preview` | Render OpsSkill-AI EP01 15s preview and verification stills |
| `npm run render:opsskill-ep01` | Render full OpsSkill-AI EP01 video |
| `npm run verify:all` | Run typecheck, audio generation, and test render |

## Notes on Ignored / Regenerable Artifacts

To keep the repository lightweight and free of runtime artifacts, the following are excluded via `.gitignore`:

- `node_modules/`, `.venv/`, `whisper.cpp/`, `__pycache__/`, `*.pyc`, `*.pyo`
- `out/` (rendered videos, previews, stills, cut logs, captions)
- `public/opsskill-ai/` and `public/drawn-logic/` (staged media copies synced by render scripts)
- `**/_working_raw.wav` and `**/voiceover_clean.wav` (large intermediate/regenerable audio produced by `clean_voice.py`)
