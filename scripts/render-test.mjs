import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {locateFfmpeg} from './ffmpeg-locator.mjs';

const ROOT_DIR = process.cwd();
const OUT_DIR = path.join(ROOT_DIR, 'out');
const FINAL_MP4 = path.join(OUT_DIR, 'test_10s.mp4');
const TEMP_MP4 = path.join(OUT_DIR, `test_10s.tmp.${process.pid}.mp4`);
const AUDIO_PUBLIC = path.join(ROOT_DIR, 'public', 'test_audio.wav');
const COMPOSITION_ID = 'MoneyFlowTest';
const ENTRYPOINT = path.join(ROOT_DIR, 'src', 'index.ts');

function getRemotionCliPath() {
  const localBin = path.join(
    ROOT_DIR,
    'node_modules',
    '@remotion',
    'cli',
    'remotion-cli.js'
  );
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

function main() {
  if (!fs.existsSync(AUDIO_PUBLIC)) {
    throw new Error(
      `Missing ${AUDIO_PUBLIC}. Run "npm run audio:generate" before rendering.`
    );
  }

  const {ffprobe} = locateFfmpeg();
  const remotionCli = getRemotionCliPath();
  const localChrome = findLocalChrome();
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
    console.log(`[render] Using local Chrome executable: ${localChrome}`);
    args.push(`--browser-executable=${localChrome}`);
  }

  const startedAt = Date.now();
  try {
    console.log(`[render] Rendering ${COMPOSITION_ID} (concurrency=${concurrency}) -> ${FINAL_MP4}...`);
    execFileSync(process.execPath, args, {stdio: 'inherit', windowsHide: true, timeout: 900000});

    if (!fs.existsSync(TEMP_MP4) || fs.statSync(TEMP_MP4).size < 10_000) {
      throw new Error('Rendered MP4 is missing or unexpectedly small.');
    }

    if (ffprobe) {
      const raw = execFileSync(
        ffprobe.path,
        [
          '-v',
          'error',
          '-show_entries',
          'stream=codec_type,codec_name,pix_fmt,width,height,r_frame_rate,duration,sample_rate,channels',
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
        throw new Error(
          `Unexpected dimensions: ${String(video.width)}x${String(video.height)}`
        );
      }
      const durationSec = Number(probe.format?.duration);
      if (!Number.isFinite(durationSec) || Math.abs(durationSec - 10) > 0.25) {
        throw new Error(`Unexpected MP4 duration: ${String(probe.format?.duration)}s`);
      }

      console.log(
        `[render] Verified video: ${video.codec_name} ${video.pix_fmt} ${video.width}x${video.height} @ ${video.r_frame_rate}`
      );
      console.log(
        `[render] Verified audio: ${audio.codec_name} ${audio.sample_rate}Hz ch=${audio.channels}`
      );
      console.log(`[render] Verified duration: ${durationSec.toFixed(3)}s`);
    }

    fs.renameSync(TEMP_MP4, FINAL_MP4);
    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
    const sizeMb = (fs.statSync(FINAL_MP4).size / 1_048_576).toFixed(2);
    console.log(`[render] PASS: ${FINAL_MP4} (${sizeMb} MB) in ${elapsedSec}s`);
  } finally {
    if (fs.existsSync(TEMP_MP4)) {
      fs.rmSync(TEMP_MP4, {force: true});
    }
  }
}

try {
  main();
} catch (error) {
  console.error('[render] FAIL:', error instanceof Error ? error.message : String(error));
  process.exit(1);
}
