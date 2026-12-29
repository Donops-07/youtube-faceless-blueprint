import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  downloadWhisperModel,
  installWhisperCpp,
  transcribe,
} from '@remotion/install-whisper-cpp';
import {locateFfmpeg} from './ffmpeg-locator.mjs';

const ROOT_DIR = process.cwd();
const ASSETS_DIR = path.join(ROOT_DIR, 'assets');
const WHISPER_DIR = path.join(ROOT_DIR, 'whisper.cpp');
const WHISPER_VERSION = '1.5.5';
const ALLOWED_MODELS = new Set(['tiny.en', 'base.en']);
const FPS = 30;
const TARGET_SR = 48_000;
const TARGET_CH = 2;

const SILENCE_RMS_THRESHOLD = 0.01; // -40 dBFS
const RMS_WINDOW_SEC = 0.01; // 10 ms frames (480 samples @ 48 kHz)
const MAX_PAUSE_TRIGGER_SEC = 0.45;
const KEEP_PAUSE_HALF_SEC = 0.11; // 0.22s total kept pause
const EDGE_TRIM_TRIGGER_SEC = 0.2;
const EDGE_KEEP_SEC = 0.12;
const CROSSFADE_SEC = 0.015;
const FADE_IN_SEC = 0.015;
const FADE_OUT_SEC = 0.04;
const TARGET_PEAK = 10 ** (-1.0 / 20); // -1.0 dBFS

const AUTO_INPUT_CANDIDATES = [
  'voiceover.wav',
  'voiceover.mp3',
  'voiceover.m4a',
  'voiceover.aac',
  'voiceover.flac',
];

const FALLBACK_ACT_SCRIPTS = [
  {
    act: 1,
    startSec: 0,
    endSec: 25,
    text: 'Look at seat 14A and seat 14B on the exact same airplane. Same legroom, same snack, same destination. Yet one passenger paid $140, and the person sitting inches away paid $680. That looks like random price gouging. It is not. It is seat-map math.',
  },
  {
    act: 2,
    startSec: 25,
    endSec: 90,
    text: 'Before a single ticket sells, this 180-seat flight already owes $32,400 in fixed operating costs: fuel at 35%, crew at 25%, lease and maintenance at 23%, airport and gate fees at 11%, and navigation and insurance at 6%. Split across 180 seats, that is $180 per seat just to break even. Charge everyone a flat $140 and even a 100% full plane loses $7,200. At a realistic 85% load of 153 passengers, it loses $10,980. Break-even at 153 seats requires $211.76 flat. Airlines fight two opposite traps: spoilage, where an empty seat expires worth $0 when the door closes, and dilution, where a $680 buyer grabs a $140 seat and burns $540.',
  },
  {
    act: 3,
    startSec: 90,
    endSec: 210,
    text: 'So airlines split the cabin into fare buckets from day minus 90 to departure. Bucket Q opens 45 seats at $140, bringing in $6,300 while still sitting $26,100 underwater. Once capped, it locks and Bucket K opens 50 seats at $175, reaching $15,050 cumulative. Bucket M sells 30 seats at $230 for $21,950. Bucket B adds 18 seats at $360. At 143 seats sold, the plane is almost full, yet revenue is $28,430 and the airline is still losing $3,970. Then Bucket Y opens the final 10 seats at $680. Seat 144, 145, 146, 147, and seat 148 leave the flight $570 in the red. Seat 149 flips the flight profitable at plus $110. By seat 153, revenue hits $35,230 for a $2,830 profit — roughly an 8.0% margin — while 27 unsold seats spoil at $0.',
  },
  {
    act: 4,
    startSec: 210,
    endSec: 250,
    text: 'Now step back for the twist. Those 45 early Bucket Q seats earned $6,300. Those last 10 Bucket Y seats earned $6,800 — $500 more from 35 fewer seats. Early flyers help carry fixed costs so the route flies; late flyers push the cabin over the $32,400 wall. Next up: if Buy Now Pay Later charges zero percent interest, how do they actually make money?',
  },
];

