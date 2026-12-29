import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {locateFfmpeg} from './ffmpeg-locator.mjs';

const ROOT_DIR = process.cwd();
const BRAND_ASSETS_DIR = path.join(ROOT_DIR, 'assets', 'drawn-logic', 'brand');
const BRAND_PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'drawn-logic', 'brand');
const OUT_DIR = path.join(ROOT_DIR, 'out', 'drawn-logic', 'brand');
const FRAMES_DIR = path.join(OUT_DIR, 'frames');
const ENTRYPOINT = path.join(ROOT_DIR, 'src', 'index.ts');

const SFX_VERSION_FILE = path.join(BRAND_PUBLIC_DIR, '.brand_sfx_version');
const SFX_VERSION = '1';
const SR = 48000;

const INTRO_SPEC = {
  id: 'DrawnLogic-ChannelIntro',
  output: path.join(OUT_DIR, 'drawn_logic_intro_3.5s.mp4'),
  durationSec: 3.5,
  fps: '24/1',
  stillFrame: 48,
  stillPath: path.join(FRAMES_DIR, 'intro_peak.png'),
};

const OUTRO_SPEC = {
  id: 'DrawnLogic-SubscribeOutro',
  output: path.join(OUT_DIR, 'drawn_logic_subscribe_outro.mp4'),
  durationSec: 5.5,
  fps: '24/1',
  stillFrame: 76,
  stillPath: path.join(FRAMES_DIR, 'outro_subscribed.png'),
};

function getRemotionCliPath() {
  const localBin = path.join(ROOT_DIR, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
  if (!fs.existsSync(localBin)) {
    throw new Error(`Remotion CLI not found at ${localBin}. Run npm install first.`);
  }
  return localBin;
}

function findLocalChrome() {
  const override = process.env.REMOTION_BROWSER_EXECUTABLE;
  if (override && fs.existsSync(override)) {
    return override;
  }
  if (process.platform === 'win32') {
    const candidates = [
      path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(
        process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)',
        'Google',
        'Chrome',
        'Application',
        'chrome.exe'
      ),
      process.env.LOCALAPPDATA
        ? path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe')
        : '',
    ].filter(Boolean);
    return candidates.find((p) => fs.existsSync(p)) ?? null;
  }
  return null;
}

