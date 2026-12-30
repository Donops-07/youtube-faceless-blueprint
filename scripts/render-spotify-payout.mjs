import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {locateFfmpeg} from './ffmpeg-locator.mjs';

const ROOT_DIR = process.cwd();
const EP_SLUG = 'spotify-payout-math';
const COMPOSITION_ID = 'DL-SpotifyPayoutMath';
const ENTRYPOINT = path.join(ROOT_DIR, 'src', 'index.ts');

const ASSETS_DIR = path.join(ROOT_DIR, 'assets', 'drawn-logic', EP_SLUG);
const BRAND_ASSETS_DIR = path.join(ROOT_DIR, 'assets', 'drawn-logic', 'brand');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'drawn-logic', EP_SLUG);
const BRAND_PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'drawn-logic', 'brand');
const OUT_DIR = path.join(ROOT_DIR, 'out', 'drawn-logic', EP_SLUG);
const FRAMES_DIR = path.join(OUT_DIR, 'frames');

const VOICEOVER_SRC = path.join(ASSETS_DIR, 'voiceover_clean.wav');
const VOICEOVER_PUB = path.join(PUBLIC_DIR, 'voiceover_clean.wav');
const MUSIC_SRC = path.join(ASSETS_DIR, 'music.mp3');
const MUSIC_PUB = path.join(PUBLIC_DIR, 'music.mp3');
const SFX_VERSION_FILE = path.join(PUBLIC_DIR, '.sfx_version');
const SFX_VERSION = '2';

const PREVIEW_HOOK_MP4 = path.join(OUT_DIR, 'preview_15s.mp4');
const PREVIEW_HIJACK_MP4 = path.join(OUT_DIR, 'preview_math_hijack_15s.mp4');
const FINAL_MP4 = path.join(OUT_DIR, 'final_video.mp4');
const FPS = 30;
const SR = 48000;

