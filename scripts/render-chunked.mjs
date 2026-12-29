import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {locateFfmpeg} from './ffmpeg-locator.mjs';

const ROOT_DIR = process.cwd();
const DEFAULT_ENTRY = path.join('src', 'index.ts');
const DEFAULT_BUNDLE_DIR = path.join(ROOT_DIR, 'tmp', 'remotion-bundle');

function printHelp() {
  console.log(`
Generic resumable chunked Remotion renderer (laptop-safe & 10-min VM-safe).

Usage:
  node scripts/render-chunked.mjs [options]

Options:
  --comp <id>                  Composition ID (default: AirplaneSeatExplainer)
  --out <path>                 Output MP4 path (default: out/airplane-seat-explainer.mp4)
  --entry <path>               Entry file (default: src/index.ts)
  --chunk-size <N>             Frames per chunk (default: 500)
  --max-chunks <N>             Max pending chunks to render in this run (e.g. 1)
  --concurrency <N>            Remotion concurrency (default: 1 for 8 GB RAM safety)
  --browser-executable <path>  Optional Chromium/Chrome binary path
  --gl <renderer>              Optional OpenGL backend (e.g. swangle, angle)
  --chromium-flags <json>      Optional JSON object of Chrome flags
  --scale <float>              Render scale (default: 1)
  --x264-preset <preset>       x264 preset (default: medium)
  --timeout <ms>               Remotion delay/browser timeout ms (default: 90000)
  --work-dir <path>            Chunk cache dir (default: tmp/render-chunks/<comp>)
  --bundle-dir <path>          Shared bundle dir (default: tmp/remotion-bundle)
  --rebundle                   Force fresh webpack bundle
  --stitch-only                Skip rendering; concat + mux + verify existing chunks
  --clean                      Delete existing work-dir chunks before starting
  --help                       Show this help
`.trim());
}

function parseArgs(argv) {
  const opts = {
    comp: 'AirplaneSeatExplainer',
    out: path.join('out', 'airplane-seat-explainer.mp4'),
    entry: DEFAULT_ENTRY,
    chunkSize: 500,
    maxChunks: null,
    concurrency: 1,
    browserExecutable: null,
    gl: null,
    chromiumFlags: null,
    scale: 1,
    x264Preset: 'medium',
    timeout: 90000,
    workDir: null,
    bundleDir: DEFAULT_BUNDLE_DIR,
    rebundle: false,
    stitchOnly: false,
    clean: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const readVal = () => {
      const next = argv[i + 1];
      if (next === undefined) {
        throw new Error(`Missing value for flag ${arg}`);
      }
      i += 1;
      return next;
    };

    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--comp') opts.comp = readVal();
    else if (arg.startsWith('--comp=')) opts.comp = arg.slice('--comp='.length);
    else if (arg === '--out') opts.out = readVal();
    else if (arg.startsWith('--out=')) opts.out = arg.slice('--out='.length);
    else if (arg === '--entry') opts.entry = readVal();
    else if (arg.startsWith('--entry=')) opts.entry = arg.slice('--entry='.length);
    else if (arg === '--chunk-size') opts.chunkSize = Number(readVal());
    else if (arg.startsWith('--chunk-size=')) opts.chunkSize = Number(arg.slice('--chunk-size='.length));
    else if (arg === '--max-chunks') opts.maxChunks = Number(readVal());
    else if (arg.startsWith('--max-chunks=')) opts.maxChunks = Number(arg.slice('--max-chunks='.length));
    else if (arg === '--concurrency') opts.concurrency = Number(readVal());
    else if (arg.startsWith('--concurrency=')) opts.concurrency = Number(arg.slice('--concurrency='.length));
    else if (arg === '--browser-executable') opts.browserExecutable = readVal();
    else if (arg.startsWith('--browser-executable=')) opts.browserExecutable = arg.slice('--browser-executable='.length);
    else if (arg === '--gl') opts.gl = readVal();
    else if (arg.startsWith('--gl=')) opts.gl = arg.slice('--gl='.length);
    else if (arg === '--chromium-flags') opts.chromiumFlags = JSON.parse(readVal());
    else if (arg.startsWith('--chromium-flags=')) opts.chromiumFlags = JSON.parse(arg.slice('--chromium-flags='.length));
    else if (arg === '--scale') opts.scale = Number(readVal());
    else if (arg.startsWith('--scale=')) opts.scale = Number(arg.slice('--scale='.length));
    else if (arg === '--x264-preset') opts.x264Preset = readVal();
    else if (arg.startsWith('--x264-preset=')) opts.x264Preset = arg.slice('--x264-preset='.length);
    else if (arg === '--timeout') opts.timeout = Number(readVal());
    else if (arg.startsWith('--timeout=')) opts.timeout = Number(arg.slice('--timeout='.length));
    else if (arg === '--work-dir') opts.workDir = readVal();
    else if (arg.startsWith('--work-dir=')) opts.workDir = arg.slice('--work-dir='.length);
    else if (arg === '--bundle-dir') opts.bundleDir = path.resolve(ROOT_DIR, readVal());
    else if (arg.startsWith('--bundle-dir=')) opts.bundleDir = path.resolve(ROOT_DIR, arg.slice('--bundle-dir='.length));
    else if (arg === '--rebundle') opts.rebundle = true;
    else if (arg === '--stitch-only') opts.stitchOnly = true;
    else if (arg === '--clean') opts.clean = true;
    else throw new Error(`Unknown flag: ${arg}`);
  }

  if (
    opts.chromiumFlags !== null &&
    (typeof opts.chromiumFlags !== 'object' || Array.isArray(opts.chromiumFlags))
  ) {
    throw new Error('--chromium-flags must be a JSON object.');
  }
  if (!Number.isInteger(opts.chunkSize) || opts.chunkSize < 1) {
    throw new Error(`--chunk-size must be a positive integer, got ${opts.chunkSize}`);
  }
  if (opts.maxChunks !== null && (!Number.isInteger(opts.maxChunks) || opts.maxChunks < 1)) {
    throw new Error(`--max-chunks must be a positive integer, got ${opts.maxChunks}`);
  }
  if (!Number.isInteger(opts.concurrency) || opts.concurrency < 1) {
    throw new Error(`--concurrency must be a positive integer, got ${opts.concurrency}`);
  }
  if (!Number.isFinite(opts.scale) || opts.scale <= 0) {
    throw new Error(`--scale must be a positive number, got ${opts.scale}`);
  }

  opts.out = path.resolve(ROOT_DIR, opts.out);
  opts.workDir = path.resolve(ROOT_DIR, opts.workDir ?? path.join('tmp', 'render-chunks', opts.comp));
  return opts;
}