function copyIfNeeded(src, dest) {
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required brand asset: ${src}`);
  }
  if (fs.existsSync(dest)) {
    const s = fs.statSync(src);
    const d = fs.statSync(dest);
    if (s.size === d.size && Math.abs(s.mtimeMs - d.mtimeMs) < 1000) {
      return;
    }
  }
  const tmp = `${dest}.tmp.${process.pid}`;
  try {
    fs.copyFileSync(src, tmp);
    fs.renameSync(tmp, dest);
  } finally {
    if (fs.existsSync(tmp)) {
      fs.rmSync(tmp, {force: true});
    }
  }
}

function writePcm16Wav(filePath, channels, sampleRate = SR) {
  const numChannels = channels.length;
  const numSamples = channels[0].length;
  const blockAlign = numChannels * 2;
  const dataBytes = numSamples * blockAlign;
  const buf = Buffer.alloc(44 + dataBytes);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * blockAlign, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i += 1) {
    for (let ch = 0; ch < numChannels; ch += 1) {
      const clamped = Math.max(-1, Math.min(1, channels[ch][i]));
      buf.writeInt16LE(Math.round(clamped * 32767), offset);
      offset += 2;
    }
  }

  const tmp = `${filePath}.tmp.${process.pid}`;
  try {
    fs.writeFileSync(tmp, buf);
    fs.renameSync(tmp, filePath);
  } finally {
    if (fs.existsSync(tmp)) {
      fs.rmSync(tmp, {force: true});
    }
  }
}

function createNoise(seed = 77) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

function softLimit(x) {
  return Math.tanh(x * 0.92);
}

// 3.5s sketchbook intro: fountain-pen/paper brush swoosh + warm acoustic Gmaj9 pluck chord + highlighter swipe tail.
function synthChannelIntro() {
  const n = Math.round(3.5 * SR);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const noise = createNoise(31415);

  // Warm Gmaj9 marimba/acoustic pluck arpeggio (G3, B3, D4, F#4, A4)
  const notes = [
    {t0: 0.2, freq: 196.0, amp: 0.24, pan: -0.22},
    {t0: 0.34, freq: 246.94, amp: 0.21, pan: 0.14},
    {t0: 0.48, freq: 293.66, amp: 0.2, pan: -0.1},
    {t0: 0.62, freq: 369.99, amp: 0.18, pan: 0.22},
    {t0: 0.78, freq: 440.0, amp: 0.2, pan: 0.0},
  ];

  let lp1 = 0;
  let lp2 = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / SR;
    let l = 0;
    let r = 0;

    // 1. Soft fountain-pen / paper circle brush stroke (0.04s -> 0.85s)
    if (t >= 0.04 && t < 0.88) {
      const dt = t - 0.04;
      const p = dt / 0.84;
      const w = noise();
      lp1 = lp1 * 0.82 + w * 0.18;
      const hp = w - lp1;
      lp2 = lp2 * 0.74 + hp * 0.26;
      const env = Math.sin(Math.PI * p) * 0.16;
      l += lp2 * env * (1.0 - 0.25 * p);
      r += lp2 * env * (0.75 + 0.25 * p);
    }

    // 2. Warm wooden/marimba-like acoustic pluck chord
    for (const note of notes) {
      if (t >= note.t0 && t < 3.4) {
        const dt = t - note.t0;
        const env = Math.min(1, dt / 0.006) * Math.exp(-dt * 2.15);
        const body =
          Math.sin(2 * Math.PI * note.freq * dt) * 0.74 +
          Math.sin(2 * Math.PI * note.freq * 2 * dt) * Math.exp(-dt * 7.5) * 0.18 +
          Math.sin(2 * Math.PI * note.freq * 3 * dt) * Math.exp(-dt * 12) * 0.08;
        const s = body * note.amp * env;
        const gainL = Math.cos(((note.pan + 1) * Math.PI) / 4);
        const gainR = Math.sin(((note.pan + 1) * Math.PI) / 4);
        l += s * gainL;
        r += s * gainR;
      }
    }

    // 3. Soft highlighter felt-tip swipe (0.85s -> 1.55s)
    if (t >= 0.85 && t < 1.55) {
      const dt = t - 0.85;
      const p = dt / 0.7;
      const w = noise();
      lp1 = lp1 * 0.9 + w * 0.1;
      const env = Math.sin(Math.PI * p) * 0.14;
      l += lp1 * env * (1 - 0.5 * p);
      r += lp1 * env * (0.5 + 0.5 * p);
    }

    const tail = t > 3.2 ? Math.max(0, (3.5 - t) / 0.3) : 1;
    left[i] = softLimit(l * tail);
    right[i] = softLimit(r * tail);
  }

  return [left, right];
}

// 5.5s subscribe outro: paper slide at 0.08s + crisp mouse click & warm chime at 1.50s (frame 36 @ 24 FPS) + subtle tick at 2.50s (frame 60 @ 24 FPS).
function synthSubscribeOutro() {
  const n = Math.round(5.5 * SR);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const noise = createNoise(27182);

  let lpPrev = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / SR;
    let l = 0;
    let r = 0;

    // 1. Soft paper slide entrance (0.08s -> 0.50s)
    if (t >= 0.08 && t < 0.5) {
      const dt = t - 0.08;
      const p = dt / 0.42;
      const w = noise();
      lpPrev = lpPrev * 0.86 + w * 0.14;
      const env = Math.sin(Math.PI * p) * 0.2;
      l += lpPrev * env * (1 - 0.3 * p);
      r += lpPrev * env * (0.7 + 0.3 * p);
    }

    // 2. Crisp mouse click at 1.50s (exact frame 36 @ 24 FPS)
    if (t >= 1.5 && t < 1.58) {
      const dt = t - 1.5;
      const down = Math.exp(-dt * 180) * (Math.sin(2 * Math.PI * 1800 * dt) * 0.34 + noise() * 0.22);
      const up =
        dt > 0.032
          ? Math.exp(-(dt - 0.032) * 200) * Math.sin(2 * Math.PI * 2300 * (dt - 0.032)) * 0.2
          : 0;
      l += down + up;
      r += down + up;
    }

    // 3. Warm ascending two-note confirmation chime at 1.50s (G5 -> D6)
    if (t >= 1.5 && t < 3.1) {
      const dt1 = t - 1.5;
      const env1 = Math.min(1, dt1 / 0.009) * Math.exp(-dt1 * 5.0);
      const n1 =
        (Math.sin(2 * Math.PI * 783.99 * dt1) * 0.78 +
          Math.sin(2 * Math.PI * 1567.98 * dt1) * 0.22) *
        env1 *
        0.22;

      let n2 = 0;
      if (t >= 1.62) {
        const dt2 = t - 1.62;
        const env2 = Math.min(1, dt2 / 0.009) * Math.exp(-dt2 * 4.2);
        n2 =
          (Math.sin(2 * Math.PI * 1174.66 * dt2) * 0.8 +
            Math.sin(2 * Math.PI * 2349.32 * dt2) * 0.2) *
          env2 *
          0.24;
      }
      l += n1 * 0.95 + n2 * 0.85;
      r += n1 * 0.85 + n2 * 0.98;
    }

    // 4. Subtle toast tick at 2.50s (exact frame 60 @ 24 FPS)
    if (t >= 2.5 && t < 2.66) {
      const dt = t - 2.5;
      const env = Math.min(1, dt / 0.005) * Math.exp(-dt * 44);
      const tick = Math.sin(2 * Math.PI * 784 * dt) * env * 0.15;
      l += tick;
      r += tick;
    }

    const tail = t > 5.2 ? Math.max(0, (5.5 - t) / 0.3) : 1;
    left[i] = softLimit(l * tail);
    right[i] = softLimit(r * tail);
  }

  return [left, right];
}

function prepareAssets() {
  fs.mkdirSync(BRAND_PUBLIC_DIR, {recursive: true});

  copyIfNeeded(
    path.join(BRAND_ASSETS_DIR, 'logo.jpg'),
    path.join(BRAND_PUBLIC_DIR, 'logo.jpg')
  );
  copyIfNeeded(
    path.join(BRAND_ASSETS_DIR, 'channel_subscribe.png'),
    path.join(BRAND_PUBLIC_DIR, 'channel_subscribe.png')
  );

  const introWav = path.join(BRAND_PUBLIC_DIR, 'sfx_channel_intro.wav');
  const outroWav = path.join(BRAND_PUBLIC_DIR, 'sfx_subscribe_outro.wav');
  const currentVersion = fs.existsSync(SFX_VERSION_FILE)
    ? fs.readFileSync(SFX_VERSION_FILE, 'utf8').trim()
    : '';

  if (currentVersion !== SFX_VERSION || !fs.existsSync(introWav) || !fs.existsSync(outroWav)) {
    writePcm16Wav(introWav, synthChannelIntro());
    writePcm16Wav(outroWav, synthSubscribeOutro());
    fs.writeFileSync(SFX_VERSION_FILE, SFX_VERSION, 'utf8');
    console.log(`[drawn-logic-brand] Synthesized brand SFX v${SFX_VERSION} -> ${BRAND_PUBLIC_DIR}`);
  } else {
    console.log(`[drawn-logic-brand] Brand SFX v${SFX_VERSION} already up to date.`);
  }
}

function renderComposition(remotionCli, localChrome, ffprobe, spec) {
  fs.mkdirSync(OUT_DIR, {recursive: true});
  fs.mkdirSync(FRAMES_DIR, {recursive: true});

  const tmpMp4 = `${spec.output}.tmp.${process.pid}.mp4`;
  const renderArgs = [
    remotionCli,
    'render',
    ENTRYPOINT,
    spec.id,
    tmpMp4,
    '--codec=h264',
    '--image-format=png',
    '--color-space=bt709',
    '--pixel-format=yuv420p',
    '--crf=18',
    '--audio-bitrate=192k',
    '--concurrency=1',
    '--overwrite',
  ];
  if (localChrome) {
    renderArgs.push(`--browser-executable=${localChrome}`);
  }

  const startedAt = Date.now();
  try {
    console.log(`[drawn-logic-brand] Rendering ${spec.id} -> ${spec.output}...`);
    execFileSync(process.execPath, renderArgs, {
      stdio: 'inherit',
      windowsHide: true,
      timeout: 600000,
    });

    if (!fs.existsSync(tmpMp4) || fs.statSync(tmpMp4).size < 10_000) {
      throw new Error(`Rendered output missing or unexpectedly small for ${spec.id}.`);
    }

    if (ffprobe) {
      const raw = execFileSync(
        ffprobe.path,
        [
          '-v',
          'error',
          '-show_entries',
          'stream=codec_type,codec_name,pix_fmt,color_space,width,height,r_frame_rate,sample_rate,channels',
          '-show_entries',
          'format=duration,size',
          '-of',
          'json',
          tmpMp4,
        ],
        {encoding: 'utf8', windowsHide: true, timeout: 15000}
      );
      const probe = JSON.parse(raw);
      const video = probe.streams?.find((s) => s.codec_type === 'video');
      const audio = probe.streams?.find((s) => s.codec_type === 'audio');
      if (!video || !audio) {
        throw new Error(`ffprobe verification failed for ${spec.id}: missing video or audio stream.`);
      }
      if (video.r_frame_rate !== spec.fps) {
        throw new Error(`Unexpected FPS for ${spec.id}: ${String(video.r_frame_rate)} (expected ${spec.fps}).`);
      }
      if (audio.codec_name !== 'aac' || Number(audio.sample_rate) !== 48000) {
        throw new Error(
          `Unexpected audio stream for ${spec.id}: ${String(audio.codec_name)} ${String(audio.sample_rate)}Hz`
        );
      }
      const durationSec = Number(probe.format?.duration);
      if (!Number.isFinite(durationSec) || Math.abs(durationSec - spec.durationSec) > 0.35) {
        throw new Error(
          `Unexpected duration for ${spec.id}: ${String(probe.format?.duration)}s (expected ~${spec.durationSec}s)`
        );
      }
      console.log(
        `[drawn-logic-brand] Verified ${spec.id}: ${video.codec_name} ${video.pix_fmt} ${video.width}x${video.height} @ ${video.r_frame_rate}, ${audio.codec_name} ${audio.sample_rate}Hz ch=${audio.channels}, duration=${durationSec.toFixed(2)}s`
      );
    }

    fs.renameSync(tmpMp4, spec.output);
    const sizeMb = (fs.statSync(spec.output).size / 1_048_576).toFixed(2);
    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.log(`[drawn-logic-brand] PASS: ${spec.output} (${sizeMb} MB) in ${elapsedSec}s`);
  } finally {
    if (fs.existsSync(tmpMp4)) {
      fs.rmSync(tmpMp4, {force: true});
    }
  }

  const stillArgs = [
    remotionCli,
    'still',
    ENTRYPOINT,
    spec.id,
    spec.stillPath,
    `--frame=${spec.stillFrame}`,
    '--image-format=png',
    '--overwrite',
  ];
  if (localChrome) {
    stillArgs.push(`--browser-executable=${localChrome}`);
  }
  console.log(`[drawn-logic-brand] Rendering still frame ${spec.stillFrame} -> ${spec.stillPath}...`);
  execFileSync(process.execPath, stillArgs, {
    stdio: 'inherit',
    windowsHide: true,
    timeout: 180000,
  });
}

function main() {
  const args = new Set(process.argv.slice(2));
  const prepareOnly = args.has('--prepare-only');
  const introOnly = args.has('--intro-only');
  const outroOnly = args.has('--outro-only');

  prepareAssets();
  if (prepareOnly) {
    console.log('[drawn-logic-brand] PASS: Brand assets and SFX prepared (--prepare-only).');
    return;
  }

  const remotionCli = getRemotionCliPath();
  const localChrome = findLocalChrome();
  const {ffprobe} = locateFfmpeg();

  const targets = [];
  if (introOnly && !outroOnly) {
    targets.push(INTRO_SPEC);
  } else if (outroOnly && !introOnly) {
    targets.push(OUTRO_SPEC);
  } else {
    targets.push(INTRO_SPEC, OUTRO_SPEC);
  }

  for (const spec of targets) {
    renderComposition(remotionCli, localChrome, ffprobe, spec);
  }
}

try {
  main();
} catch (error) {
  console.error('[drawn-logic-brand] FAIL:', error instanceof Error ? error.message : String(error));
  process.exit(1);
}