function parseArgs(argv) {
  const opts = {
    input: null,
    outputAudio: path.join(ROOT_DIR, 'public', 'voiceover.wav'),
    output16k: path.join(ROOT_DIR, 'tmp', 'voiceover-16k.wav'),
    outputTranscript: path.join(ROOT_DIR, 'src', 'data', 'transcript.json'),
    outputSrt: path.join(ROOT_DIR, 'out', 'captions.srt'),
    model: 'base.en',
    fallbackOnly: false,
    transcribeOnly: false,
    title: 'Why Two Identical Airplane Seats Cost $140 and $680',
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--input' && next) {
      opts.input = path.resolve(ROOT_DIR, next);
      i += 1;
    } else if (arg === '--output-audio' && next) {
      opts.outputAudio = path.resolve(ROOT_DIR, next);
      i += 1;
    } else if (arg === '--output-16k' && next) {
      opts.output16k = path.resolve(ROOT_DIR, next);
      i += 1;
    } else if (arg === '--output-transcript' && next) {
      opts.outputTranscript = path.resolve(ROOT_DIR, next);
      i += 1;
    } else if (arg === '--output-srt' && next) {
      opts.outputSrt = path.resolve(ROOT_DIR, next);
      i += 1;
    } else if (arg === '--model' && next) {
      opts.model = next;
      i += 1;
    } else if (arg === '--title' && next) {
      opts.title = next;
      i += 1;
    } else if (arg === '--fallback-only') {
      opts.fallbackOnly = true;
    } else if (arg === '--transcribe-only') {
      opts.transcribeOnly = true;
    } else {
      throw new Error(`Unknown or incomplete flag: ${arg}`);
    }
  }

  if (!ALLOWED_MODELS.has(opts.model)) {
    throw new Error(
      `Disallowed Whisper model "${opts.model}". Only lightweight models (tiny.en, base.en) are permitted.`
    );
  }

  return opts;
}

function findInputAudio(explicitInput) {
  if (explicitInput) {
    if (!fs.existsSync(explicitInput)) {
      throw new Error(`Explicit --input file not found: ${explicitInput}`);
    }
    return explicitInput;
  }
  for (const name of AUTO_INPUT_CANDIDATES) {
    const candidate = path.join(ASSETS_DIR, name);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function readWavPcm16(wavPath) {
  const buf = fs.readFileSync(wavPath);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error(`Invalid WAV container: ${wavPath}`);
  }

  let offset = 12;
  let audioFormat = 0;
  let numChannels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;

  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    offset += 8;
    if (chunkId === 'fmt ') {
      audioFormat = buf.readUInt16LE(offset);
      numChannels = buf.readUInt16LE(offset + 2);
      sampleRate = buf.readUInt32LE(offset + 4);
      bitsPerSample = buf.readUInt16LE(offset + 14);
    } else if (chunkId === 'data') {
      dataOffset = offset;
      dataSize = chunkSize;
      break;
    }
    offset += chunkSize + (chunkSize % 2);
  }

  if (audioFormat !== 1 || bitsPerSample !== 16 || dataOffset < 0) {
    throw new Error(
      `Unsupported WAV format (format=${audioFormat}, bits=${bitsPerSample}, dataOffset=${dataOffset})`
    );
  }

  const totalSamples = Math.floor(dataSize / 2);
  const frameCount = Math.floor(totalSamples / numChannels);
  const left = new Float32Array(frameCount);
  const right = new Float32Array(frameCount);

  let pos = dataOffset;
  for (let i = 0; i < frameCount; i += 1) {
    left[i] = buf.readInt16LE(pos) / 32768;
    if (numChannels >= 2) {
      right[i] = buf.readInt16LE(pos + 2) / 32768;
    } else {
      right[i] = left[i];
    }
    pos += numChannels * 2;
  }

  return {sampleRate, numChannels: 2, left, right};
}

function writeWavPcm16(filePath, left, right, sampleRate) {
  const numFrames = left.length;
  const numChannels = 2;
  const blockAlign = numChannels * 2;
  const dataBytes = numFrames * blockAlign;
  const buf = Buffer.allocUnsafe(44 + dataBytes);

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

  let pos = 44;
  for (let i = 0; i < numFrames; i += 1) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), pos);
    buf.writeInt16LE(Math.round(r * 32767), pos + 2);
    pos += 4;
  }

  fs.mkdirSync(path.dirname(filePath), {recursive: true});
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

