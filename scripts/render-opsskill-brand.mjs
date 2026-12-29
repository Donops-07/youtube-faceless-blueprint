import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {locateFfmpeg} from './ffmpeg-locator.mjs';

const ROOT_DIR = process.cwd();
const BRAND_ASSETS_DIR = path.join(ROOT_DIR, 'assets', 'opsskill-ai', 'brand');
const BRAND_PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'opsskill-ai', 'brand');
const OUT_DIR = path.join(ROOT_DIR, 'out', 'opsskill-ai', 'brand');
const FRAMES_DIR = path.join(OUT_DIR, 'frames');
const ENTRYPOINT = path.join(ROOT_DIR, 'src', 'index.ts');

const SFX_VERSION_FILE = path.join(BRAND_PUBLIC_DIR, '.brand_sfx_version');
const SFX_VERSION = '1';
const SR = 48000;

const INTRO_SPEC = {
  id: 'OpsSkill-ChannelIntro',
  output: path.join(OUT_DIR, 'opsskill_intro_3.5s.mp4'),
  durationSec: 3.5,
  stillFrame: 60,
  stillPath: path.join(FRAMES_DIR, 'intro_peak.png'),
};

const OUTRO_SPEC = {
  id: 'OpsSkill-SubscribeOutro',
  output: path.join(OUT_DIR, 'opsskill_subscribe_outro.mp4'),
  durationSec: 5.5,
  stillFrame: 95,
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

// Deterministic pseudo-noise generator for subtle air swoosh / click texture.
function createNoise(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

function softLimit(x) {
  return Math.tanh(x * 0.92);
}

// 3.5s brand sting: punchy sub-bass thump + mechanical lock click at 0.35s + warm emerald Dm9 swell.
function synthChannelIntro() {
  const n = Math.round(3.5 * SR);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const noise = createNoise(1337);

  // Dm9 voicing (D2, A2, F3, C4, E4, A4)
  const chord = [
    {freq: 73.42, amp: 0.22, pan: 0.0},
    {freq: 110.0, amp: 0.14, pan: -0.18},
    {freq: 174.61, amp: 0.12, pan: 0.22},
    {freq: 261.63, amp: 0.09, pan: -0.28},
    {freq: 329.63, amp: 0.075, pan: 0.32},
    {freq: 440.0, amp: 0.06, pan: -0.12},
  ];

  let lpPrev = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / SR;
    let l = 0;
    let r = 0;

    // 1. Short filtered air riser into lock click (0.00s -> 0.35s)
    if (t < 0.42) {
      const w = noise();
      lpPrev = lpPrev * 0.86 + w * 0.14;
      const env = t < 0.34 ? Math.pow(t / 0.34, 2.2) : Math.exp(-(t - 0.34) * 35);
      l += lpPrev * env * 0.28;
      r += lpPrev * env * 0.28;
    }

    // 2. Punchy sub-bass thump starting near 0.14s
    if (t >= 0.14 && t < 1.25) {
      const dt = t - 0.14;
      const f = 52 + 88 * Math.exp(-dt * 11);
      const env = Math.min(1, dt / 0.008) * Math.exp(-dt * 4.2);
      const sub = Math.sin(2 * Math.PI * f * dt) * env * 0.55;
      l += sub;
      r += sub;
    }

    // 3. Mechanical lock click at 0.35s
    if (t >= 0.35 && t < 0.43) {
      const dt = t - 0.35;
      const env = Math.exp(-dt * 120);
      const body =
        Math.sin(2 * Math.PI * 1450 * dt) * 0.28 +
        Math.sin(2 * Math.PI * 2900 * dt) * 0.14 +
        noise() * 0.16;
      l += body * env;
      r += body * env * 0.96;
    }

    // 4. Warm emerald Dm9 synth chord swell (0.20s -> 3.50s)
    if (t >= 0.2) {
      const dt = t - 0.2;
      const attack = Math.min(1, dt / 0.55);
      const decay = t > 2.4 ? Math.max(0, 1 - (t - 2.4) / 1.05) : 1;
      const env = attack * decay * decay;
      for (let v = 0; v < chord.length; v += 1) {
        const voice = chord[v];
        const detune = v % 2 === 0 ? 1.0015 : 0.9985;
        const s =
          (Math.sin(2 * Math.PI * voice.freq * dt) * 0.72 +
            Math.sin(2 * Math.PI * voice.freq * detune * dt) * 0.28) *
          voice.amp *
          env;
        const gainL = Math.cos(((voice.pan + 1) * Math.PI) / 4);
        const gainR = Math.sin(((voice.pan + 1) * Math.PI) / 4);
        l += s * gainL;
        r += s * gainR;
      }
    }

    // 5. Gentle tail fade in the final 0.25s to avoid clicks
    const tail = t > 3.25 ? Math.max(0, (3.5 - t) / 0.25) : 1;
    left[i] = softLimit(l * tail);
    right[i] = softLimit(r * tail);
  }

  return [left, right];
}

// 5.5s subscribe outro: soft swoosh at 0.08s + crisp mouse click & emerald chime at 1.50s (frame 45) + toast tick at 2.50s.
function synthSubscribeOutro() {
  const n = Math.round(5.5 * SR);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const noise = createNoise(2026);

  let lpPrev = 0;
  for (let i = 0; i < n; i += 1) {
    const t = i / SR;
    let l = 0;
    let r = 0;

    // 1. Soft swoosh on card entrance (0.08s -> 0.48s)
    if (t >= 0.08 && t < 0.5) {
      const dt = t - 0.08;
      const p = dt / 0.42;
      const w = noise();
      lpPrev = lpPrev * 0.88 + w * 0.12;
      const env = Math.sin(Math.PI * p) * 0.22;
      l += lpPrev * env * (1 - 0.3 * p);
      r += lpPrev * env * (0.7 + 0.3 * p);
    }

    // 2. Crisp mouse click at 1.50s (frame 45 @ 30 FPS)
    if (t >= 1.5 && t < 1.58) {
      const dt = t - 1.5;
      const down = Math.exp(-dt * 180) * (Math.sin(2 * Math.PI * 1900 * dt) * 0.35 + noise() * 0.25);
      const up =
        dt > 0.032
          ? Math.exp(-(dt - 0.032) * 200) * Math.sin(2 * Math.PI * 2400 * (dt - 0.032)) * 0.22
          : 0;
      l += down + up;
      r += down + up;
    }

    // 3. Two-note ascending emerald confirmation chime at 1.50s (F5 -> C6)
    if (t >= 1.5 && t < 3.1) {
      const dt1 = t - 1.5;
      const env1 = Math.min(1, dt1 / 0.01) * Math.exp(-dt1 * 5.2);
      const n1 =
        (Math.sin(2 * Math.PI * 698.46 * dt1) * 0.78 +
          Math.sin(2 * Math.PI * 1396.91 * dt1) * 0.22) *
        env1 *
        0.24;

      let n2 = 0;
      if (t >= 1.61) {
        const dt2 = t - 1.61;
        const env2 = Math.min(1, dt2 / 0.01) * Math.exp(-dt2 * 4.4);
        n2 =
          (Math.sin(2 * Math.PI * 1046.5 * dt2) * 0.8 +
            Math.sin(2 * Math.PI * 2093.0 * dt2) * 0.2) *
          env2 *
          0.26;
      }
      l += n1 * 0.95 + n2 * 0.85;
      r += n1 * 0.85 + n2 * 0.98;
    }

    // 4. Subtle toast tick at 2.50s (frame 75 @ 30 FPS)
    if (t >= 2.5 && t < 2.68) {
      const dt = t - 2.5;
      const env = Math.min(1, dt / 0.005) * Math.exp(-dt * 42);
      const tick = Math.sin(2 * Math.PI * 880 * dt) * env * 0.16;
      l += tick;
      r += tick;
    }

    // 5. Gentle tail fade in final 0.30s
    const tail = t > 5.2 ? Math.max(0, (5.5 - t) / 0.3) : 1;
    left[i] = softLimit(l * tail);
    right[i] = softLimit(r * tail);
  }

  return [left, right];
}

function prepareAssets() {
  fs.mkdirSync(BRAND_PUBLIC_DIR, {recursive: true});

  copyIfNeeded(
    path.join(BRAND_ASSETS_DIR, 'logo.png'),
    path.join(BRAND_PUBLIC_DIR, 'logo.png')
  );
  copyIfNeeded(
    path.join(BRAND_ASSETS_DIR, 'channel_subscribe.jpg'),
    path.join(BRAND_PUBLIC_DIR, 'channel_subscribe.jpg')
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
    console.log(`[brand] Synthesized brand SFX v${SFX_VERSION} -> ${BRAND_PUBLIC_DIR}`);
  } else {
    console.log(`[brand] Brand SFX v${SFX_VERSION} already up to date.`);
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
    console.log(`[brand] Rendering ${spec.id} -> ${spec.output}...`);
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
      const durationSec = Number(probe.format?.duration);
      if (!Number.isFinite(durationSec) || Math.abs(durationSec - spec.durationSec) > 0.35) {
        throw new Error(
          `Unexpected duration for ${spec.id}: ${String(probe.format?.duration)}s (expected ~${spec.durationSec}s)`
        );
      }
      console.log(
        `[brand] Verified ${spec.id}: ${video.codec_name} ${video.pix_fmt} ${video.width}x${video.height} @ ${video.r_frame_rate}, ${audio.codec_name} ${audio.sample_rate}Hz ch=${audio.channels}, duration=${durationSec.toFixed(2)}s`
      );
    }

    fs.renameSync(tmpMp4, spec.output);
    const sizeMb = (fs.statSync(spec.output).size / 1_048_576).toFixed(2);
    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.log(`[brand] PASS: ${spec.output} (${sizeMb} MB) in ${elapsedSec}s`);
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
  console.log(`[brand] Rendering still frame ${spec.stillFrame} -> ${spec.stillPath}...`);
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
    console.log('[brand] PASS: Brand assets and SFX prepared (--prepare-only).');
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
  console.error('[brand] FAIL:', error instanceof Error ? error.message : String(error));
  process.exit(1);
}
