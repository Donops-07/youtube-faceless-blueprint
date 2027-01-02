import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {locateFfmpeg} from './ffmpeg-locator.mjs';

const ROOT_DIR = process.cwd();
const ASSETS_DIR = path.join(ROOT_DIR, 'assets', 'opsskill-ai', 'ep01');
const BRAND_ASSETS_DIR = path.join(ROOT_DIR, 'assets', 'opsskill-ai', 'brand');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'opsskill-ai', 'ep01');
const BRAND_PUBLIC_DIR = path.join(ROOT_DIR, 'public', 'opsskill-ai', 'brand');
const OUT_DIR = path.join(ROOT_DIR, 'out', 'opsskill-ai', 'ep01', 'shorts');
const ENTRYPOINT = path.join(ROOT_DIR, 'src', 'index.ts');

const VOICEOVER_MILES_PUB = path.join(PUBLIC_DIR, 'voiceover_shorts_miles.wav');
const VOICEOVER_SRC = path.join(ASSETS_DIR, 'voiceover_clean.wav');
const VOICEOVER_PUB = path.join(PUBLIC_DIR, 'voiceover_clean.wav');
const MUSIC_SRC = path.join(ASSETS_DIR, 'music.mp3');
const MUSIC_PUB = path.join(PUBLIC_DIR, 'music.mp3');