function getRemotionCliPath() {
  const localBin = path.join(ROOT_DIR, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
  if (!fs.existsSync(localBin)) {
    throw new Error(`Remotion CLI not found at ${localBin}. Run npm install first.`);
  }
  return localBin;
}

function locateFfprobe(ffmpegPath) {
  const sibling = path.join(path.dirname(ffmpegPath), process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe');
  if (fs.existsSync(sibling)) {
    return sibling;
  }
  const bundled = path.join(ROOT_DIR, 'node_modules', '@remotion', 'compositor-linux-x64-gnu', 'ffprobe');
  if (fs.existsSync(bundled)) {
    return bundled;
  }
  return 'ffprobe';
}

function stageDrawnLogicBrandAssets() {
  const srcDir = path.join(ROOT_DIR, 'assets', 'drawn-logic', 'brand');
  if (!fs.existsSync(srcDir)) {
    return;
  }
  const destDir = path.join(ROOT_DIR, 'public', 'drawn-logic', 'brand');
  fs.mkdirSync(destDir, {recursive: true});
  for (const name of ['logo.jpg', 'channel_subscribe.png', 'drawn-logic-logo.png']) {
    const src = path.join(srcDir, name);
    if (!fs.existsSync(src)) continue;
    const dest = path.join(destDir, name);
    if (
      !fs.existsSync(dest) ||
      fs.statSync(src).size !== fs.statSync(dest).size ||
      fs.statSync(src).mtimeMs > fs.statSync(dest).mtimeMs + 1000
    ) {
      fs.copyFileSync(src, dest);
    }
  }
}

function runNodeRemotion(cliPath, args, inherit = true) {
  const res = spawnSync(process.execPath, [cliPath, ...args], {
    cwd: ROOT_DIR,
    stdio: inherit ? 'inherit' : 'pipe',
    encoding: 'utf8',
  });
  if (res.status !== 0) {
    const tail = !inherit && res.stderr ? `\n${res.stderr.slice(-1200)}` : '';
    throw new Error(`remotion ${args[0]} failed (exit ${res.status})${tail}`);
  }
  return res.stdout ?? '';
}

function probeJson(ffprobe, filePath, countPackets = false) {
  const args = [
    '-v', 'error',
    ...(countPackets ? ['-count_packets'] : []),
    '-show_entries',
    'format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,pix_fmt,color_space,r_frame_rate,duration,nb_read_packets,sample_rate,channels',
    '-of', 'json',
    filePath,
  ];
  const out = execFileSync(ffprobe, args, {encoding: 'utf8'});
  return JSON.parse(out);
}

function getChunkRanges(totalFrames, chunkSize) {
  const ranges = [];
  for (let start = 0, idx = 0; start < totalFrames; start += chunkSize, idx += 1) {
    const end = Math.min(totalFrames - 1, start + chunkSize - 1);
    ranges.push({
      index: idx,
      startFrame: start,
      endFrame: end,
      frameCount: end - start + 1,
      fileName: `chunk_${String(idx).padStart(3, '0')}_${start}-${end}.mp4`,
    });
  }
  return ranges;
}

function isChunkValid(ffprobe, filePath, expectedFrames) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).size < 1024) {
    return false;
  }
  try {
    const info = probeJson(ffprobe, filePath, true);
    const vStream = (info.streams ?? []).find((s) => s.codec_type === 'video');
    if (!vStream) return false;
    const packets = Number(vStream.nb_read_packets);
    return Number.isFinite(packets) && packets === expectedFrames;
  } catch {
    return false;
  }
}

