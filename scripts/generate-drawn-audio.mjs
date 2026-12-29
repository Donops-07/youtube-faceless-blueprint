import fs from 'node:fs';
import path from 'node:path';

const SR = 48_000;
const OUT_DIR = path.join(process.cwd(), 'public', 'drawn-logic', 'audio');

function ensureDir(dir) {
  fs.mkdirSync(dir, {recursive: true});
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
      const s = Math.max(-1, Math.min(1, channels[ch][i]));
      buf.writeInt16LE(Math.round(s * 32767), offset);
      offset += 2;
    }
  }

  ensureDir(path.dirname(filePath));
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

function normalizeAndReport(name, channels, targetRmsDb = -12.0, maxPeakDb = -2.0) {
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
  const scale = Math.min(10 ** (targetRmsDb / 20) / Math.max(rms, 1e-6), 10 ** (maxPeakDb / 20) / peak);
  for (let ch = 0; ch < channels.length; ch += 1) {
    for (let i = 0; i < n; i += 1) {
      channels[ch][i] *= scale;
    }
  }
  const finalRmsDb = 20 * Math.log10(Math.max(1e-6, rms * scale));
  const finalPeakDb = 20 * Math.log10(Math.max(1e-6, peak * scale));
  console.log(`  [audio] ${name.padEnd(24)} ${(n / SR).toFixed(2)}s | RMS=${finalRmsDb.toFixed(1)} dBFS | Peak=${finalPeakDb.toFixed(1)} dBFS`);
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

function generateBgSketchGroove() {
  // Seamless 16.0s upbeat "Sketchbook Groove" at 120 BPM (4 bars * 4.0s -> 32 beats, 64 eighth steps)
  // Wait: at 120 BPM, 1 beat = 0.5s, 1 bar (4/4) = 2.0s. Across 16.0s = 8 bars (each chord gets 2 bars = 4.0s).
  // Friendly inquisitive explainer progression: Fmaj7 -> Dm7 -> Bbmaj7 -> C9sus4/C7
  const durationSec = 16.0;
  const chordDurSec = 4.0;
  const beatSec = 0.5; // 120 BPM
  const eighthSec = 0.25;
  const n = Math.round(durationSec * SR);
  const left = new Float32Array(n);
  const right = new Float32Array(n);

  // Quantize to integer cycles per 16s for click-free infinite loop
  const q = (hz) => Math.max(1, Math.round(hz * durationSec)) / durationSec;

  const chords = [
    {
      // Fmaj7: F3, A3, C4, E4, G4
      bassWalk: [q(87.31), q(87.31), q(110.0), q(130.81), q(87.31), q(98.0), q(110.0), q(130.81)],
      pad: [q(174.61), q(220.0), q(261.63), q(329.63), q(392.0)],
      marimba: [
        q(523.25), 0, q(659.25), q(587.33), q(523.25), 0, q(440.0), q(523.25),
        q(659.25), 0, q(783.99), q(659.25), q(523.25), q(440.0), q(392.0), 0,
      ],
    },
    {
      // Dm7: D3, F3, A3, C4, E4
      bassWalk: [q(73.42), q(73.42), q(87.31), q(110.0), q(73.42), q(82.41), q(87.31), q(98.0)],
      pad: [q(146.83), q(174.61), q(220.0), q(261.63), q(329.63)],
      marimba: [
        q(587.33), 0, q(659.25), q(523.25), q(440.0), 0, q(523.25), q(587.33),
        q(698.46), 0, q(659.25), q(587.33), q(440.0), q(392.0), q(349.23), 0,
      ],
    },
    {
      // Bbmaj7: Bb2, D3, F3, A3, C4
      bassWalk: [q(116.54), q(116.54), q(87.31), q(73.42), q(116.54), q(110.0), q(98.0), q(87.31)],
      pad: [q(116.54), q(146.83), q(174.61), q(220.0), q(261.63)],
      marimba: [
        q(466.16), 0, q(587.33), q(523.25), q(440.0), 0, q(523.25), q(587.33),
        q(698.46), 0, q(587.33), q(523.25), q(466.16), 0, q(440.0), q(392.0),
      ],
    },
    {
      // C9sus4 -> C7 resolution back to Fmaj7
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

    // 1. Soft Rhodes chord swells (bar downbeat + gentle beat 3.5 upbeat)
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

    // 2. Syncopated woody marimba / kalimba melody (16 eighth-note steps per 4.0s chord block)
    const stepIdx = Math.min(15, Math.floor(chordT / eighthSec));
    const stepT = chordT - stepIdx * eighthSec;
    const mf = chord.marimba[stepIdx] ?? 0;
    let marL = 0;
    let marR = 0;
    if (mf > 0) {
      const mEnv = Math.min(1, stepT / 0.005) * Math.exp(-stepT * 10.5);
      // Woody marimba harmonic (~4x fundamental dies fast, crisp attack)
      const wood = 0.76 * Math.sin(2 * Math.PI * mf * stepT)
        + 0.19 * Math.sin(2 * Math.PI * mf * 2.0 * stepT) * Math.exp(-stepT * 16)
        + 0.12 * Math.sin(2 * Math.PI * mf * 4.0 * stepT) * Math.exp(-stepT * 42);
      const accent = stepIdx % 4 === 0 ? 1.0 : stepIdx % 2 === 0 ? 0.85 : 0.72;
      const pan = stepIdx % 2 === 0 ? -0.34 : 0.34;
      marL = wood * mEnv * accent * 0.28 * Math.cos(((pan + 1) * Math.PI) / 4);
      marR = wood * mEnv * accent * 0.28 * Math.sin(((pan + 1) * Math.PI) / 4);
    }

    // 3. Warm upright acoustic bass walking pulse (8 beats per 4.0s chord block)
    const beatIdx = Math.min(7, Math.floor(chordT / beatSec));
    const beatT = chordT - beatIdx * beatSec;
    const bf = chord.bassWalk[beatIdx] ?? q(87.31);
    const bassEnv = Math.min(1, beatT / 0.012) * Math.exp(-beatT * 4.2);
    const bass = (0.78 * Math.sin(2 * Math.PI * bf * t) + 0.22 * Math.sin(2 * Math.PI * bf * 2 * t) * Math.exp(-beatT * 8)) * bassEnv * 0.24;

    // 4. Crisp brushed shaker + subtle woodblock rim-tick on off-beats
    const white = rand();
    shakerLp += 0.36 * (white - shakerLp);
    const highNoise = shakerLp - shakerHpPrev * 0.65;
    shakerHpPrev = shakerLp;
    const shakerAccent = stepIdx % 2 === 1 ? 1.0 : 0.45;
    const shaker = highNoise * Math.min(1, stepT / 0.004) * Math.exp(-stepT * 36) * 0.10 * shakerAccent;

    // Woodblock on beats 2 & 4 (stepIdx 2, 6, 10, 14)
    let block = 0;
    if (stepIdx % 4 === 2) {
      const bEnv = Math.min(1, stepT / 0.002) * Math.exp(-stepT * 52);
      block = (0.7 * Math.sin(2 * Math.PI * 820 * stepT) + 0.3 * Math.sin(2 * Math.PI * 1380 * stepT)) * bEnv * 0.075;
    }

    // Soft kick thump on beats 1 & 3 (stepIdx 0, 4, 8, 12)
    let kick = 0;
    if (stepIdx % 4 === 0) {
      const kf = 56 + 68 * Math.exp(-stepT * 28);
      const kEnv = Math.min(1, stepT / 0.004) * Math.exp(-stepT * 14);
      kick = Math.sin(2 * Math.PI * kf * stepT) * kEnv * 0.19;
    }

    const rawL = padL + marL + bass + kick + shaker * 0.85 + block * 0.8;
    const rawR = padR + marR + bass + kick + shaker + block * 1.1;

    // Smooth 1-pole low-pass at 2.6 kHz so narrator voice stays ultra-crisp
    lpL += cutoffAlpha * (rawL - lpL);
    lpR += cutoffAlpha * (rawR - lpR);
    // Gentle soft-clipping glue (keeps crest factor warm so groove reads clearly on mobile speakers)
    left[i] = Math.tanh(lpL * 2.1) * 0.65;
    right[i] = Math.tanh(lpR * 2.1) * 0.65;
  }

  normalizeAndReport('bg_sketch_groove.wav', [left, right], -12.0, -2.0);
  writePcm16Wav(path.join(OUT_DIR, 'bg_sketch_groove.wav'), [left, right], SR);
}

function generateSfx() {
  // 1. sfx_paper_whoosh.wav (0.24s)
  {
    const n = Math.round(0.24 * SR);
    const out = new Float32Array(n);
    const rand = makeRng(101);
    let lp = 0;
    let prev = 0;
    for (let i = 0; i < n; i += 1) {
      const u = i / n;
      const t = i / SR;
      const w = rand();
      const alpha = 0.06 + 0.34 * Math.sin(Math.PI * u);
      lp += alpha * (w - lp);
      const bp = lp - prev * 0.84;
      prev = lp;
      const env = Math.sin(Math.PI * u) ** 1.15;
      const flap = Math.sin(2 * Math.PI * (120 + 60 * u) * t) * Math.exp(-t * 22) * 0.16;
      out[i] = bp * env * 0.95 + flap;
    }
    normalizeAndReport('sfx_paper_whoosh.wav', [out], -15.0, -3.0);
    writeMonoWav(path.join(OUT_DIR, 'sfx_paper_whoosh.wav'), out);
  }

  // 2. sfx_pencil_draw.wav (0.22s textured graphite scratch)
  {
    const n = Math.round(0.22 * SR);
    const out = new Float32Array(n);
    const rand = makeRng(202);
    let lp = 0;
    let hp = 0;
    for (let i = 0; i < n; i += 1) {
      const u = i / n;
      const t = i / SR;
      const w = rand();
      lp += 0.45 * (w - lp);
      const tex = lp - hp * 0.72;
      hp = lp;
      const mod = 0.65 + 0.35 * Math.sin(2 * Math.PI * 36 * t) * Math.cos(2 * Math.PI * 19 * t);
      const env = Math.min(1, u / 0.08) * Math.min(1, (1 - u) / 0.18);
      out[i] = tex * mod * env * 0.75;
    }
    normalizeAndReport('sfx_pencil_draw.wav', [out], -16.5, -4.0);
    writeMonoWav(path.join(OUT_DIR, 'sfx_pencil_draw.wav'), out);
  }

  // 3. sfx_marker_swipe.wav (0.18s smooth felt-tip highlighter sweep)
  {
    const n = Math.round(0.18 * SR);
    const out = new Float32Array(n);
    const rand = makeRng(303);
    let lp = 0;
    let prev = 0;
    for (let i = 0; i < n; i += 1) {
      const u = i / n;
      const w = rand();
      lp += (0.18 + 0.16 * u) * (w - lp);
      const bp = lp - prev * 0.78;
      prev = lp;
      const env = Math.sin(Math.PI * u) ** 0.9;
      out[i] = bp * env * 0.9;
    }
    normalizeAndReport('sfx_marker_swipe.wav', [out], -16.0, -4.0);
    writeMonoWav(path.join(OUT_DIR, 'sfx_marker_swipe.wav'), out);
  }

  // 4. sfx_pop.wav (0.09s snappy upward pitch pop)
  {
    const n = Math.round(0.09 * SR);
    const out = new Float32Array(n);
    let phase = 0;
    for (let i = 0; i < n; i += 1) {
      const u = i / n;
      const t = i / SR;
      const f = 260 + 540 * (u ** 0.7);
      phase += (2 * Math.PI * f) / SR;
      const env = Math.min(1, t / 0.004) * Math.exp(-t * 36);
      out[i] = Math.sin(phase) * env * 0.75;
    }
    normalizeAndReport('sfx_pop.wav', [out], -15.5, -3.5);
    writeMonoWav(path.join(OUT_DIR, 'sfx_pop.wav'), out);
  }

  // 5. sfx_stamp.wav (0.24s punchy rubber-stamp thud + wooden tap)
  {
    const n = Math.round(0.24 * SR);
    const out = new Float32Array(n);
    const rand = makeRng(505);
    let phase = 0;
    let lp = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const f = 92 * Math.exp(-t * 14) + 38;
      phase += (2 * Math.PI * f) / SR;
      const thud = Math.sin(phase) * Math.exp(-t * 14) * 0.72;
      const click = (Math.sin(2 * Math.PI * 1050 * t) + 0.5 * Math.sin(2 * Math.PI * 2100 * t)) * Math.exp(-t * 95) * 0.25;
      lp += 0.28 * (rand() - lp);
      const slap = lp * Math.exp(-t * 48) * 0.35;
      out[i] = thud + click + slap;
    }
    normalizeAndReport('sfx_stamp.wav', [out], -13.5, -2.5);
    writeMonoWav(path.join(OUT_DIR, 'sfx_stamp.wav'), out);
  }

  // 6. sfx_chime.wav (0.34s bright ascending xylophone/bell shimmer)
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
          val += (0.76 * Math.sin(2 * Math.PI * note.f * dt) + 0.24 * Math.sin(2 * Math.PI * note.f * 2 * dt) * Math.exp(-dt * 16)) * env * 0.38;
        }
      }
      out[i] = val;
    }
    normalizeAndReport('sfx_chime.wav', [out], -15.0, -3.0);
    writeMonoWav(path.join(OUT_DIR, 'sfx_chime.wav'), out);
  }

  // 7. sfx_alert_red.wav (0.30s dramatic descending minor-second tension pluck + low pulse)
  {
    const n = Math.round(0.30 * SR);
    const out = new Float32Array(n);
    let lpPhase = 0;
    for (let i = 0; i < n; i += 1) {
      const t = i / SR;
      const env1 = Math.min(1, t / 0.005) * Math.exp(-t * 10);
      const t2 = t - 0.085;
      const env2 = t2 >= 0 ? Math.min(1, t2 / 0.005) * Math.exp(-t2 * 9) : 0;
      const f1 = 293.66; // D4
      const f2 = 220.0; // A3 (drop)
      const hit1 = (0.7 * Math.sin(2 * Math.PI * f1 * t) + 0.3 * Math.sin(2 * Math.PI * f1 * 1.5 * t)) * env1 * 0.42;
      const hit2 = t2 >= 0 ? (0.75 * Math.sin(2 * Math.PI * f2 * t2) + 0.25 * Math.sin(2 * Math.PI * f2 * 2 * t2)) * env2 * 0.48 : 0;
      lpPhase += (2 * Math.PI * (74 * Math.exp(-t * 5) + 46)) / SR;
      const sub = Math.sin(lpPhase) * Math.exp(-t * 7.5) * 0.4;
      out[i] = hit1 + hit2 + sub;
    }
    normalizeAndReport('sfx_alert_red.wav', [out], -13.5, -2.5);
    writeMonoWav(path.join(OUT_DIR, 'sfx_alert_red.wav'), out);
  }
}

