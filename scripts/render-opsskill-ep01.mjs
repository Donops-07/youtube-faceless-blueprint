import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {locateFfmpeg} from './ffmpeg-locator.mjs';

const ROOT_DIR = process.cwd();
const ASSETS_DIR = path.join(ROOT_DIR, 'assets', 'opsskill-ai', 'ep01');
const BRAND_ASSETS_DIR = path.join(ROOT_DIR, 'assets', 'opsskill-ai', 'brand');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'opsskill-ai', 'ep01');
const BRAND_PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'opsskill-ai', 'brand');
const OUT_DIR = path.join(ROOT_DIR, 'out', 'opsskill-ai', 'ep01');
const FRAMES_DIR = path.join(OUT_DIR, 'frames');
const ENTRYPOINT = path.join(ROOT_DIR, 'src', 'index.ts');
const COMPOSITION_ID = 'OpsSkill-EP01-AIWriting';
const TRANSCRIPT_JSON = path.join(ROOT_DIR, 'src', 'channels', 'opsskill-ai', 'data', 'ep01_transcript.json');

const VOICEOVER_SRC = path.join(ASSETS_DIR, 'voiceover_clean.wav');
const VOICEOVER_PUB = path.join(PUBLIC_DIR, 'voiceover_clean.wav');
const VOICEOVER_LEVELED_PUB = path.join(PUBLIC_DIR, 'voiceover_leveled.wav');
const LEVELER_SCRIPT = path.join(ROOT_DIR, 'scripts', 'level-voiceover.py');
const VENV_PYTHON = path.join(ROOT_DIR, '.venv', 'Scripts', 'python.exe');
const MUSIC_SRC = path.join(ASSETS_DIR, 'music.mp3');
const MUSIC_PUB = path.join(PUBLIC_DIR, 'music.mp3');
const SFX_VERSION_FILE = path.join(PUBLIC_DIR, '.sfx_version');
const SFX_VERSION = '3';

const PREVIEW_MP4 = path.join(OUT_DIR, 'preview_15s.mp4');
const PREVIEW_OUTRO_MP4 = path.join(OUT_DIR, 'preview_outro_15s.mp4');
const FINAL_MP4 = path.join(OUT_DIR, 'final_video.mp4');
const FPS = 30;
const SR = 48000;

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

function writeMonoWav(filePath, samples) {
  writePcm16Wav(filePath, [samples], SR);
}