function getRemotionCliPath() {
  const localBin = path.join(ROOT_DIR, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
  if (!fs.existsSync(localBin)) {
    throw new Error(`Remotion CLI not found at ${localBin}. Run npm ci first.`);
  }
  return localBin;
}

function findLocalChrome() {
  const override = process.env.REMOTION_BROWSER_EXECUTABLE;
  if (override && fs.existsSync(override)) {
    return override;
  }
  if (process.platform === 'linux') {
    for (const candidate of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
  }
  if (process.platform === 'win32') {
    const candidates = [
      path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Google', 'Chrome', 'Application', 'chrome.exe'),
      process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe') : '',
    ].filter(Boolean);
    return candidates.find((p) => fs.existsSync(p)) ?? null;
  }
  return null;
}

function copyIfNeeded(src, dest) {
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required source file: ${src}`);
  }
  if (fs.existsSync(dest)) {
    const s = fs.statSync(src);
    const d = fs.statSync(dest);
    if (s.size === d.size && Math.abs(s.mtimeMs - d.mtimeMs) < 1000) {
      return;
    }
  }
  fs.mkdirSync(path.dirname(dest), {recursive: true});
  const tmp = `${dest}.tmp.${process.pid}`;
  try {
    fs.copyFileSync(src, tmp);
    fs.renameSync(tmp, dest);
  } finally {
    if (fs.existsSync(tmp)) fs.rmSync(tmp, {force: true});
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

  fs.mkdirSync(path.dirname(filePath), {recursive: true});
  const tmp = `${filePath}.tmp.${process.pid}`;
  try {
    fs.writeFileSync(tmp, buf);
    fs.renameSync(tmp, filePath);
  } finally {
    if (fs.existsSync(tmp)) fs.rmSync(tmp, {force: true});
  }
}

function writeMonoWav(filePath, samples) {
  writePcm16Wav(filePath, [samples], SR);
}

function normalizeAndWrite(name, channels, targetRmsDb, maxPeakDb) {
  const n = channels[0].length;
  let sumSq = 0;
  let peak = 1e-6;
  for (let i = 0; i < n; i += 1) {
    let chSum = 0;
    for (let ch = 0; ch < channels.length; ch += 1) {
      const v = channels[ch][i];
      chSum += v * v;
      const av = Math.abs(v);
      if (av > peak) peak = av;
    }
    sumSq += chSum / channels.length;
  }
  const rms = Math.sqrt(sumSq / n);
  const scale = Math.min(
    10 ** (targetRmsDb / 20) / Math.max(rms, 1e-6),
    10 ** (maxPeakDb / 20) / peak
  );
  for (let ch = 0; ch < channels.length; ch += 1) {
    for (let i = 0; i < n; i += 1) {
      channels[ch][i] *= scale;
    }
  }
  const finalRmsDb = 20 * Math.log10(Math.max(1e-6, rms * scale));
  const finalPeakDb = 20 * Math.log10(Math.max(1e-6, peak * scale));
  writePcm16Wav(path.join(PUBLIC_DIR, name), channels, SR);
  console.log(
    `  [audio] ${name.padEnd(24)} ${(n / SR).toFixed(2)}s | RMS=${finalRmsDb.toFixed(1)} dBFS | Peak=${finalPeakDb.toFixed(1)} dBFS`
  );
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

function generateBgSketchGroove() {
  // Seamless 16.0s upbeat Drawn Logic "Sketchbook Groove" at 120 BPM.
  // Progression: Fmaj7 -> Dm7 -> Bbmaj7 -> C9sus4/C7, quantized to integer cycles.
  const durationSec = 16.0;
  const chordDurSec = 4.0;
  const beatSec = 0.5;
  const eighthSec = 0.25;
  const n = Math.round(durationSec * SR);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const q = (hz) => Math.max(1, Math.round(hz * durationSec)) / durationSec;

  const chords = [
    {
      bassWalk: [q(87.31), q(87.31), q(110.0), q(130.81), q(87.31), q(98.0), q(110.0), q(130.81)],
      pad: [q(174.61), q(220.0), q(261.63), q(329.63), q(392.0)],
      marimba: [
        q(523.25), 0, q(659.25), q(587.33), q(523.25), 0, q(440.0), q(523.25),
        q(659.25), 0, q(783.99), q(659.25), q(523.25), q(440.0), q(392.0), 0,
      ],
    },
    {
      bassWalk: [q(73.42), q(73.42), q(87.31), q(110.0), q(73.42), q(82.41), q(87.31), q(98.0)],
      pad: [q(146.83), q(174.61), q(220.0), q(261.63), q(329.63)],
      marimba: [
        q(587.33), 0, q(659.25), q(523.25), q(440.0), 0, q(523.25), q(587.33),
        q(698.46), 0, q(659.25), q(587.33), q(440.0), q(392.0), q(349.23), 0,
      ],
    },
    {
      bassWalk: [q(116.54), q(116.54), q(87.31), q(73.42), q(116.54), q(110.0), q(98.0), q(87.31)],
      pad: [q(116.54), q(146.83), q(174.61), q(220.0), q(261.63)],
      marimba: [
        q(466.16), 0, q(587.33), q(523.25), q(440.0), 0, q(523.25), q(587.33),
        q(698.46), 0, q(587.33), q(523.25), q(466.16), 0, q(440.0), q(392.0),
      ],
    },
    {
      bassWalk: [q(65.41), q(65.41), q(98.0), q(110.0), q(130.81), q(110.0), q(98.0), q(82.41)],
      pad: [q(130.81), q(196.0), q(233.08), q(293.66), q(329.63)],
      marimba: [
        q(523.25), 0, q(587.33), q(659.25), q(783.99), 0, q(659.25), q(587.33),
        q(523.25), q(466.16), q(392.0), q(466.16), q(523.25), 0, q(659.25), 0,
      ],
    },
  ];

  const rand = makeRng(202607);
  let shakerLp = 0;
  let shakerHpPrev = 0;
  let lpL = 0;
  let lpR = 0;
  const cutoffAlpha = (2 * Math.PI * 2600) / (SR + 2 * Math.PI * 2600);

  for (let i = 0; i < n; i += 1) {
    const t = i / SR;
    const chordIdx = Math.min(3, Math.floor(t / chordDurSec));
    const chordT = t - chordIdx * chordDurSec;
    const chord = chords[chordIdx];

    // 1. Warm Rhodes chord swells
    const padAttack = Math.min(1, chordT / 0.08);
    const padDecay = Math.min(1, (chordDurSec - chordT) / 0.14);
    const swell = padAttack * padDecay * (0.72 + 0.28 * Math.exp(-((chordT % 2.0) * 1.4)));
    let padL = 0;
    let padR = 0;
    for (let k = 0; k < chord.pad.length; k += 1) {
      const f = chord.pad[k];
      const trem = 1 + 0.06 * Math.sin(2 * Math.PI * (4 / durationSec) * t * 3 + k);
      const tone = (0.78 * Math.sin(2 * Math.PI * f * t) + 0.22 * Math.sin(2 * Math.PI * f * 2 * t) * Math.exp(-chordT * 0.7)) * trem;
      const pan = ((k / (chord.pad.length - 1)) * 2 - 1) * 0.48;
      padL += tone * swell * 0.11 * Math.cos(((pan + 1) * Math.PI) / 4);
      padR += tone * swell * 0.11 * Math.sin(((pan + 1) * Math.PI) / 4);
    }

    // 2. Woody marimba/kalimba melody
    const stepIdx = Math.min(15, Math.floor(chordT / eighthSec));
    const stepT = chordT - stepIdx * eighthSec;
    const mf = chord.marimba[stepIdx] ?? 0;
    let marL = 0;
    let marR = 0;
    if (mf > 0) {
      const mEnv = Math.min(1, stepT / 0.005) * Math.exp(-stepT * 10.5);
      const wood =
        0.76 * Math.sin(2 * Math.PI * mf * stepT) +
        0.19 * Math.sin(2 * Math.PI * mf * 2.0 * stepT) * Math.exp(-stepT * 16) +
        0.12 * Math.sin(2 * Math.PI * mf * 4.0 * stepT) * Math.exp(-stepT * 42);
      const accent = stepIdx % 4 === 0 ? 1.0 : stepIdx % 2 === 0 ? 0.85 : 0.72;
      const pan = stepIdx % 2 === 0 ? -0.34 : 0.34;
      marL = wood * mEnv * accent * 0.28 * Math.cos(((pan + 1) * Math.PI) / 4);
      marR = wood * mEnv * accent * 0.28 * Math.sin(((pan + 1) * Math.PI) / 4);
    }

    // 3. Walking acoustic upright bass
    const beatIdx = Math.min(7, Math.floor(chordT / beatSec));
    const beatT = chordT - beatIdx * beatSec;
    const bf = chord.bassWalk[beatIdx] ?? q(87.31);
    const bassEnv = Math.min(1, beatT / 0.012) * Math.exp(-beatT * 4.2);
    const bass =
      (0.78 * Math.sin(2 * Math.PI * bf * t) + 0.22 * Math.sin(2 * Math.PI * bf * 2 * t) * Math.exp(-beatT * 8)) *
      bassEnv *
      0.24;

    // 4. Brushed shaker + woodblock rim-tick + soft kick
    const white = rand();
    shakerLp += 0.36 * (white - shakerLp);
    const highNoise = shakerLp - shakerHpPrev * 0.65;
    shakerHpPrev = shakerLp;
    const shakerAccent = stepIdx % 2 === 1 ? 1.0 : 0.45;
    const shaker = highNoise * Math.min(1, stepT / 0.004) * Math.exp(-stepT * 36) * 0.1 * shakerAccent;

    let block = 0;
    if (stepIdx % 4 === 2) {
      const bEnv = Math.min(1, stepT / 0.002) * Math.exp(-stepT * 52);
      block = (0.7 * Math.sin(2 * Math.PI * 820 * stepT) + 0.3 * Math.sin(2 * Math.PI * 1380 * stepT)) * bEnv * 0.075;
    }

    let kick = 0;
    if (stepIdx % 4 === 0) {
      const kf = 56 + 68 * Math.exp(-stepT * 28);
      const kEnv = Math.min(1, stepT / 0.004) * Math.exp(-stepT * 14);
      kick = Math.sin(2 * Math.PI * kf * stepT) * kEnv * 0.19;
    }

    const rawL = padL + marL + bass + kick + shaker * 0.85 + block * 0.8;
    const rawR = padR + marR + bass + kick + shaker + block * 1.1;

    lpL += cutoffAlpha * (rawL - lpL);
    lpR += cutoffAlpha * (rawR - lpR);
    left[i] = Math.tanh(lpL * 2.1) * 0.65;
    right[i] = Math.tanh(lpR * 2.1) * 0.65;
  }

  normalizeAndWrite('bg_sketch_groove.wav', [left, right], -12.0, -2.0);
}

function generateFoleySfx() {
  // 1. sfx_bank_ping.wav (0.28s smartphone debit alert dual-tone chime)
  {
    const n = Math.round(0.28 * SR);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const e1 = Math.min(1, t / 0.005) * Math.exp(-t * 14);
      const t2 = Math.max(0, t - 0.085);
      const e2 = t >= 0.085 ? Math.min(1, t2 / 0.005) * Math.exp(-t2 * 12) : 0;
      out[i] =
        (Math.sin(2 * Math.PI * 880 * t) * 0.8 + Math.sin(2 * Math.PI * 1760 * t) * 0.2) * e1 * 0.44 +
        (Math.sin(2 * Math.PI * 1174.66 * t2) * 0.8 + Math.sin(2 * Math.PI * 2349.32 * t2) * 0.2) * e2 * 0.48;
    }
    normalizeAndWrite('sfx_bank_ping.wav', [out], -15.0, -3.0);
  }

  // 2. sfx_paper_whoosh.wav (0.24s)
  {
    const n = Math.round(0.24 * SR);
    const out = new Float32Array(n);
    const rand = makeRng(101);
    let lp = 0;
    let prev = 0;
    for (let i = 0; i < n; i += 1) {
      const u = i / n;
      const t = i / SR;
      const alpha = 0.06 + 0.34 * Math.sin(Math.PI * u);
      lp += alpha * (rand() - lp);
      const bp = lp - prev * 0.84;
      prev = lp;
      const flap = Math.sin(2 * Math.PI * (120 + 60 * u) * t) * Math.exp(-t * 22) * 0.16;
      out[i] = bp * Math.sin(Math.PI * u) ** 1.15 * 0.95 + flap;
    }
    normalizeAndWrite('sfx_paper_whoosh.wav', [out], -15.0, -3.0);
  }

  // 3. sfx_pencil_draw.wav (0.22s graphite scratch)
  {
    const n = Math.round(0.22 * SR);
    const out = new Float32Array(n);
    const rand = makeRng(202);
    let lp = 0;
    let hp = 0;
    for (let i = 0; i < n; i += 1) {
      const u = i / n;
      const t = i / SR;
      lp += 0.45 * (rand() - lp);
      const tex = lp - hp * 0.72;
      hp = lp;
      const mod = 0.65 + 0.35 * Math.sin(2 * Math.PI * 36 * t) * Math.cos(2 * Math.PI * 19 * t);
      const env = Math.min(1, u / 0.08) * Math.min(1, (1 - u) / 0.18);
      out[i] = tex * mod * env * 0.75;
    }
    normalizeAndWrite('sfx_pencil_draw.wav', [out], -16.5, -4.0);
  }

  // 4. sfx_marker_swipe.wav (0.18s felt-tip highlighter sweep)
  {
    const n = Math.round(0.18 * SR);
    const out = new Float32Array(n);
    const rand = makeRng(303);
    let lp = 0;
    let prev = 0;
    for (let i = 0; i < n; i += 1) {
      const u = i / n;
      lp += (0.18 + 0.16 * u) * (rand() - lp);
      const bp = lp - prev * 0.78;
      prev = lp;
      out[i] = bp * Math.sin(Math.PI * u) ** 0.9 * 0.9;
    }
    normalizeAndWrite('sfx_marker_swipe.wav', [out], -16.0, -4.0);
  }

  // 5. sfx_coin_clink.wav (0.20s crisp metallic coin clink / bucket drop)
  {
    const n = Math.round(0.2 * SR);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const env1 = Math.min(1, t / 0.002) * Math.exp(-t * 24);
      const t2 = Math.max(0, t - 0.045);
      const env2 = t >= 0.045 ? Math.min(1, t2 / 0.002) * Math.exp(-t2 * 28) : 0;
      const c1 = (Math.sin(2 * Math.PI * 2280 * t) * 0.6 + Math.sin(2 * Math.PI * 3420 * t) * 0.4) * env1;
      const c2 = (Math.sin(2 * Math.PI * 2840 * t2) * 0.55 + Math.sin(2 * Math.PI * 4120 * t2) * 0.45) * env2;
      out[i] = (c1 * 0.5 + c2 * 0.45);
    }
    normalizeAndWrite('sfx_coin_clink.wav', [out], -16.0, -3.5);
  }

  // 6. sfx_counter_tick.wav (0.06s short crisp mechanical stopwatch/counter tick)
  {
    const n = Math.round(0.06 * SR);
    const out = new Float32Array(n);
    const rand = makeRng(606);
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const env = Math.min(1, t / 0.001) * Math.exp(-t * 110);
      out[i] = (Math.sin(2 * Math.PI * 1650 * t) * 0.68 + rand() * 0.25) * env;
    }
    normalizeAndWrite('sfx_counter_tick.wav', [out], -17.0, -4.0);
  }

  // 7. sfx_pop.wav (0.09s snappy upward pitch pop)
  {
    const n = Math.round(0.09 * SR);
    const out = new Float32Array(n);
    let phase = 0;
    for (let i = 0; i < n; i += 1) {
      const u = i / n;
      const t = i / SR;
      phase += (2 * Math.PI * (260 + 540 * u ** 0.7)) / SR;
      out[i] = Math.sin(phase) * Math.min(1, t / 0.004) * Math.exp(-t * 36) * 0.75;
    }
    normalizeAndWrite('sfx_pop.wav', [out], -15.5, -3.5);
  }

  // 8. sfx_stamp.wav (0.24s punchy rubber-stamp thud + wooden tap)
  {
    const n = Math.round(0.24 * SR);
    const out = new Float32Array(n);
    const rand = makeRng(505);
    let phase = 0;
    let lp = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      phase += (2 * Math.PI * (92 * Math.exp(-t * 14) + 38)) / SR;
      const thud = Math.sin(phase) * Math.exp(-t * 14) * 0.72;
      const click = (Math.sin(2 * Math.PI * 1050 * t) + 0.5 * Math.sin(2 * Math.PI * 2100 * t)) * Math.exp(-t * 95) * 0.25;
      lp += 0.28 * (rand() - lp);
      out[i] = thud + click + lp * Math.exp(-t * 48) * 0.35;
    }
    normalizeAndWrite('sfx_stamp.wav', [out], -13.5, -2.5);
  }

  // 9. sfx_alert_red.wav (0.30s dramatic descending tension pluck + sub pulse)
  {
    const n = Math.round(0.3 * SR);
    const out = new Float32Array(n);
    let lpPhase = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const env1 = Math.min(1, t / 0.005) * Math.exp(-t * 10);
      const t2 = t - 0.085;
      const env2 = t2 >= 0 ? Math.min(1, t2 / 0.005) * Math.exp(-t2 * 9) : 0;
      const hit1 = (0.7 * Math.sin(2 * Math.PI * 293.66 * t) + 0.3 * Math.sin(2 * Math.PI * 440.49 * t)) * env1 * 0.42;
      const hit2 = t2 >= 0 ? (0.75 * Math.sin(2 * Math.PI * 220.0 * t2) + 0.25 * Math.sin(2 * Math.PI * 440.0 * t2)) * env2 * 0.48 : 0;
      lpPhase += (2 * Math.PI * (74 * Math.exp(-t * 5) + 46)) / SR;
      out[i] = hit1 + hit2 + Math.sin(lpPhase) * Math.exp(-t * 7.5) * 0.4;
    }
    normalizeAndWrite('sfx_alert_red.wav', [out], -13.5, -2.5);
  }

  // 10. sfx_chime.wav (0.34s bright ascending xylophone/bell shimmer)
  {
    const n = Math.round(0.34 * SR);
    const out = new Float32Array(n);
    const notes = [
      {start: 0.0, f: 659.25},
      {start: 0.075, f: 880.0},
      {start: 0.145, f: 1174.66},
    ];
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      let val = 0;
      for (const note of notes) {
        const dt = t - note.start;
        if (dt >= 0) {
          const env = Math.min(1, dt / 0.005) * Math.exp(-dt * 11.0);
          val +=
            (0.76 * Math.sin(2 * Math.PI * note.f * dt) +
              0.24 * Math.sin(2 * Math.PI * note.f * 2 * dt) * Math.exp(-dt * 16)) *
            env *
            0.38;
        }
      }
      out[i] = val;
    }
    normalizeAndWrite('sfx_chime.wav', [out], -15.0, -3.0);
  }

  void writeMonoWav;
}

function ensureAudioCues() {
  const cur = fs.existsSync(SFX_VERSION_FILE) ? fs.readFileSync(SFX_VERSION_FILE, 'utf8').trim() : '';
  const needed = [
    'bg_sketch_groove.wav',
    'sfx_bank_ping.wav',
    'sfx_paper_whoosh.wav',
    'sfx_pencil_draw.wav',
    'sfx_marker_swipe.wav',
    'sfx_coin_clink.wav',
    'sfx_counter_tick.wav',
    'sfx_pop.wav',
    'sfx_stamp.wav',
    'sfx_alert_red.wav',
    'sfx_chime.wav',
  ];
  if (cur === SFX_VERSION && needed.every((f) => fs.existsSync(path.join(PUBLIC_DIR, f)))) {
    return;
  }

  console.log(`[spotify-payout] Synthesizing v${SFX_VERSION} Sketchbook Groove + 10 tactile math foley SFX...`);
  generateBgSketchGroove();
  generateFoleySfx();
  fs.writeFileSync(SFX_VERSION_FILE, SFX_VERSION, 'utf8');
}

function syncAssets() {
  if (!fs.existsSync(VOICEOVER_SRC)) {
    throw new Error(`Missing voiceover at ${VOICEOVER_SRC}`);
  }
  fs.mkdirSync(PUBLIC_DIR, {recursive: true});
  copyIfNeeded(VOICEOVER_SRC, VOICEOVER_PUB);
  if (fs.existsSync(MUSIC_SRC)) {
    copyIfNeeded(MUSIC_SRC, MUSIC_PUB);
  }
  if (fs.existsSync(BRAND_ASSETS_DIR)) {
    fs.mkdirSync(BRAND_PUBLIC_DIR, {recursive: true});
    for (const file of ['drawn-logic-logo.png', 'logo.jpg']) {
      const src = path.join(BRAND_ASSETS_DIR, file);
      if (fs.existsSync(src)) {
        copyIfNeeded(src, path.join(BRAND_PUBLIC_DIR, file));
      }
    }
  }
  ensureAudioCues();
  console.log(`[spotify-payout] Synced assets -> ${PUBLIC_DIR}`);
}

function getArgValue(name) {
  const prefix = `${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  if (found) return found.slice(prefix.length);
  const idx = process.argv.indexOf(name);
  if (idx >= 0 && process.argv[idx + 1] !== undefined) {
    return process.argv[idx + 1];
  }
  return null;
}

function probeMedia(filePath) {
  const {ffprobe} = locateFfmpeg();
  if (!ffprobe) return null;
  const raw = execFileSync(
    ffprobe.path,
    [
      '-v', 'error',
      '-show_entries', 'stream=codec_type,codec_name,pix_fmt,color_space,width,height,r_frame_rate,nb_frames,sample_rate,channels',
      '-show_entries', 'format=duration,size',
      '-of', 'json',
      filePath,
    ],
    {encoding: 'utf8', timeout: 20000}
  );
  return JSON.parse(raw);
}

function runWithGlFallback(remotionCli, baseArgs, localChrome, label) {
  const glCandidates = ['angle', 'swangle'];
  let lastErr = null;
  for (const gl of glCandidates) {
    const args = [...baseArgs, `--gl=${gl}`];
    if (localChrome) {
      args.push(`--browser-executable=${localChrome}`);
    }
    try {
      console.log(`[spotify-payout] Running ${label} (gl=${gl})...`);
      execFileSync(process.execPath, [remotionCli, ...args], {
        stdio: 'inherit',
        timeout: 1800000,
      });
      return gl;
    } catch (err) {
      lastErr = err;
      console.warn(`[spotify-payout] ${label} failed with gl=${gl}, trying next backend...`);
    }
  }
  throw lastErr ?? new Error(`${label} failed`);
}

function renderClip(remotionCli, localChrome, frameRange, outMp4, label) {
  const tmpMp4 = `${outMp4}.tmp.${process.pid}.mp4`;
  try {
    runWithGlFallback(
      remotionCli,
      [
        'render',
        ENTRYPOINT,
        COMPOSITION_ID,
        tmpMp4,
        `--frames=${frameRange}`,
        '--codec=h264',
        '--image-format=png',
        '--color-space=bt709',
        '--pixel-format=yuv420p',
        '--crf=20',
        '--audio-bitrate=192k',
        '--concurrency=1',
        '--overwrite',
      ],
      localChrome,
      label
    );
    const probe = probeMedia(tmpMp4);
    if (probe) {
      const v = probe.streams?.find((s) => s.codec_type === 'video');
      const a = probe.streams?.find((s) => s.codec_type === 'audio');
      console.log(
        `[spotify-payout] Verified ${label}: ${v?.codec_name} ${v?.pix_fmt} ${v?.width}x${v?.height} @ ${v?.r_frame_rate}, audio=${a?.codec_name} ${a?.sample_rate}Hz, dur=${Number(probe.format?.duration).toFixed(2)}s, size=${(Number(probe.format?.size) / 1024).toFixed(1)} KB`
      );
    }
    fs.renameSync(tmpMp4, outMp4);
  } finally {
    if (fs.existsSync(tmpMp4)) fs.rmSync(tmpMp4, {force: true});
  }
}

function renderPreview(remotionCli, localChrome) {
  fs.mkdirSync(OUT_DIR, {recursive: true});
  fs.mkdirSync(FRAMES_DIR, {recursive: true});

  renderClip(remotionCli, localChrome, '0-450', PREVIEW_HOOK_MP4, 'preview_15s.mp4 (frames 0-450)');
  renderClip(remotionCli, localChrome, '4511-4961', PREVIEW_HIJACK_MP4, 'preview_math_hijack_15s.mp4 (frames 4511-4961)');

  const stills = [
    ['still_00_hook_paper.png', 150],
    ['still_01_tipjar_math.png', 1485],
    ['still_02_bucket_split.png', 2380],
    ['still_03_you_vs_marcus_dots.png', 4380],
    ['still_04_marcus_hijack.png', 5008],
    ['still_05_song_length_bricks.png', 5848],
    ['still_06_wall_and_labels.png', 6650],
    ['still_07_final_receipt.png', 6827],
  ];

  for (const [name, frameNum] of stills) {
    const outPng = path.join(FRAMES_DIR, name);
    runWithGlFallback(
      remotionCli,
      [
        'still',
        ENTRYPOINT,
        COMPOSITION_ID,
        outPng,
        `--frame=${frameNum}`,
        '--image-format=png',
        '--overwrite',
      ],
      localChrome,
      `still ${name} (frame ${frameNum})`
    );
    const kb = (fs.statSync(outPng).size / 1024).toFixed(1);
    console.log(`[spotify-payout] Verified ${name}: ${kb} KB @ frame ${frameNum} (${(frameNum / FPS).toFixed(2)}s)`);
  }

  console.log('[spotify-payout] PREVIEW PASS (2 clips + 8 stills)');
}

function renderFullChunked(localChrome) {
  const chunkSize = getArgValue('--chunk-size') ?? '500';
  const maxChunks = getArgValue('--max-chunks');
  const args = [
    path.join(ROOT_DIR, 'scripts', 'render-chunked.mjs'),
    '--comp', COMPOSITION_ID,
    '--out', FINAL_MP4,
    '--chunk-size', String(chunkSize),
    '--concurrency', '1',
    '--gl', 'angle',
    '--rebundle',
  ];
  if (localChrome) {
    args.push('--browser-executable', localChrome);
  }
  if (maxChunks !== null) {
    args.push('--max-chunks', String(maxChunks));
  }
  if (process.argv.includes('--clean')) {
    args.push('--clean');
  }
  if (process.argv.includes('--stitch-only')) {
    args.push('--stitch-only');
  }

  console.log(`[spotify-payout] Launching resumable chunked renderer: node ${args.join(' ')}`);
  execFileSync(process.execPath, args, {stdio: 'inherit'});
}

function main() {
  syncAssets();
  if (process.argv.includes('--sync-only')) {
    return;
  }
  const remotionCli = getRemotionCliPath();
  const localChrome = findLocalChrome();
  if (process.argv.includes('--full')) {
    renderFullChunked(localChrome);
    return;
  }
  renderPreview(remotionCli, localChrome);
}

try {
  main();
} catch (err) {
  console.error('[spotify-payout] FAIL:', err instanceof Error ? err.message : String(err));
  process.exit(1);
}