function isMasterAudioValid(ffprobe, wavPath, expectedDurationSec) {
  if (!fs.existsSync(wavPath) || fs.statSync(wavPath).size < 1024) {
    return false;
  }
  try {
    const info = probeJson(ffprobe, wavPath, false);
    const aStream = (info.streams ?? []).find((s) => s.codec_type === 'audio');
    if (!aStream) return false;
    const dur = Number(aStream.duration ?? info.format?.duration ?? 0);
    return Math.abs(dur - expectedDurationSec) < 0.08;
  } catch {
    return false;
  }
}

function appendChromiumFlagsArg(args, opts) {
  const merged = {
    ...(opts.gl === 'swangle' ? {'disable-gpu-rasterization': true} : {}),
    ...(opts.chromiumFlags ?? {}),
  };
  if (Object.keys(merged).length > 0) {
    args.push(`--chromium-flags=${JSON.stringify(merged)}`);
  }
}

function parseCompositionSpec(cliPath, bundleDir, compId, opts) {
  const args = [
    'compositions',
    bundleDir,
    `--timeout=${opts.timeout}`,
  ];
  if (opts.browserExecutable) args.push(`--browser-executable=${opts.browserExecutable}`);
  if (opts.gl) args.push(`--gl=${opts.gl}`);
  appendChromiumFlagsArg(args, opts);

  const raw = runNodeRemotion(cliPath, args, false);
  const line = raw
    .split(/\r?\n/)
    .find((l) => l.trim().startsWith(`${compId} `) || l.trim() === compId);

  if (!line) {
    throw new Error(`Could not find composition "${compId}" in output:\n${raw}`);
  }
  const match = line.match(/(\d+)\s+(\d+)x(\d+)\s+(\d+)\s+\(/);
  if (!match) {
    throw new Error(`Could not parse fps/dimensions/frames for "${compId}" from line: ${line}`);
  }
  return {
    fps: Number(match[1]),
    width: Number(match[2]),
    height: Number(match[3]),
    durationInFrames: Number(match[4]),
  };
}

function appendBrowserFlags(args, opts) {
  args.push(`--concurrency=${opts.concurrency}`);
  args.push(`--timeout=${opts.timeout}`);
  if (opts.browserExecutable) args.push(`--browser-executable=${opts.browserExecutable}`);
  if (opts.gl) args.push(`--gl=${opts.gl}`);
  appendChromiumFlagsArg(args, opts);
}

function stitchAndVerify(ffmpeg, ffprobe, opts, ranges, masterAudioPath, spec) {
  fs.mkdirSync(path.dirname(opts.out), {recursive: true});
  const listPath = path.join(opts.workDir, 'chunks.txt');
  const lines = ranges.map((r) => {
    const abs = path.join(opts.workDir, r.fileName).replace(/\\/g, '/').replace(/'/g, "'\\''");
    return `file '${abs}'`;
  });
  fs.writeFileSync(listPath, `${lines.join('\n')}\n`, 'utf8');

  const tmpOut = `${opts.out}.tmp.${process.pid}.mp4`;
  if (fs.existsSync(tmpOut)) fs.rmSync(tmpOut, {force: true});

  console.log(`[render-chunked] Stitching ${ranges.length} chunks + master WAV -> ${opts.out}`);
  execFileSync(
    ffmpeg,
    [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-f', 'concat', '-safe', '0', '-i', listPath,
      '-i', masterAudioPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'copy',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
      '-shortest',
      '-movflags', '+faststart',
      tmpOut,
    ],
    {stdio: 'inherit'}
  );
  fs.renameSync(tmpOut, opts.out);

  console.log(`[render-chunked] Running strict post-stitch verification on ${opts.out}...`);
  const info = probeJson(ffprobe, opts.out, true);
  const vStream = (info.streams ?? []).find((s) => s.codec_type === 'video');
  const aStream = (info.streams ?? []).find((s) => s.codec_type === 'audio');
  if (!vStream || !aStream) {
    throw new Error('Stitched MP4 is missing video or audio stream.');
  }

  const packets = Number(vStream.nb_read_packets);
  const vDur = Number(vStream.duration ?? info.format?.duration ?? 0);
  const aDur = Number(aStream.duration ?? info.format?.duration ?? 0);
  const avDelta = Math.abs(vDur - aDur);
  const sizeMb = (Number(info.format?.size ?? 0) / (1024 * 1024)).toFixed(2);

  console.log(
    `[render-chunked] Video: ${vStream.codec_name} ${vStream.width}x${vStream.height} ${vStream.pix_fmt} ${vStream.color_space} ${vStream.r_frame_rate} | packets=${packets}/${spec.durationInFrames} | dur=${vDur.toFixed(4)}s`
  );
  console.log(
    `[render-chunked] Audio: ${aStream.codec_name} ${aStream.sample_rate}Hz ch=${aStream.channels} | dur=${aDur.toFixed(4)}s | |V-A|=${(avDelta * 1000).toFixed(1)}ms | size=${sizeMb} MB`
  );

  if (packets !== spec.durationInFrames) {
    throw new Error(`Video packet count mismatch: expected ${spec.durationInFrames}, got ${packets}`);
  }
  if (vStream.pix_fmt !== 'yuv420p') {
    throw new Error(`Expected yuv420p pixel format, got ${vStream.pix_fmt}`);
  }
  if (vStream.color_space !== 'bt709') {
    throw new Error(`Expected bt709 color space, got ${vStream.color_space}`);
  }
  if (Number(aStream.sample_rate) !== 48000 || Number(aStream.channels) !== 2) {
    throw new Error(`Expected AAC 48000Hz stereo, got ${aStream.sample_rate}Hz ch=${aStream.channels}`);
  }
  if (avDelta >= 0.033) {
    throw new Error(`A/V duration delta ${(avDelta * 1000).toFixed(1)}ms exceeds 33ms threshold`);
  }

  // Full decode integrity check (explicit codecs since slim bundled FFmpeg omits wrapped_avframe)
  const decodeCheck = spawnSync(
    ffmpeg,
    ['-v', 'error', '-i', opts.out, '-c:v', 'rawvideo', '-c:a', 'pcm_s16le', '-f', 'null', '-'],
    {encoding: 'utf8'}
  );
  if (decodeCheck.status !== 0 || (decodeCheck.stderr ?? '').trim().length > 0) {
    throw new Error(`ffmpeg decode integrity check failed (exit ${decodeCheck.status}): ${decodeCheck.stderr}`);
  }

  console.log(`[render-chunked] PASS: ${opts.out} verified cleanly (exact packets, <33ms A/V delta, zero decode errors).`);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  const cliPath = getRemotionCliPath();
  const located = locateFfmpeg();
  const ffmpeg = typeof located === 'string' ? located : located.ffmpeg.path;
  const ffprobe =
    typeof located === 'object' && located.ffprobe?.path
      ? located.ffprobe.path
      : locateFfprobe(ffmpeg);

  stageDrawnLogicBrandAssets();

  if (opts.clean && fs.existsSync(opts.workDir)) {
    fs.rmSync(opts.workDir, {recursive: true, force: true});
  }
  fs.mkdirSync(opts.workDir, {recursive: true});

  if (opts.rebundle || !fs.existsSync(path.join(opts.bundleDir, 'index.html'))) {
    console.log(`[render-chunked] Bundling ${opts.entry} -> ${opts.bundleDir}`);
    runNodeRemotion(cliPath, ['bundle', opts.entry, '--out-dir', opts.bundleDir]);
  }

  const spec = parseCompositionSpec(cliPath, opts.bundleDir, opts.comp, opts);
  const expectedDurationSec = spec.durationInFrames / spec.fps;
  const ranges = getChunkRanges(spec.durationInFrames, opts.chunkSize);
  const masterAudioPath = path.join(opts.workDir, 'master_audio.wav');

  console.log(
    `[render-chunked] ${opts.comp}: ${spec.width}x${spec.height} @ ${spec.fps}fps | ${spec.durationInFrames} frames (${expectedDurationSec.toFixed(2)}s) | ${ranges.length} chunks × ${opts.chunkSize}`
  );

  if (!opts.stitchOnly) {
    if (!isMasterAudioValid(ffprobe, masterAudioPath, expectedDurationSec)) {
      console.log(`[render-chunked] Exporting single-pass master WAV -> ${masterAudioPath}`);
      const tmpWav = `${masterAudioPath}.tmp.${process.pid}.wav`;
      const wavArgs = ['render', opts.bundleDir, opts.comp, tmpWav, '--codec=wav'];
      appendBrowserFlags(wavArgs, opts);
      runNodeRemotion(cliPath, wavArgs, true);
      fs.renameSync(tmpWav, masterAudioPath);
    } else {
      console.log(`[render-chunked] Master WAV already valid: ${masterAudioPath}`);
    }

    const pending = ranges.filter((r) => !isChunkValid(ffprobe, path.join(opts.workDir, r.fileName), r.frameCount));
    const completedBefore = ranges.length - pending.length;
    console.log(`[render-chunked] Progress: ${completedBefore}/${ranges.length} chunks valid, ${pending.length} pending.`);

    const toRender = opts.maxChunks !== null ? pending.slice(0, opts.maxChunks) : pending;
    for (const r of toRender) {
      const dest = path.join(opts.workDir, r.fileName);
      const tmpDest = `${dest}.tmp.${process.pid}.mp4`;
      if (fs.existsSync(tmpDest)) fs.rmSync(tmpDest, {force: true});
      const t0 = Date.now();
      console.log(`[render-chunked] Rendering chunk ${r.index + 1}/${ranges.length}: frames ${r.startFrame}-${r.endFrame} (${r.frameCount}f)`);

      const renderArgs = [
        'render',
        opts.bundleDir,
        opts.comp,
        tmpDest,
        `--frames=${r.startFrame}-${r.endFrame}`,
        `--scale=${opts.scale}`,
        '--codec=h264',
        '--muted',
        '--image-format=png',
        '--color-space=bt709',
        '--pixel-format=yuv420p',
        `--x264-preset=${opts.x264Preset}`,
      ];
      appendBrowserFlags(renderArgs, opts);
      runNodeRemotion(cliPath, renderArgs, true);

      if (!isChunkValid(ffprobe, tmpDest, r.frameCount)) {
        throw new Error(`Rendered chunk ${r.fileName} failed packet count verification (expected ${r.frameCount}).`);
      }
      fs.renameSync(tmpDest, dest);
      const elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`[render-chunked] Chunk ${r.index + 1}/${ranges.length} complete in ${elapsedSec}s.`);
    }
  }

  const remaining = ranges.filter((r) => !isChunkValid(ffprobe, path.join(opts.workDir, r.fileName), r.frameCount));
  if (remaining.length > 0) {
    console.log(
      `[render-chunked] PAUSED: ${ranges.length - remaining.length}/${ranges.length} chunks ready (${remaining.length} remaining). Run again to resume.`
    );
    return;
  }

  stitchAndVerify(ffmpeg, ffprobe, opts, ranges, masterAudioPath, spec);
}

main();