function generateAmbientLoop() {
  // Seamless 16.0s stereo dark-tech musical groove (Dm9 -> Bbmaj7 -> Fmaj7 -> C6, 90 BPM = 24 exact beats)
  // Spanning 146 Hz - 1400 Hz with gentle roll-off above ~2.2 kHz so it is clearly audible on laptop speakers!
  const durationSec = 16.0;
  const barSec = 4.0;
  const beatSec = 16.0 / 24; // 90 BPM
  const n = Math.round(durationSec * SR);
  const left = new Float32Array(n);
  const right = new Float32Array(n);

  const q = (hz) => Math.max(1, Math.round(hz * durationSec)) / durationSec;
  const chords = [
    // Dm9: D3, F3, A3, C4, E4
    {bass: q(73.42), notes: [q(146.83), q(174.61), q(220.0), q(261.63), q(329.63)], arp: [q(293.66), q(349.23), q(440.0), q(523.25), q(659.25), q(440.0)]},
    // Bbmaj7: Bb2, D3, F3, A3, C4
    {bass: q(58.27), notes: [q(116.54), q(146.83), q(174.61), q(220.0), q(261.63)], arp: [q(233.08), q(293.66), q(349.23), q(440.0), q(523.25), q(349.23)]},
    // Fmaj7: F2, A3, C4, E4, G4
    {bass: q(87.31), notes: [q(174.61), q(220.0), q(261.63), q(329.63), q(392.0)], arp: [q(349.23), q(440.0), q(523.25), q(659.25), q(523.25), q(440.0)]},
    // C6: C3, E3, G3, A3, D4
    {bass: q(65.41), notes: [q(130.81), q(164.81), q(196.0), q(220.0), q(293.66)], arp: [q(261.63), q(329.63), q(392.0), q(440.0), q(587.33), q(392.0)]},
  ];

  let rng = 9001;
  let lpTick = 0;
  let lpL = 0;
  let lpR = 0;
  const cutoffAlpha = (2 * Math.PI * 2200) / (SR + 2 * Math.PI * 2200);

  for (let i = 0; i < n; i += 1) {
    const t = i / SR;
    const barIdx = Math.min(3, Math.floor(t / barSec));
    const barT = t - barIdx * barSec;
    const chord = chords[barIdx];

    // Smooth crossfaded Rhodes-like electric piano pad
    const chordEnv = Math.min(1, barT / 0.12) * Math.min(1, (barSec - barT) / 0.18);
    let padL = 0;
    let padR = 0;
    for (let k = 0; k < chord.notes.length; k += 1) {
      const f = chord.notes[k];
      // Fundamental + warm 2nd harmonic
      const tone = 0.72 * Math.sin(2 * Math.PI * f * t) + 0.28 * Math.sin(2 * Math.PI * f * 2 * t) * Math.exp(-barT * 0.45);
      const pan = ((k / (chord.notes.length - 1)) * 2 - 1) * 0.45;
      padL += tone * chordEnv * 0.16 * Math.cos(((pan + 1) * Math.PI) / 4);
      padR += tone * chordEnv * 0.16 * Math.sin(((pan + 1) * Math.PI) / 4);
    }

    // Gentle muted eighth-note melodic pluck / arpeggio (gives clear momentum & laptop-speaker presence)
    const eighthSec = beatSec * 0.5;
    const stepIdx = Math.floor(barT / eighthSec);
    const stepT = barT - stepIdx * eighthSec;
    const arpFreq = chord.arp[stepIdx % chord.arp.length];
    const pluckEnv = Math.min(1, stepT / 0.008) * Math.exp(-stepT * 7.8);
    const pluck = (0.75 * Math.sin(2 * Math.PI * arpFreq * stepT) + 0.25 * Math.sin(2 * Math.PI * arpFreq * 2 * stepT)) * pluckEnv * 0.18;
    const arpPan = stepIdx % 2 === 0 ? -0.3 : 0.3;

    // Warm steady bass pulse on every beat
    const beatT = t % beatSec;
    const bassEnv = Math.min(1, beatT / 0.015) * Math.exp(-beatT * 2.6);
    const bass = (0.75 * Math.sin(2 * Math.PI * chord.bass * t) + 0.25 * Math.sin(2 * Math.PI * chord.bass * 2 * t)) * bassEnv * 0.28;

    // Soft brushed rhythmic hat tick
    rng = (rng * 1664525 + 1013904223) >>> 0;
    const white = (rng / 0xffffffff) * 2 - 1;
    lpTick += 0.22 * (white - lpTick);
    const tickAccent = stepIdx % 2 === 1 ? 1.0 : 0.55;
    const tick = lpTick * Math.exp(-stepT * 42) * 0.09 * tickAccent;

    const rawL = padL + bass + pluck * Math.cos(((arpPan + 1) * Math.PI) / 4) + tick * 0.9;
    const rawR = padR + bass + pluck * Math.sin(((arpPan + 1) * Math.PI) / 4) + tick;

    // Gentle 1-pole roll-off above ~2.2 kHz so voiceover clarity pocket stays crisp
    lpL += cutoffAlpha * (rawL - lpL);
    lpR += cutoffAlpha * (rawR - lpR);
    left[i] = lpL;
    right[i] = lpR;
  }

  // Normalize RMS to -12.0 dBFS (peak safely <= -2.0 dBFS)
  let sumSq = 0;
  let peak = 1e-6;
  for (let i = 0; i < n; i += 1) {
    sumSq += 0.5 * (left[i] * left[i] + right[i] * right[i]);
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  const curRms = Math.sqrt(sumSq / n);
  const targetRms = 10 ** (-12.0 / 20);
  const maxPeak = 10 ** (-2.0 / 20);
  const scale = Math.min(targetRms / Math.max(curRms, 1e-6), maxPeak / peak);
  for (let i = 0; i < n; i += 1) {
    left[i] *= scale;
    right[i] *= scale;
  }

  writePcm16Wav(path.join(PUBLIC_DIR, 'bg_ambient_loop.wav'), [left, right], SR);
}

function ensureAudioCues() {
  const currentVersion = fs.existsSync(SFX_VERSION_FILE)
    ? fs.readFileSync(SFX_VERSION_FILE, 'utf8').trim()
    : '';
  const required = [
    'bg_ambient_loop.wav',
    'sfx_scan.wav',
    'sfx_flag.wav',
    'sfx_stamp.wav',
    'sfx_pop.wav',
    'sfx_whoosh.wav',
    'sfx_chime.wav',
  ];
  const allExist = required.every((f) => fs.existsSync(path.join(PUBLIC_DIR, f)));
  if (currentVersion === SFX_VERSION && allExist) {
    return;
  }

  console.log(`[opsskill-ep01] Synthesizing v${SFX_VERSION} ambient bed + 6 UI SFX cues...`);
  generateAmbientLoop();

  // 1. sfx_scan.wav (0.35s futuristic dual-tone radar scan sweep)
  {
    const n = Math.round(0.35 * SR);
    const out = new Float32Array(n);
    let phase1 = 0;
    let phase2 = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const u = i / n;
      const f1 = 420 + 680 * u;
      const f2 = 630 + 1020 * u;
      phase1 += (2 * Math.PI * f1) / SR;
      phase2 += (2 * Math.PI * f2) / SR;
      const env = Math.sin(Math.PI * u) ** 1.1;
      out[i] = (0.65 * Math.sin(phase1) + 0.35 * Math.sin(phase2)) * env * 0.42;
      void t;
    }
    writeMonoWav(path.join(PUBLIC_DIR, 'sfx_scan.wav'), out);
  }

  // 2. sfx_flag.wav (0.12s tight sonar alert blip)
  {
    const n = Math.round(0.12 * SR);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const env = Math.min(1, t / 0.005) * Math.exp(-t * 24);
      out[i] = (0.72 * Math.sin(2 * Math.PI * 520 * t) + 0.28 * Math.sin(2 * Math.PI * 780 * t)) * env * 0.55;
    }
    writeMonoWav(path.join(PUBLIC_DIR, 'sfx_flag.wav'), out);
  }

  // 3. sfx_stamp.wav (0.26s punchy sub-bass thud + crisp metallic lock)
  {
    const n = Math.round(0.26 * SR);
    const out = new Float32Array(n);
    let rng = 42;
    let hpNoise = 0;
    let prevWhite = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const thudFreq = 135 * Math.exp(-t * 24) + 46;
      const thud = Math.sin(2 * Math.PI * thudFreq * t) * Math.exp(-t * 14) * 0.78;
      const lock = Math.sin(2 * Math.PI * 1080 * t) * Math.exp(-t * 36) * 0.18;
      rng = (rng * 1664525 + 1013904223) >>> 0;
      const white = (rng / 0xffffffff) * 2 - 1;
      hpNoise = white - prevWhite + 0.88 * hpNoise;
      prevWhite = white;
      const click = hpNoise * Math.exp(-t * 60) * 0.14;
      out[i] = Math.max(-0.92, Math.min(0.92, thud + lock + click));
    }
    writeMonoWav(path.join(PUBLIC_DIR, 'sfx_stamp.wav'), out);
  }

  // 4. sfx_pop.wav (0.09s clean tactile pop)
  {
    const n = Math.round(0.09 * SR);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const freq = 340 + 380 * Math.exp(-t * 45);
      const env = Math.min(1, t / 0.004) * Math.exp(-t * 38);
      out[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.5;
    }
    writeMonoWav(path.join(PUBLIC_DIR, 'sfx_pop.wav'), out);
  }

  // 5. sfx_whoosh.wav (0.28s smooth air-sweep whoosh)
  {
    const n = Math.round(0.28 * SR);
    const out = new Float32Array(n);
    let state = 1337;
    let lp = 0;
    for (let i = 0; i < n; i += 1) {
      const u = i / n;
      state = (state * 1664525 + 1013904223) >>> 0;
      const white = (state / 0xffffffff) * 2 - 1;
      const alpha = 0.03 + 0.18 * Math.sin(Math.PI * u);
      lp += alpha * (white - lp);
      const env = Math.sin(Math.PI * u) ** 1.3;
      out[i] = lp * env * 0.72;
    }
    writeMonoWav(path.join(PUBLIC_DIR, 'sfx_whoosh.wav'), out);
  }

  // 6. sfx_chime.wav (0.34s warm ascending emerald two-note pass chime)
  {
    const n = Math.round(0.34 * SR);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const e1 = Math.min(1, t / 0.008) * Math.exp(-t * 10);
      const t2 = Math.max(0, t - 0.085);
      const e2 = t >= 0.085 ? Math.min(1, t2 / 0.008) * Math.exp(-t2 * 9) : 0;
      const note1 = Math.sin(2 * Math.PI * 587.33 * t) * e1; // D5
      const note2 = Math.sin(2 * Math.PI * 880.0 * t2) * e2; // A5
      out[i] = (note1 * 0.46 + note2 * 0.54) * 0.52;
    }
    writeMonoWav(path.join(PUBLIC_DIR, 'sfx_chime.wav'), out);
  }

  fs.writeFileSync(SFX_VERSION_FILE, SFX_VERSION, 'utf8');
}

