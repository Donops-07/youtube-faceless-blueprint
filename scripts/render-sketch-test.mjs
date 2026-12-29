import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {locateFfmpeg} from './ffmpeg-locator.mjs';

const ROOT_DIR = process.cwd();
const OUT_DIR = path.join(ROOT_DIR, 'out');
const FRAMES_DIR = path.join(OUT_DIR, 'frames');
const FINAL_MP4 = path.join(OUT_DIR, 'drawn_logic_test_10s.mp4');
const TEMP_MP4 = path.join(OUT_DIR, `drawn_logic_test_10s.tmp.${process.pid}.mp4`);
const AUDIO_PUBLIC = path.join(ROOT_DIR, 'public', 'test_audio.wav');
const COMPOSITION_ID = 'DrawnLogicSketchTest';
const ENTRYPOINT = path.join(ROOT_DIR, 'src', 'index.ts');
const STILL_FRAMES = [45, 115, 165, 220];
const PREVIOUS_BENCHMARK_SEC = 316.26;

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

function renderStills(remotionCli, localChrome) {
  fs.mkdirSync(FRAMES_DIR, {recursive: true});
  const startedAt = Date.now();

  for (const frame of STILL_FRAMES) {
    const outPng = path.join(FRAMES_DIR, `frame_${frame}.png`);
    const args = [
      remotionCli,
      'still',
      ENTRYPOINT,
      COMPOSITION_ID,
      outPng,
      `--frame=${frame}`,
      '--image-format=png',
      '--overwrite',
    ];
    if (localChrome) {
      args.push(`--browser-executable=${localChrome}`);
    }
    console.log(`[sketch-stills] Rendering frame ${frame} -> ${outPng}...`);
    execFileSync(process.execPath, args, {stdio: 'inherit', windowsHide: true, timeout: 180000});

    if (!fs.existsSync(outPng)) {
      throw new Error(`Missing rendered still: ${outPng}`);
    }
    const bytes = fs.statSync(outPng).size;
    if (bytes < 20_000) {
      throw new Error(`Rendered still ${outPng} is unexpectedly small (${bytes} bytes).`);
    }
    console.log(`[sketch-stills] Verified frame ${frame}: ${(bytes / 1024).toFixed(1)} KB`);
  }

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
  console.log(`[sketch-stills] PASS: ${STILL_FRAMES.length} stills rendered in ${elapsedSec}s`);
}