function stageDrawnLogicBrandAssets() {
  const srcDir = path.join(process.cwd(), 'assets', 'drawn-logic', 'brand');
  const destDir = path.join(process.cwd(), 'public', 'drawn-logic', 'brand');
  if (!fs.existsSync(srcDir)) {
    return;
  }
  ensureDir(destDir);
  const files = ['logo.jpg', 'channel_subscribe.png', 'drawn-logic-logo.png'];
  let copied = 0;
  for (const name of files) {
    const src = path.join(srcDir, name);
    if (!fs.existsSync(src)) {
      continue;
    }
    const dest = path.join(destDir, name);
    const shouldCopy =
      !fs.existsSync(dest) ||
      fs.statSync(src).size !== fs.statSync(dest).size ||
      fs.statSync(src).mtimeMs > fs.statSync(dest).mtimeMs + 1000;
    if (shouldCopy) {
      fs.copyFileSync(src, dest);
      copied += 1;
    }
  }
  console.log(`[drawn-audio] Brand assets staged in ${destDir} (${copied} updated).`);
}

function main() {
  ensureDir(OUT_DIR);
  console.log(`[drawn-audio] Synthesizing upbeat background song + 7 sketchbook SFX -> ${OUT_DIR}`);
  generateBgSketchGroove();
  generateSfx();
  stageDrawnLogicBrandAssets();
  console.log('[drawn-audio] PASS: all 8 WAV assets generated.');
}

main();