function syncAssets() {
  if (!fs.existsSync(VOICEOVER_SRC)) {
    throw new Error(`Missing cleaned voiceover at ${VOICEOVER_SRC}.`);
  }
  if (!fs.existsSync(TRANSCRIPT_JSON)) {
    throw new Error(`Missing transcript JSON at ${TRANSCRIPT_JSON}.`);
  }
  fs.mkdirSync(PUBLIC_DIR, {recursive: true});
  copyIfNeeded(VOICEOVER_SRC, VOICEOVER_PUB);

  // Sync permanent OpsSkill AI brand assets (logo + subscribe screenshot)
  if (fs.existsSync(BRAND_ASSETS_DIR)) {
    fs.mkdirSync(BRAND_PUBLIC_DIR, {recursive: true});
    for (const file of fs.readdirSync(BRAND_ASSETS_DIR)) {
      const src = path.join(BRAND_ASSETS_DIR, file);
      if (fs.statSync(src).isFile()) {
        copyIfNeeded(src, path.join(BRAND_PUBLIC_DIR, file));
      }
    }
    console.log(`[opsskill-ep01] Synced brand assets -> ${BRAND_PUBLIC_DIR}`);
  }

  // Speech-only vocal leveling (zero timestamp drift, zero noise pumping)
  const needsLevel =
    !fs.existsSync(VOICEOVER_LEVELED_PUB) ||
    fs.statSync(VOICEOVER_LEVELED_PUB).mtimeMs < fs.statSync(VOICEOVER_SRC).mtimeMs;
  if (needsLevel) {
    if (!fs.existsSync(VENV_PYTHON) || !fs.existsSync(LEVELER_SCRIPT)) {
      throw new Error(`Missing vocal leveler prerequisites (${VENV_PYTHON} / ${LEVELER_SCRIPT}).`);
    }
    console.log('[opsskill-ep01] Leveling speech segments -> voiceover_leveled.wav...');
    execFileSync(
      VENV_PYTHON,
      [LEVELER_SCRIPT, VOICEOVER_SRC, TRANSCRIPT_JSON, VOICEOVER_LEVELED_PUB],
      {stdio: 'inherit', windowsHide: true, timeout: 180000}
    );
  } else {
    console.log(`[opsskill-ep01] Using up-to-date ${VOICEOVER_LEVELED_PUB}`);
  }

  if (fs.existsSync(MUSIC_SRC)) {
    copyIfNeeded(MUSIC_SRC, MUSIC_PUB);
    console.log(`[opsskill-ep01] Synced voiceover_clean.wav + music.mp3 -> ${PUBLIC_DIR}`);
  } else {
    console.log(`[opsskill-ep01] Using synthesized musical groove bg_ambient_loop.wav (v${SFX_VERSION})`);
  }
  ensureAudioCues();
}