function percentile(sorted, p) {
  if (sorted.length === 0) return -90;
  const idx = Math.max(0, Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

function softLimit(x, threshold = 0.89) {
  const ax = Math.abs(x);
  if (ax <= threshold) return x;
  const sign = x < 0 ? -1 : 1;
  const excess = (ax - threshold) / Math.max(1e-6, 1 - threshold);
  return sign * (threshold + (1 - threshold) * Math.tanh(excess));
}

function levelLoudnessSections(pcm) {
  const {sampleRate, left, right} = pcm;
  const totalFrames = left.length;
  const blockFrames = Math.round(sampleRate * 0.5); // 0.5 s blocks
  const numBlocks = Math.ceil(totalFrames / blockFrames);
  const blockDb = new Float32Array(numBlocks);

  for (let b = 0; b < numBlocks; b += 1) {
    const start = b * blockFrames;
    const end = Math.min(totalFrames, start + blockFrames);
    let sumSq = 0;
    for (let i = start; i < end; i += 1) {
      const m = 0.5 * (left[i] + right[i]);
      sumSq += m * m;
    }
    blockDb[b] = 20 * Math.log10(Math.max(1e-6, Math.sqrt(sumSq / Math.max(1, end - start))));
  }

  // Classify blocks into loud (>= -32 dBFS) vs quiet (< -32 dBFS), debouncing runs < 3 blocks (1.5s)
  const rawLoud = new Uint8Array(numBlocks);
  for (let b = 0; b < numBlocks; b += 1) {
    rawLoud[b] = blockDb[b] >= -32 ? 1 : 0;
  }

  // Smooth into macro regimes (a quiet/loud switch must sustain for at least 3 consecutive 0.5s blocks)
  const regimes = [];
  let rStart = 0;
  let curState = rawLoud[0] ?? 0;
  for (let b = 1; b < numBlocks; b += 1) {
    if (rawLoud[b] !== curState) {
      // Look ahead 3 blocks (1.5s) to avoid breaking on brief pauses inside loud speech
      let allNextMatch = true;
      for (let k = b; k < Math.min(numBlocks, b + 3); k += 1) {
        if (rawLoud[k] !== rawLoud[b]) {
          allNextMatch = false;
          break;
        }
      }
      if (allNextMatch) {
        regimes.push({startBlock: rStart, endBlock: b, isLoud: curState === 1});
        rStart = b;
        curState = rawLoud[b];
      }
    }
  }
  regimes.push({startBlock: rStart, endBlock: numBlocks, isLoud: curState === 1});

  // Target active p90 RMS = -14.8 dBFS (consistent across both quiet and loud recordings)
  const targetP90Db = -14.8;
  const blockGain = new Float32Array(numBlocks);
  let maxBoostDb = 0;

  for (const reg of regimes) {
    const startSample = reg.startBlock * blockFrames;
    const endSample = Math.min(totalFrames, reg.endBlock * blockFrames);
    const fineWin = Math.round(sampleRate * 0.02); // 20 ms RMS inside regime
    const fineVals = [];
    for (let s = startSample; s < endSample; s += fineWin) {
      const e = Math.min(endSample, s + fineWin);
      let sumSq = 0;
      for (let i = s; i < e; i += 1) {
        const m = 0.5 * (left[i] + right[i]);
        sumSq += m * m;
      }
      fineVals.push(20 * Math.log10(Math.max(1e-6, Math.sqrt(sumSq / Math.max(1, e - s)))));
    }
    fineVals.sort((a, b) => a - b);
    const regP90 = percentile(fineVals, 0.9);
    const gainDb = regP90 < -72 ? 0 : Math.max(-6, Math.min(40, targetP90Db - regP90));
    if (gainDb > maxBoostDb) maxBoostDb = gainDb;
    const gainLin = 10 ** (gainDb / 20);
    for (let b = reg.startBlock; b < reg.endBlock; b += 1) {
      blockGain[b] = gainLin;
    }
    console.log(
      `[prep-audio] Regime ${((reg.startBlock * 0.5)).toFixed(1)}s–${((reg.endBlock * 0.5)).toFixed(1)}s: p90=${regP90.toFixed(1)} dBFS -> gain ${gainDb >= 0 ? '+' : ''}${gainDb.toFixed(1)} dB`
    );
  }

  // Smooth 40 ms linear interpolation strictly across gain changes
  const outL = new Float32Array(totalFrames);
  const outR = new Float32Array(totalFrames);
  let curG = blockGain[0] ?? 1;
  const slewAlpha = 1 / Math.round(sampleRate * 0.04);
  for (let i = 0; i < totalFrames; i += 1) {
    const b = Math.min(numBlocks - 1, Math.floor(i / blockFrames));
    const targetG = blockGain[b] ?? 1;
    curG += (targetG - curG) * slewAlpha;
    outL[i] = softLimit(left[i] * curG, 0.88);
    outR[i] = softLimit(right[i] * curG, 0.88);
  }

  return {
    sampleRate,
    numChannels: 2,
    left: outL,
    right: outR,
    targetP90Db,
    maxBoostDb,
  };
}

function trimSilenceAndNormalize(pcm) {
  const leveled = levelLoudnessSections(pcm);
  const {sampleRate, left, right} = leveled;
  const totalFrames = left.length;
  const winSize = Math.round(sampleRate * RMS_WINDOW_SEC);
  const numWins = Math.ceil(totalFrames / winSize);

  const isSilent = new Uint8Array(numWins);
  const frameRmsDb = new Float32Array(numWins);
  for (let w = 0; w < numWins; w += 1) {
    const start = w * winSize;
    const end = Math.min(totalFrames, start + winSize);
    let sumSq = 0;
    for (let i = start; i < end; i += 1) {
      const m = 0.5 * (left[i] + right[i]);
      sumSq += m * m;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - start));
    frameRmsDb[w] = 20 * Math.log10(Math.max(1e-6, rms));
  }

  // Adaptive silence threshold anchored safely between noise floor and leveled speech
  const sortedDb = Array.from(frameRmsDb).sort((a, b) => a - b);
  const p15 = percentile(sortedDb, 0.15);
  const adaptiveThresholdDb = Math.max(-46, Math.min(-34, p15 + 10));
  const thresholdLinear = Math.min(SILENCE_RMS_THRESHOLD, 10 ** (adaptiveThresholdDb / 20));
  for (let w = 0; w < numWins; w += 1) {
    isSilent[w] = frameRmsDb[w] < adaptiveThresholdDb ? 1 : 0;
  }
  void thresholdLinear;

  // Build keep ranges [startSample, endSample)
  const keepRanges = [];
  let cursorWin = 0;
  let cutCount = 0;
  let removedSamples = 0;
  const maxPauseWins = Math.round(MAX_PAUSE_TRIGGER_SEC / RMS_WINDOW_SEC);
  const keepHalfWins = Math.round(KEEP_PAUSE_HALF_SEC / RMS_WINDOW_SEC);
  const edgeTriggerWins = Math.round(EDGE_TRIM_TRIGGER_SEC / RMS_WINDOW_SEC);
  const edgeKeepWins = Math.round(EDGE_KEEP_SEC / RMS_WINDOW_SEC);

  let segStartSample = 0;

  while (cursorWin < numWins) {
    if (isSilent[cursorWin] === 0) {
      cursorWin += 1;
      continue;
    }
    const silStart = cursorWin;
    while (cursorWin < numWins && isSilent[cursorWin] === 1) {
      cursorWin += 1;
    }
    const silEnd = cursorWin;
    const silLen = silEnd - silStart;

    if (silStart === 0) {
      // Leading silence
      if (silLen > edgeTriggerWins) {
        const trimTo = Math.max(0, (silEnd - edgeKeepWins) * winSize);
        segStartSample = trimTo;
        removedSamples += trimTo;
        cutCount += 1;
      }
    } else if (silEnd === numWins) {
      // Trailing silence
      if (silLen > edgeTriggerWins) {
        const keepEnd = Math.min(totalFrames, (silStart + edgeKeepWins) * winSize);
        keepRanges.push([segStartSample, keepEnd]);
        removedSamples += totalFrames - keepEnd;
        segStartSample = totalFrames;
        cutCount += 1;
      }
    } else if (silLen > maxPauseWins) {
      // Internal pause > 0.45s -> shorten to 0.22s (0.11s tail + 0.11s lead)
      const cutStart = (silStart + keepHalfWins) * winSize;
      const cutEnd = (silEnd - keepHalfWins) * winSize;
      if (cutEnd > cutStart) {
        keepRanges.push([segStartSample, cutStart]);
        segStartSample = cutEnd;
        removedSamples += cutEnd - cutStart;
        cutCount += 1;
      }
    }
  }

  if (segStartSample < totalFrames) {
    keepRanges.push([segStartSample, totalFrames]);
  }

  // Stitch keepRanges with 15 ms raised-cosine crossfade
  const xfSamples = Math.round(sampleRate * CROSSFADE_SEC);
  let outLen = 0;
  for (let r = 0; r < keepRanges.length; r += 1) {
    const [a, b] = keepRanges[r];
    outLen += b - a;
    if (r > 0) {
      outLen -= Math.min(xfSamples, b - a);
    }
  }

  const outL = new Float32Array(Math.max(1, outLen));
  const outR = new Float32Array(Math.max(1, outLen));
  let writePos = 0;

  for (let r = 0; r < keepRanges.length; r += 1) {
    const [a, b] = keepRanges[r];
    const len = b - a;
    if (r === 0 || writePos < xfSamples) {
      for (let i = 0; i < len; i += 1) {
        outL[writePos + i] = left[a + i];
        outR[writePos + i] = right[a + i];
      }
      writePos += len;
    } else {
      const ov = Math.min(xfSamples, len, writePos);
      const base = writePos - ov;
      for (let i = 0; i < ov; i += 1) {
        const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, ov - 1));
        outL[base + i] = outL[base + i] * (1 - w) + left[a + i] * w;
        outR[base + i] = outR[base + i] * (1 - w) + right[a + i] * w;
      }
      for (let i = ov; i < len; i += 1) {
        outL[base + i] = left[a + i];
        outR[base + i] = right[a + i];
      }
      writePos = base + len;
    }
  }

  const finalL = outL.subarray(0, writePos);
  const finalR = outR.subarray(0, writePos);

  // Peak normalize cleanly to -1.0 dBFS (never use afade!)
  let peak = 1e-6;
  for (let i = 0; i < finalL.length; i += 1) {
    const al = Math.abs(finalL[i]);
    const ar = Math.abs(finalR[i]);
    if (al > peak) peak = al;
    if (ar > peak) peak = ar;
  }
  const gain = Math.min(6.0, TARGET_PEAK / peak);

  const fadeInSamples = Math.min(finalL.length, Math.round(sampleRate * FADE_IN_SEC));
  const fadeOutSamples = Math.min(finalL.length, Math.round(sampleRate * FADE_OUT_SEC));
  for (let i = 0; i < finalL.length; i += 1) {
    let env = 1;
    if (i < fadeInSamples) {
      env *= i / Math.max(1, fadeInSamples);
    }
    const rem = finalL.length - 1 - i;
    if (rem < fadeOutSamples) {
      env *= rem / Math.max(1, fadeOutSamples);
    }
    finalL[i] *= gain * env;
    finalR[i] *= gain * env;
  }

  return {
    left: finalL,
    right: finalR,
    origDurationSec: totalFrames / sampleRate,
    trimmedDurationSec: finalL.length / sampleRate,
    removedSec: removedSamples / sampleRate,
    cutCount,
    gainDb: 20 * Math.log10(gain),
  };
}