function renderVideo(remotionCli, localChrome) {
  const {ffprobe} = locateFfmpeg();
  fs.mkdirSync(OUT_DIR, {recursive: true});

  const concurrencyRaw = process.env.REMOTION_CONCURRENCY ?? '1';
  const concurrency = Number(concurrencyRaw);
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 8) {
    throw new Error(`Invalid REMOTION_CONCURRENCY value: ${concurrencyRaw} (expected integer 1..8).`);
  }

  const args = [
    remotionCli,
    'render',
    ENTRYPOINT,
    COMPOSITION_ID,
    TEMP_MP4,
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
    console.log(`[sketch-render] Using local Chrome executable: ${localChrome}`);
    args.push(`--browser-executable=${localChrome}`);
  }

  const startedAt = Date.now();
  try {
    console.log(`[sketch-render] Rendering ${COMPOSITION_ID} (concurrency=${concurrency}) -> ${FINAL_MP4}...`);
    execFileSync(process.execPath, args, {stdio: 'inherit', windowsHide: true, timeout: 900000});

    if (!fs.existsSync(TEMP_MP4) || fs.statSync(TEMP_MP4).size < 10_000) {
      throw new Error('Rendered MP4 is missing or unexpectedly small.');
    }

    if (!ffprobe) {
      throw new Error('ffprobe is required to verify output streams but was not found.');
    }

    const raw = execFileSync(
      ffprobe.path,
      [
        '-v',
        'error',
        '-show_entries',
        'stream=codec_type,codec_name,pix_fmt,color_space,color_range,width,height,r_frame_rate,nb_frames,duration,sample_rate,channels',
        '-show_entries',
        'format=duration,size',
        '-of',
        'json',
        TEMP_MP4,
      ],
      {encoding: 'utf8', windowsHide: true, timeout: 15000}
    );
    const probe = JSON.parse(raw);
    const video = probe.streams?.find((s) => s.codec_type === 'video');
    const audio = probe.streams?.find((s) => s.codec_type === 'audio');
    if (!video) {
      throw new Error('ffprobe verification failed: no video stream present.');
    }
    if (!audio) {
      throw new Error('ffprobe verification failed: no audio stream muxed.');
    }
    if (video.codec_name !== 'h264' || video.pix_fmt !== 'yuv420p') {
      throw new Error(
        `Unexpected video encoding: codec=${String(video.codec_name)}, pix_fmt=${String(video.pix_fmt)}`
      );
    }
    if (Number(video.width) !== 1920 || Number(video.height) !== 1080) {
      throw new Error(`Unexpected dimensions: ${String(video.width)}x${String(video.height)}`);
    }
    if (video.r_frame_rate !== '24/1') {
      throw new Error(`Unexpected frame rate: ${String(video.r_frame_rate)} (expected 24/1).`);
    }
    if (audio.codec_name !== 'aac' || Number(audio.sample_rate) !== 48000) {
      throw new Error(
        `Unexpected audio stream: codec=${String(audio.codec_name)}, sample_rate=${String(audio.sample_rate)}`
      );
    }
    const durationSec = Number(probe.format?.duration);
    if (!Number.isFinite(durationSec) || Math.abs(durationSec - 10) > 0.25) {
      throw new Error(`Unexpected MP4 duration: ${String(probe.format?.duration)}s`);
    }

    fs.renameSync(TEMP_MP4, FINAL_MP4);
    const elapsedSec = (Date.now() - startedAt) / 1000;
    const sizeMb = (fs.statSync(FINAL_MP4).size / 1_048_576).toFixed(2);
    const deltaSec = PREVIOUS_BENCHMARK_SEC - elapsedSec;
    const pctFaster = ((deltaSec / PREVIOUS_BENCHMARK_SEC) * 100).toFixed(1);

    console.log(
      `[sketch-render] Verified video: ${video.codec_name} ${video.pix_fmt} color_space=${String(video.color_space)} color_range=${String(video.color_range)} ${video.width}x${video.height} @ ${video.r_frame_rate} nb_frames=${String(video.nb_frames)}`
    );
    console.log(
      `[sketch-render] Verified audio: ${audio.codec_name} ${audio.sample_rate}Hz ch=${audio.channels}`
    );
    console.log(`[sketch-render] Verified duration: ${durationSec.toFixed(3)}s`);
    console.log(
      `[sketch-render] Render time: ${elapsedSec.toFixed(2)}s vs ${PREVIOUS_BENCHMARK_SEC}s baseline (${deltaSec >= 0 ? `${deltaSec.toFixed(2)}s faster / -${pctFaster}%` : `${Math.abs(deltaSec).toFixed(2)}s slower`})`
    );
    console.log(`[sketch-render] PASS: ${FINAL_MP4} (${sizeMb} MB) in ${elapsedSec.toFixed(2)}s`);
  } finally {
    if (fs.existsSync(TEMP_MP4)) {
      fs.rmSync(TEMP_MP4, {force: true});
    }
  }
}

function main() {
  if (!fs.existsSync(AUDIO_PUBLIC)) {
    throw new Error(`Missing ${AUDIO_PUBLIC}. Run "npm run audio:generate" before rendering.`);
  }

  const remotionCli = getRemotionCliPath();
  const localChrome = findLocalChrome();
  const isStills = process.argv.includes('--stills');

  if (isStills) {
    renderStills(remotionCli, localChrome);
    return;
  }
  renderVideo(remotionCli, localChrome);
}

try {
  main();
} catch (error) {
  console.error('[sketch-render] FAIL:', error instanceof Error ? error.message : String(error));
  process.exit(1);
}