function resolveStillFrames() {
  const transcript = JSON.parse(fs.readFileSync(TRANSCRIPT_JSON, 'utf8'));
  const segments = transcript.segments ?? [];
  const totalDur = Number(transcript.duration ?? 421.52);

  const findStart = (patterns, minSec, fallbackSec) => {
    for (const seg of segments) {
      if (seg.start < minSec) continue;
      for (const re of patterns) {
        if (re.test(seg.text)) return Math.max(minSec, seg.start);
      }
    }
    return Math.max(minSec, fallbackSec);
  };

  const b2 = findStart([/3 pieces of writing/i, /example 1/i], 20, 30.48);
  const b3 = findStart([/exact 5/i, /five tails/i, /5 tails/i], b2 + 20, 88.64);
  const b3Tell1 = findStart([/rapidly evolving landscape/i, /essay and email again/i], b3, 97.56);
  const b3Tell2 = findStart([/sentence reading|sentence rhythm|19 words/i, /give it a wee too/i], b3Tell1 + 10, 115.52);
  const b3Tell2Ai = findStart([/19 words/i], b3Tell2, 127.18);
  const b3Tell2Human = findStart([/humans don't write/i, /match on them/i], b3Tell2Ai + 6, 138.00);
  const b4 = findStart([/paid humanizer/i, /working system/i, /three step/i], b3 + 60, 215.70);
  const b4Step1 = findStart([/concrete/i, /before asked/i], b4 + 6, 231.20);
  const b4Step2 = findStart([/step two/i, /voice and give/i], b4Step1 + 10, 249.06);
  const b4Diff1 = findStart([/friday office|watch what happens/i, /those two steps/i], b4Step2 + 18, 282.50);
  const b4Diff1After = findStart([/after, we play|onboarding|timetable bug/i], b4Diff1 + 6, 293.58);
  const b4Diff1Check = findStart([/any manager reading/i, /shota/i], b4Diff1After + 10, 310.70);
  const b5 = findStart([/humanizer websites/i, /vetted/i], b4 + 80, 366.56);
  const b5Row2 = findStart([/make it sound human/i, /one liner/i], b5 + 5, 375.86);
  const b5Row3 = findStart([/reading block|use it/i, /20-second codes/i], b5Row2 + 4, 382.82);
  const b5Blueprint = findStart([/copypiece|blacklist|description below/i], b5Row3 + 6, 392.78);
  const b5NextVid = findStart([/next video/i], b5Blueprint + 8, 405.18);
  const b5Subscribe = findStart([/subscribe/i, /don't miss it/i], b5NextVid + 4, 413.50);

  void totalDur;
  return {
    hookScan: 96,
    rhythmChart: Math.round((b3Tell2Human + 5.5) * FPS),
    diff: Math.round((b4Diff1Check + 1.5) * FPS),
    verdict: Math.round((b5Row3 + 4.0) * FPS),
    subscribe: Math.round((b5Subscribe + 3.0) * FPS),
  };
}

function renderPreviewSegment(remotionCli, localChrome, frameRange, outMp4, label) {
  const {ffprobe} = locateFfmpeg();
  const concurrency = Number(process.env.REMOTION_CONCURRENCY ?? '2');
  const tmpMp4 = `${outMp4}.tmp.${process.pid}.mp4`;
  const renderArgs = [
    remotionCli,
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
    `--concurrency=${concurrency}`,
    '--overwrite',
  ];
  if (localChrome) {
    renderArgs.push(`--browser-executable=${localChrome}`);
  }
  try {
    console.log(`[opsskill-ep01] Rendering ${label} frames ${frameRange} (concurrency=${concurrency}) -> ${outMp4}...`);
    execFileSync(process.execPath, renderArgs, {stdio: 'inherit', windowsHide: true, timeout: 600000});
    if (!fs.existsSync(tmpMp4) || fs.statSync(tmpMp4).size < 20_000) {
      throw new Error(`Rendered ${label} MP4 is missing or unexpectedly small.`);
    }
    if (ffprobe) {
      const raw = execFileSync(
        ffprobe.path,
        [
          '-v',
          'error',
          '-show_entries',
          'stream=codec_type,codec_name,pix_fmt,width,height,r_frame_rate,sample_rate,channels',
          '-show_entries',
          'format=duration',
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
        throw new Error(`ffprobe failed: missing video or audio stream in ${label}.`);
      }
      console.log(
        `[opsskill-ep01] Verified ${label}: ${video.codec_name} ${video.pix_fmt} ${video.width}x${video.height} @ ${video.r_frame_rate}, audio=${audio.codec_name} ${audio.sample_rate}Hz, dur=${Number(probe.format?.duration).toFixed(2)}s`
      );
    }
    fs.renameSync(tmpMp4, outMp4);
  } finally {
    if (fs.existsSync(tmpMp4)) {
      fs.rmSync(tmpMp4, {force: true});
    }
  }
}

function renderPreview(remotionCli, localChrome) {
  fs.mkdirSync(OUT_DIR, {recursive: true});
  fs.mkdirSync(FRAMES_DIR, {recursive: true});

  const startedAt = Date.now();
  renderPreviewSegment(remotionCli, localChrome, '0-450', PREVIEW_MP4, 'intro preview');
  renderPreviewSegment(remotionCli, localChrome, '12240-12690', PREVIEW_OUTRO_MP4, 'outro subscribe preview');

  const stills = resolveStillFrames();
  const stillEntries = [
    ['frame_hook_scan.png', stills.hookScan],
    ['frame_rhythm_chart.png', stills.rhythmChart],
    ['frame_diff.png', stills.diff],
    ['frame_verdict.png', stills.verdict],
    ['frame_subscribe.png', stills.subscribe],
  ];
  for (const [fileName, frameNum] of stillEntries) {
    const outPng = path.join(FRAMES_DIR, fileName);
    const args = [
      remotionCli,
      'still',
      ENTRYPOINT,
      COMPOSITION_ID,
      outPng,
      `--frame=${frameNum}`,
      '--image-format=png',
      '--overwrite',
    ];
    if (localChrome) {
      args.push(`--browser-executable=${localChrome}`);
    }
    console.log(`[opsskill-ep01] Rendering still ${fileName} (frame ${frameNum}, ${(frameNum / FPS).toFixed(2)}s)...`);
    execFileSync(process.execPath, args, {stdio: 'inherit', windowsHide: true, timeout: 180000});
    if (!fs.existsSync(outPng) || fs.statSync(outPng).size < 20_000) {
      throw new Error(`Still ${outPng} is missing or unexpectedly small.`);
    }
    console.log(`[opsskill-ep01] Verified ${fileName}: ${(fs.statSync(outPng).size / 1024).toFixed(1)} KB`);
  }

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
  console.log(`[opsskill-ep01] PREVIEW PASS in ${elapsedSec}s`);
}

function renderFull(remotionCli, localChrome) {
  const {ffprobe} = locateFfmpeg();
  fs.mkdirSync(OUT_DIR, {recursive: true});
  const concurrency = Number(process.env.REMOTION_CONCURRENCY ?? '2');
  const tmpMp4 = path.join(OUT_DIR, `final_video.tmp.${process.pid}.mp4`);
  const args = [
    remotionCli,
    'render',
    ENTRYPOINT,
    COMPOSITION_ID,
    tmpMp4,
    '--codec=h264',
    '--image-format=png',
    '--color-space=bt709',
    '--pixel-format=yuv420p',
    '--crf=20',
    '--audio-bitrate=192k',
    `--concurrency=${concurrency}`,
    '--overwrite',
  ];
  if (localChrome) {
    args.push(`--browser-executable=${localChrome}`);
  }

  const startedAt = Date.now();
  try {
    console.log(`[opsskill-ep01] Rendering FULL ${COMPOSITION_ID} (concurrency=${concurrency}) -> ${FINAL_MP4}...`);
    execFileSync(process.execPath, args, {stdio: 'inherit', windowsHide: true, timeout: 10800000});
    if (!fs.existsSync(tmpMp4) || fs.statSync(tmpMp4).size < 100_000) {
      throw new Error('Rendered full MP4 is missing or unexpectedly small.');
    }
    if (ffprobe) {
      const raw = execFileSync(
        ffprobe.path,
        [
          '-v',
          'error',
          '-show_entries',
          'stream=codec_type,codec_name,pix_fmt,color_space,color_range,width,height,r_frame_rate,nb_frames,sample_rate,channels',
          '-show_entries',
          'format=duration',
          '-of',
          'json',
          tmpMp4,
        ],
        {encoding: 'utf8', windowsHide: true, timeout: 20000}
      );
      const probe = JSON.parse(raw);
      const video = probe.streams?.find((s) => s.codec_type === 'video');
      const audio = probe.streams?.find((s) => s.codec_type === 'audio');
      if (!video || !audio) {
        throw new Error('ffprobe verification failed: missing video or audio stream in final_video.mp4.');
      }
      if (video.codec_name !== 'h264' || video.pix_fmt !== 'yuv420p') {
        throw new Error(
          `Unexpected video encoding: codec=${String(video.codec_name)}, pix_fmt=${String(video.pix_fmt)}`
        );
      }
      if (Number(video.width) !== 1920 || Number(video.height) !== 1080 || video.r_frame_rate !== '30/1') {
        throw new Error(
          `Unexpected video geometry/fps: ${String(video.width)}x${String(video.height)} @ ${String(video.r_frame_rate)}`
        );
      }
      if (audio.codec_name !== 'aac' || Number(audio.sample_rate) !== 48000) {
        throw new Error(
          `Unexpected audio stream: codec=${String(audio.codec_name)}, sample_rate=${String(audio.sample_rate)}`
        );
      }
      const durationSec = Number(probe.format?.duration);
      if (!Number.isFinite(durationSec) || Math.abs(durationSec - 423.03) > 1.5) {
        throw new Error(`Unexpected final MP4 duration: ${String(probe.format?.duration)}s`);
      }
      console.log(
        `[opsskill-ep01] Verified video: ${video.codec_name} ${video.pix_fmt} color_space=${String(video.color_space)} color_range=${String(video.color_range)} ${video.width}x${video.height} @ ${video.r_frame_rate} nb_frames=${String(video.nb_frames)}`
      );
      console.log(
        `[opsskill-ep01] Verified audio: ${audio.codec_name} ${audio.sample_rate}Hz ch=${audio.channels}`
      );
      console.log(`[opsskill-ep01] Verified duration: ${durationSec.toFixed(2)}s`);
    }
    fs.renameSync(tmpMp4, FINAL_MP4);
    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
    const sizeMb = (fs.statSync(FINAL_MP4).size / 1_048_576).toFixed(2);
    console.log(`[opsskill-ep01] FULL PASS: ${FINAL_MP4} (${sizeMb} MB) in ${elapsedSec}s`);
  } finally {
    if (fs.existsSync(tmpMp4)) {
      fs.rmSync(tmpMp4, {force: true});
    }
  }
}

function main() {
  syncAssets();
  const remotionCli = getRemotionCliPath();
  const localChrome = findLocalChrome();
  if (process.argv.includes('--preview')) {
    renderPreview(remotionCli, localChrome);
    return;
  }
  renderFull(remotionCli, localChrome);
}

try {
  main();
} catch (error) {
  console.error('[opsskill-ep01] FAIL:', error instanceof Error ? error.message : String(error));
  process.exit(1);
}
