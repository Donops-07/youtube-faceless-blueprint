import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {locateFfmpeg} from './ffmpeg-locator.mjs';

const ROOT_DIR = process.cwd();
const ASSETS_DIR = path.join(ROOT_DIR, 'assets');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const TARGET_WAV = path.join(ASSETS_DIR, 'test_audio.wav');
const PUBLIC_WAV = path.join(PUBLIC_DIR, 'test_audio.wav');
const TEMP_WAV = path.join(ASSETS_DIR, `test_audio.tmp.${process.pid}.wav`);

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function main() {
  const {ffmpeg, ffprobe} = locateFfmpeg();
  console.log(`[audio] Using ffmpeg: ${ffmpeg.path} (${ffmpeg.source})`);

  fs.mkdirSync(ASSETS_DIR, {recursive: true});
  fs.mkdirSync(PUBLIC_DIR, {recursive: true});

  // Use frame-evaluated volume envelopes instead of afade so the graph runs cleanly
  // on both full FFmpeg builds and Remotion's slim bundled FFmpeg n7.1 build.
  const filterComplex = [
    "[1:a]aformat=channel_layouts=stereo,volume='0.14*if(lt(t,0.025),t/0.025,if(gt(t,0.09),max(0,1-(t-0.09)/0.19),1))':eval=frame,adelay=500|500[t1]",
    "[2:a]aformat=channel_layouts=stereo,volume='0.16*if(lt(t,0.025),t/0.025,if(gt(t,0.12),max(0,1-(t-0.12)/0.24),1))':eval=frame,adelay=8000|8000[t2]",
    '[0:a][t1][t2]amix=inputs=3:duration=first:normalize=0,atrim=0:10,asetpts=PTS-STARTPTS[out]',
  ].join(';');

  try {
    execFileSync(
      ffmpeg.path,
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-f',
        'lavfi',
        '-i',
        'anullsrc=r=48000:cl=stereo:d=10',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=523.25:sample_rate=48000:duration=0.28',
        '-f',
        'lavfi',
        '-i',
        'sine=frequency=659.25:sample_rate=48000:duration=0.36',
        '-filter_complex',
        filterComplex,
        '-map',
        '[out]',
        '-c:a',
        'pcm_s16le',
        '-ar',
        '48000',
        '-ac',
        '2',
        TEMP_WAV,
      ],
      {stdio: 'inherit', windowsHide: true, timeout: 60000}
    );

    if (!fs.existsSync(TEMP_WAV) || fs.statSync(TEMP_WAV).size < 100000) {
      throw new Error('Generated WAV file is missing or unexpectedly small.');
    }

    if (ffprobe) {
      const rawProbe = execFileSync(
        ffprobe.path,
        [
          '-v',
          'error',
          '-select_streams',
          'a:0',
          '-show_entries',
          'stream=codec_name,sample_rate,channels,duration',
          '-of',
          'json',
          TEMP_WAV,
        ],
        {encoding: 'utf8', windowsHide: true, timeout: 15000}
      );
      const parsed = JSON.parse(rawProbe);
      const stream = parsed.streams?.[0];
      if (!stream) {
        throw new Error('ffprobe found no audio stream in generated WAV.');
      }
      const durationSec = Number(stream.duration);
      if (!Number.isFinite(durationSec) || Math.abs(durationSec - 10) > 0.05) {
        throw new Error(`Expected ~10.0s WAV duration, got ${String(stream.duration)}s.`);
      }
      console.log(
        `[audio] Verified WAV: codec=${stream.codec_name}, sample_rate=${stream.sample_rate}, channels=${stream.channels}, duration=${durationSec.toFixed(3)}s`
      );
    }

    fs.renameSync(TEMP_WAV, TARGET_WAV);

    // Remotion staticFile() serves strictly from publicDir (./public).
    const needsSync = !fs.existsSync(PUBLIC_WAV) || sha256(TARGET_WAV) !== sha256(PUBLIC_WAV);
    if (needsSync) {
      const tempPublic = path.join(PUBLIC_DIR, `test_audio.tmp.${process.pid}.wav`);
      try {
        fs.copyFileSync(TARGET_WAV, tempPublic);
        fs.renameSync(tempPublic, PUBLIC_WAV);
      } finally {
        if (fs.existsSync(tempPublic)) {
          fs.rmSync(tempPublic, {force: true});
        }
      }
    }

    const bytes = fs.statSync(TARGET_WAV).size;
    console.log(`[audio] PASS: ${TARGET_WAV} (${bytes} bytes) synced to ${PUBLIC_WAV}`);
  } finally {
    if (fs.existsSync(TEMP_WAV)) {
      fs.rmSync(TEMP_WAV, {force: true});
    }
  }
}

try {
  main();
} catch (error) {
  console.error('[audio] FAIL:', error instanceof Error ? error.message : String(error));
  process.exit(1);
}