const SHORTS = {
  short1: {
    id: 'OpsSkill-EP01-Short01-RhythmGraph',
    previewMp4: path.join(OUT_DIR, 'short01_preview_5s.mp4'),
    midPng: path.join(OUT_DIR, 'short01_mid.png'),
    midFrame: 690,
    fullMp4: path.join(OUT_DIR, 'short01_rhythm_graph.mp4'),
  },
  short2: {
    id: 'OpsSkill-EP01-Short02-30sFix',
    previewMp4: path.join(OUT_DIR, 'short02_preview_5s.mp4'),
    midPng: path.join(OUT_DIR, 'short02_mid.png'),
    midFrame: 1050,
    fullMp4: path.join(OUT_DIR, 'short02_30s_fix.mp4'),
  },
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

function copyIfMissingOrChanged(src, dest) {
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required source asset: ${src}`);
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
    if (fs.existsSync(tmp)) {
      fs.rmSync(tmp, {force: true});
    }
  }
}

function ensureAssets() {
  if (!fs.existsSync(VOICEOVER_MILES_PUB)) {
    throw new Error(`Missing required Miles voiceover: ${VOICEOVER_MILES_PUB}`);
  }
  if (!fs.existsSync(VOICEOVER_PUB) && fs.existsSync(VOICEOVER_SRC)) {
    copyIfMissingOrChanged(VOICEOVER_SRC, VOICEOVER_PUB);
    console.log(`[ep01-shorts] Mirrored voiceover_clean.wav -> ${VOICEOVER_PUB}`);
  }
  const logoSrc = path.join(BRAND_ASSETS_DIR, 'logo.png');
  const logoPub = path.join(BRAND_PUBLIC_DIR, 'logo.png');
  if (!fs.existsSync(logoPub)) {
    copyIfMissingOrChanged(logoSrc, logoPub);
    console.log(`[ep01-shorts] Mirrored logo.png -> ${logoPub}`);
  }

  let hasMusic = false;
  if (fs.existsSync(MUSIC_SRC)) {
    copyIfMissingOrChanged(MUSIC_SRC, MUSIC_PUB);
    hasMusic = true;
    console.log('[ep01-shorts] Optional music.mp3 detected and synced.');
  } else if (fs.existsSync(MUSIC_PUB)) {
    hasMusic = true;
    console.log('[ep01-shorts] Using existing public/opsskill-ai/ep01/music.mp3.');
  } else {
    console.log('[ep01-shorts] No music.mp3 found — rendering voiceover only.');
  }
  return hasMusic;
}

function probeVideo(ffprobe, mp4Path) {
  if (!ffprobe) {
    return;
  }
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
      mp4Path,
    ],
    {encoding: 'utf8', windowsHide: true, timeout: 15000}
  );
  const probe = JSON.parse(raw);
  const video = probe.streams?.find((s) => s.codec_type === 'video');
  const audio = probe.streams?.find((s) => s.codec_type === 'audio');
  if (!video || !audio) {
    throw new Error(`ffprobe check failed for ${mp4Path}: missing video or audio stream.`);
  }
  const durationSec = Number(probe.format?.duration);
  console.log(
    `[ep01-shorts] Verified ${path.basename(mp4Path)}: ${video.codec_name} ${video.pix_fmt} ${video.width}x${video.height} @ ${video.r_frame_rate}, ${audio.codec_name} ${audio.sample_rate}Hz ch=${audio.channels}, duration=${durationSec.toFixed(2)}s`
  );
}

function renderVideo({remotionCli, localChrome, ffprobe, compositionId, outputPath, propsJson, frameRange}) {
  fs.mkdirSync(OUT_DIR, {recursive: true});
  const tmpMp4 = `${outputPath}.tmp.${process.pid}.mp4`;
  const args = [
    remotionCli,
    'render',
    ENTRYPOINT,
    compositionId,
    tmpMp4,
    '--codec=h264',
    '--image-format=png',
    '--color-space=bt709',
    '--pixel-format=yuv420p',
    '--crf=20',
    '--audio-bitrate=192k',
    '--concurrency=1',
    `--props=${propsJson}`,
    '--overwrite',
  ];
  if (frameRange) {
    args.push(`--frames=${frameRange}`);
  }
  if (localChrome) {
    args.push(`--browser-executable=${localChrome}`);
  }

  const startedAt = Date.now();
  try {
    console.log(
      `[ep01-shorts] Rendering ${compositionId}${frameRange ? ` (frames ${frameRange})` : ''} -> ${outputPath}...`
    );
    execFileSync(process.execPath, args, {
      stdio: 'inherit',
      windowsHide: true,
      timeout: 1800000,
    });
    if (!fs.existsSync(tmpMp4) || fs.statSync(tmpMp4).size < 10_000) {
      throw new Error(`Output missing or unexpectedly small: ${tmpMp4}`);
    }
    probeVideo(ffprobe, tmpMp4);
    fs.renameSync(tmpMp4, outputPath);
    const sizeMb = (fs.statSync(outputPath).size / 1_048_576).toFixed(2);
    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.log(`[ep01-shorts] PASS: ${outputPath} (${sizeMb} MB) in ${elapsedSec}s`);
  } finally {
    if (fs.existsSync(tmpMp4)) {
      fs.rmSync(tmpMp4, {force: true});
    }
  }
}

function renderStill({remotionCli, localChrome, compositionId, outputPath, frame, propsJson}) {
  fs.mkdirSync(OUT_DIR, {recursive: true});
  const args = [
    remotionCli,
    'still',
    ENTRYPOINT,
    compositionId,
    outputPath,
    `--frame=${frame}`,
    '--image-format=png',
    `--props=${propsJson}`,
    '--overwrite',
  ];
  if (localChrome) {
    args.push(`--browser-executable=${localChrome}`);
  }
  console.log(`[ep01-shorts] Rendering still ${compositionId} frame ${frame} -> ${outputPath}...`);
  execFileSync(process.execPath, args, {
    stdio: 'inherit',
    windowsHide: true,
    timeout: 180000,
  });
  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size < 10_000) {
    throw new Error(`Still output missing or unexpectedly small: ${outputPath}`);
  }
  const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(1);
  console.log(`[ep01-shorts] PASS: ${outputPath} (${sizeKb} KB)`);
}

function main() {
  const flags = new Set(process.argv.slice(2));
  const isPreview = flags.has('--preview');
  const isShort1 = flags.has('--short1');
  const isShort2 = flags.has('--short2');

  const hasMusic = ensureAssets();
  const propsJson = JSON.stringify({hasMusic});
  const remotionCli = getRemotionCliPath();
  const localChrome = findLocalChrome();
  const {ffprobe} = locateFfmpeg();

  if (isPreview) {
    renderVideo({
      remotionCli,
      localChrome,
      ffprobe,
      compositionId: SHORTS.short1.id,
      outputPath: SHORTS.short1.previewMp4,
      propsJson,
      frameRange: '0-150',
    });
    renderStill({
      remotionCli,
      localChrome,
      compositionId: SHORTS.short1.id,
      outputPath: SHORTS.short1.midPng,
      frame: SHORTS.short1.midFrame,
      propsJson,
    });
    renderVideo({
      remotionCli,
      localChrome,
      ffprobe,
      compositionId: SHORTS.short2.id,
      outputPath: SHORTS.short2.previewMp4,
      propsJson,
      frameRange: '0-150',
    });
    renderStill({
      remotionCli,
      localChrome,
      compositionId: SHORTS.short2.id,
      outputPath: SHORTS.short2.midPng,
      frame: SHORTS.short2.midFrame,
      propsJson,
    });
    return;
  }

  if (isShort1) {
    renderVideo({
      remotionCli,
      localChrome,
      ffprobe,
      compositionId: SHORTS.short1.id,
      outputPath: SHORTS.short1.fullMp4,
      propsJson,
    });
    return;
  }

  if (isShort2) {
    renderVideo({
      remotionCli,
      localChrome,
      ffprobe,
      compositionId: SHORTS.short2.id,
      outputPath: SHORTS.short2.fullMp4,
      propsJson,
    });
    return;
  }

  throw new Error('Specify --preview, --short1, or --short2.');
}

try {
  main();
} catch (error) {
  console.error('[ep01-shorts] FAIL:', error instanceof Error ? error.message : String(error));
  process.exit(1);
}