function formatSrtTime(seconds) {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const hours = Math.floor(totalMs / 3_600_000);
  const mins = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function wrapSrtText(text, maxChars = 42) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const joined = words.join(' ');
  if (joined.length <= maxChars) return joined;

  // Split roughly evenly into 2 lines <= maxChars if possible
  const target = Math.ceil(joined.length / 2);
  let bestIdx = 1;
  let bestDiff = Infinity;
  let len = 0;
  for (let i = 0; i < words.length - 1; i += 1) {
    len += words[i].length + (i > 0 ? 1 : 0);
    const diff = Math.abs(len - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i + 1;
    }
  }
  const line1 = words.slice(0, bestIdx).join(' ');
  const line2 = words.slice(bestIdx).join(' ');
  return `${line1}\n${line2}`;
}

function writeSrtFromWords(words, srtPath) {
  const cues = [];
  let bucket = [];
  let charCount = 0;

  const flush = () => {
    if (bucket.length === 0) return;
    const start = bucket[0].start;
    const end = Math.max(start + 0.6, bucket[bucket.length - 1].end);
    const text = bucket
      .map((w) => w.word)
      .join(' ')
      .replace(/\s+([,.;!?])/g, '$1')
      .trim();
    if (text) {
      cues.push({start, end, text});
    }
    bucket = [];
    charCount = 0;
  };

  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    const prev = bucket[bucket.length - 1];
    if (prev && w.start - prev.end > 0.65) {
      flush();
    }
    bucket.push(w);
    charCount += w.word.length + 1;
    const dur = w.end - bucket[0].start;
    const endsSentence = /[.?!]$/.test(w.word);
    if (endsSentence && bucket.length >= 4) {
      flush();
    } else if (charCount >= 72 || bucket.length >= 12 || dur >= 4.2) {
      flush();
    }
  }
  flush();

  const lines = cues.map((cue, idx) => {
    return `${idx + 1}\n${formatSrtTime(cue.start)} --> ${formatSrtTime(cue.end)}\n${wrapSrtText(cue.text)}`;
  });

  fs.mkdirSync(path.dirname(srtPath), {recursive: true});
  fs.writeFileSync(srtPath, `${lines.join('\n\n')}\n`, 'utf8');
  return cues.length;
}

function findWhisperExecutable(baseDir) {
  const candidates =
    process.platform === 'win32'
      ? [
          path.join(baseDir, 'main.exe'),
          path.join(baseDir, 'build', 'bin', 'Release', 'whisper-cli.exe'),
          path.join(baseDir, 'build', 'bin', 'main.exe'),
        ]
      : [
          path.join(baseDir, 'main'),
          path.join(baseDir, 'build', 'bin', 'whisper-cli'),
          path.join(baseDir, 'build', 'bin', 'main'),
        ];
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

async function ensureWhisperAndModel(requestedModel) {
  const existingExe = findWhisperExecutable(WHISPER_DIR);
  if (!existingExe) {
    console.log(`[prep-audio] Installing whisper.cpp v${WHISPER_VERSION} into ${WHISPER_DIR}...`);
    await installWhisperCpp({
      to: WHISPER_DIR,
      version: WHISPER_VERSION,
    });
  } else {
    console.log(`[prep-audio] Found local whisper.cpp binary: ${existingExe}`);
  }

  const order = requestedModel === 'tiny.en' ? ['tiny.en'] : ['base.en', 'tiny.en'];
  for (const model of order) {
    const modelPath = path.join(WHISPER_DIR, `ggml-${model}.bin`);
    if (fs.existsSync(modelPath) && fs.statSync(modelPath).size > 50_000_000) {
      console.log(`[prep-audio] Using existing Whisper model: ${model}`);
      return model;
    }
    try {
      console.log(`[prep-audio] Downloading lightweight Whisper model "${model}"...`);
      await downloadWhisperModel({
        model,
        folder: WHISPER_DIR,
        printOutput: true,
      });
      if (fs.existsSync(modelPath) && fs.statSync(modelPath).size > 50_000_000) {
        return model;
      }
    } catch (err) {
      console.warn(
        `[prep-audio] Failed to download "${model}": ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }
  throw new Error('Could not download lightweight Whisper model (base.en or tiny.en).');
}

function detectAct(text, startSec, durationSec, prevAct) {
  const lower = text.toLowerCase();
  const frac = startSec / Math.max(1, durationSec);
  let act = prevAct;

  if (prevAct === 1 && (frac > 0.08 || /32,?400|fixed cost|operating cost|before a single|fuel|crew/i.test(lower))) {
    if (/32,?400|fixed|fuel|cost|before a single|180.?seat|expenses/i.test(lower)) {
      act = 2;
    }
  }
  if (prevAct <= 2 && frac > 0.25 && /bucket|day minus|90 days|ninety days|pricing tier|fare class|saver|economy/i.test(lower)) {
    act = 3;
  }
  if (prevAct <= 3 && frac > 0.65 && /step back|45.*seats|10.*seats|500 more|buy now|zero percent|bnpl|next video|twist|lesson|takeaway|bottom line/i.test(lower)) {
    act = 4;
  }

  return Math.max(prevAct, Math.min(4, act));
}

function normalizeWhisperOutput(whisperOutput, {title, audioFile, durationSec, model}) {
  const rawItems = whisperOutput.transcription ?? [];
  const words = [];

  for (const item of rawItems) {
    const startMs = Number(item.offsets?.from ?? 0);
    const endMs = Number(item.offsets?.to ?? startMs);
    const rawText = String(item.text ?? '').trim();
    if (!rawText || /^\[.*\]$/.test(rawText) || /^<.*>$/.test(rawText)) {
      continue;
    }

    // If item itself is short (splitOnWord=true), emit directly; otherwise spread across words
    const parts = rawText.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      const start = Math.max(0, startMs / 1000);
      const end = Math.max(start + 0.06, endMs / 1000);
      const tok = parts[0];
      // Merge standalone punctuation onto previous word for clean captions
      if (/^[,.;:!?]+$/.test(tok) && words.length > 0) {
        const prev = words[words.length - 1];
        prev.word += tok;
        prev.end = Math.max(prev.end, end);
        prev.endFrame = Math.round(prev.end * FPS);
      } else {
        words.push({
          word: tok,
          start: Number(start.toFixed(3)),
          end: Number(end.toFixed(3)),
          startFrame: Math.round(start * FPS),
          endFrame: Math.round(end * FPS),
        });
      }
    } else {
      const totalChars = Math.max(1, parts.reduce((acc, p) => acc + p.length, 0));
      let t = startMs / 1000;
      const span = Math.max(0.08 * parts.length, (endMs - startMs) / 1000);
      for (const part of parts) {
        const wDur = (part.length / totalChars) * span;
        const start = t;
        const end = t + wDur;
        t = end;
        words.push({
          word: part,
          start: Number(start.toFixed(3)),
          end: Number(end.toFixed(3)),
          startFrame: Math.round(start * FPS),
          endFrame: Math.round(end * FPS),
        });
      }
    }
  }

  // Group words into readable segments
  const segments = [];
  let segWords = [];
  let currentAct = 1;

  const flushSeg = () => {
    if (segWords.length === 0) return;
    const text = segWords.map((w) => w.word).join(' ').replace(/\s+([,.;!?])/g, '$1').trim();
    const start = segWords[0].start;
    const end = segWords[segWords.length - 1].end;
    currentAct = detectAct(text, start, durationSec, currentAct);
    segments.push({
      id: segments.length + 1,
      act: currentAct,
      start: Number(start.toFixed(3)),
      end: Number(end.toFixed(3)),
      startFrame: Math.round(start * FPS),
      endFrame: Math.round(end * FPS),
      text,
      words: segWords,
    });
    segWords = [];
  };

  for (const w of words) {
    const prev = segWords[segWords.length - 1];
    if (prev && w.start - prev.end > 0.55) {
      flushSeg();
    }
    segWords.push(w);
    if (/[.?!]$/.test(w.word) && segWords.length >= 4) {
      flushSeg();
    } else if (segWords.length >= 16) {
      flushSeg();
    }
  }
  flushSeg();

  const durationInFrames = Math.ceil((durationSec + 1.5) * FPS);
  return {
    title,
    fps: FPS,
    durationSec: Number(durationSec.toFixed(3)),
    durationInFrames,
    isFallbackTiming: false,
    hasAudio: true,
    audioFile,
    whisperModel: model,
    segments,
    words,
  };
}

function buildFallbackTranscript(title) {
  const words = [];
  const segments = [];

  for (const actBlock of FALLBACK_ACT_SCRIPTS) {
    const tokens = actBlock.text.split(/\s+/).filter(Boolean);
    const totalWeight = tokens.reduce((acc, t) => acc + Math.max(2, t.length), 0);
    const spanSec = actBlock.endSec - actBlock.startSec;
    let cursor = actBlock.startSec;
    const segWords = [];

    for (const token of tokens) {
      const dur = (Math.max(2, token.length) / totalWeight) * spanSec;
      const start = Number(cursor.toFixed(3));
      const end = Number((cursor + dur).toFixed(3));
      cursor += dur;
      const entry = {
        word: token,
        start,
        end,
        startFrame: Math.round(start * FPS),
        endFrame: Math.round(end * FPS),
      };
      words.push(entry);
      segWords.push(entry);
    }

    segments.push({
      id: actBlock.act,
      act: actBlock.act,
      start: actBlock.startSec,
      end: actBlock.endSec,
      startFrame: actBlock.startSec * FPS,
      endFrame: actBlock.endSec * FPS,
      text: actBlock.text,
      words: segWords,
    });
  }

  return {
    title,
    fps: FPS,
    durationSec: 250,
    durationInFrames: 7500,
    isFallbackTiming: true,
    hasAudio: false,
    audioFile: null,
    whisperModel: null,
    segments,
    words,
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.transcribeOnly) {
    if (!fs.existsSync(opts.output16k)) {
      throw new Error(`--transcribe-only requires existing 16kHz WAV at ${opts.output16k}`);
    }
    if (!fs.existsSync(opts.outputAudio)) {
      throw new Error(`--transcribe-only requires existing 48kHz WAV at ${opts.outputAudio}`);
    }
    const pcmOut = readWavPcm16(opts.output16k);
    const durationSec = pcmOut.left.length / pcmOut.sampleRate;
    const activeModel = await ensureWhisperAndModel(opts.model);
    console.log(`[prep-audio] --transcribe-only: transcribing ${opts.output16k} (${durationSec.toFixed(2)}s) with whisper.cpp (${activeModel})...`);
    const whisperOutput = await transcribe({
      inputPath: opts.output16k,
      whisperPath: WHISPER_DIR,
      whisperCppVersion: WHISPER_VERSION,
      model: activeModel,
      tokenLevelTimestamps: true,
      splitOnWord: true,
      language: 'en',
      printOutput: false,
    });
    const audioFileName = path.relative(path.join(ROOT_DIR, 'public'), opts.outputAudio).replace(/\\/g, '/');
    const transcript = normalizeWhisperOutput(whisperOutput, {
      title: opts.title,
      audioFile: audioFileName,
      durationSec,
      model: activeModel,
    });
    fs.mkdirSync(path.dirname(opts.outputTranscript), {recursive: true});
    fs.writeFileSync(opts.outputTranscript, `${JSON.stringify(transcript, null, 2)}\n`, 'utf8');
    const cueCount = writeSrtFromWords(transcript.words, opts.outputSrt);
    console.log(
      `[prep-audio] PASS: model=${activeModel}, duration=${transcript.durationSec}s (${transcript.durationInFrames} frames), segments=${transcript.segments.length}, words=${transcript.words.length}, srtCues=${cueCount}`
    );
    console.log(`[prep-audio] Transcript -> ${opts.outputTranscript}`);
    console.log(`[prep-audio] Captions   -> ${opts.outputSrt}`);
    return;
  }

  const inputPath = opts.fallbackOnly ? null : findInputAudio(opts.input);

  if (!inputPath) {
    const fallback = buildFallbackTranscript(opts.title);
    fs.mkdirSync(path.dirname(opts.outputTranscript), {recursive: true});
    fs.writeFileSync(opts.outputTranscript, `${JSON.stringify(fallback, null, 2)}\n`, 'utf8');
    const cueCount = writeSrtFromWords(fallback.words, opts.outputSrt);
    console.log('[prep-audio] No voiceover found in ./assets (using deterministic fallback timing).');
    console.log(`[prep-audio] Wrote fallback transcript -> ${opts.outputTranscript} (250s / 7,500 frames, ${fallback.words.length} words)`);
    console.log(`[prep-audio] Wrote fallback captions  -> ${opts.outputSrt} (${cueCount} cues)`);
    console.log('[prep-audio] To sync a real voiceover later:');
    console.log('  1. Drop your recording at ./assets/voiceover.mp3 (or .wav / .m4a)');
    console.log('  2. Run: npm run audio:prep');
    console.log('  3. Re-run: npm run typecheck && render preview');
    return;
  }

  const {ffmpeg} = locateFfmpeg();
  console.log(`[prep-audio] Input audio: ${inputPath}`);
  console.log(`[prep-audio] Using FFmpeg: ${ffmpeg.path} (${ffmpeg.source})`);

  const decodedWav = path.join(ROOT_DIR, 'tmp', `_decoded_48k_${process.pid}.wav`);
  fs.mkdirSync(path.dirname(decodedWav), {recursive: true});
  fs.mkdirSync(path.dirname(opts.outputAudio), {recursive: true});
  fs.mkdirSync(path.dirname(opts.output16k), {recursive: true});

  try {
    // Prefer studio Python DSP enhancer (intro splice + per-regime noisereduce + broadcast EQ/comp + gate + two-pass loudnorm)
    let usedPythonEnhancer = false;
    const enhancerScript = path.join(ROOT_DIR, 'scripts', 'enhance-voiceover.py');
    if (fs.existsSync(enhancerScript)) {
      try {
        execFileSync('python3', ['-c', 'import numpy, scipy, noisereduce'], {stdio: 'pipe', timeout: 10000});
        const introCandidate = path.join(ASSETS_DIR, 'airplane-seats', 'Dec_29_at_14_22.m4a');
        const pyArgs = [
          enhancerScript,
          '--main',
          inputPath,
          '--out-wav',
          opts.outputAudio,
          '--out-16k',
          opts.output16k,
          '--ffmpeg',
          ffmpeg.path,
        ];
        if (!opts.input && fs.existsSync(introCandidate)) {
          pyArgs.push('--intro', introCandidate);
        }
        console.log('[prep-audio] Running studio Python voiceover enhancer (enhance-voiceover.py)...');
        execFileSync('python3', pyArgs, {stdio: 'inherit', timeout: 600000});
        usedPythonEnhancer = true;
      } catch (pyErr) {
        console.warn(
          `[prep-audio] Python enhancer unavailable (${pyErr instanceof Error ? pyErr.message : String(pyErr)}); falling back to Node PCM pipeline.`
        );
      }
    }

    let trimmedDurationSec = 0;
    if (usedPythonEnhancer) {
      const pcmOut = readWavPcm16(opts.output16k);
      trimmedDurationSec = pcmOut.left.length / pcmOut.sampleRate;
    } else {
      // Fallback pure-Node pipeline (decode -> regime leveling -> silence trim -> 16k WAV)
      execFileSync(
        ffmpeg.path,
        ['-y', '-hide_banner', '-loglevel', 'error', '-i', inputPath, '-vn', '-c:a', 'pcm_s16le', '-ar', String(TARGET_SR), '-ac', String(TARGET_CH), decodedWav],
        {stdio: 'inherit', windowsHide: true, timeout: 120000}
      );
      const pcm = readWavPcm16(decodedWav);
      const cleaned = trimSilenceAndNormalize(pcm);
      writeWavPcm16(opts.outputAudio, cleaned.left, cleaned.right, TARGET_SR);
      trimmedDurationSec = cleaned.trimmedDurationSec;
      console.log(
        `[prep-audio] Cleaned 48kHz audio -> ${opts.outputAudio} (${cleaned.origDurationSec.toFixed(2)}s -> ${cleaned.trimmedDurationSec.toFixed(2)}s, removed ${cleaned.removedSec.toFixed(2)}s across ${cleaned.cutCount} pause trims, gain ${cleaned.gainDb >= 0 ? '+' : ''}${cleaned.gainDb.toFixed(1)} dB)`
      );
      execFileSync(
        ffmpeg.path,
        ['-y', '-hide_banner', '-loglevel', 'error', '-i', opts.outputAudio, '-c:a', 'pcm_s16le', '-ar', '16000', '-ac', '1', opts.output16k],
        {stdio: 'inherit', windowsHide: true, timeout: 120000}
      );
      console.log(`[prep-audio] Wrote 16kHz mono Whisper copy -> ${opts.output16k}`);
    }

    // 4. Transcribe with local whisper.cpp (tiny.en or base.en ONLY)
    const activeModel = await ensureWhisperAndModel(opts.model);
    console.log(`[prep-audio] Transcribing with whisper.cpp (${activeModel})...`);
    const whisperOutput = await transcribe({
      inputPath: opts.output16k,
      whisperPath: WHISPER_DIR,
      whisperCppVersion: WHISPER_VERSION,
      model: activeModel,
      tokenLevelTimestamps: true,
      splitOnWord: true,
      language: 'en',
      printOutput: false,
    });

    const audioFileName = path.relative(path.join(ROOT_DIR, 'public'), opts.outputAudio).replace(/\\/g, '/');
    const transcript = normalizeWhisperOutput(whisperOutput, {
      title: opts.title,
      audioFile: audioFileName,
      durationSec: trimmedDurationSec,
      model: activeModel,
    });

    fs.mkdirSync(path.dirname(opts.outputTranscript), {recursive: true});
    fs.writeFileSync(opts.outputTranscript, `${JSON.stringify(transcript, null, 2)}\n`, 'utf8');
    const cueCount = writeSrtFromWords(transcript.words, opts.outputSrt);

    console.log(
      `[prep-audio] PASS: model=${activeModel}, duration=${transcript.durationSec}s (${transcript.durationInFrames} frames), segments=${transcript.segments.length}, words=${transcript.words.length}, srtCues=${cueCount}`
    );
    console.log(`[prep-audio] Transcript -> ${opts.outputTranscript}`);
    console.log(`[prep-audio] Captions   -> ${opts.outputSrt}`);
  } finally {
    if (fs.existsSync(decodedWav)) {
      fs.rmSync(decodedWav, {force: true});
    }
  }
}

main().catch((err) => {
  console.error('[prep-audio] FAIL:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
