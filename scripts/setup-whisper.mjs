import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {downloadWhisperModel, installWhisperCpp} from '@remotion/install-whisper-cpp';

const WHISPER_DIR = path.join(process.cwd(), 'whisper.cpp');
const WHISPER_VERSION = '1.5.5';
const MODEL_NAME = 'tiny.en';
const EXPECTED_TINY_EN_BYTES = 77_704_715;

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
        ];

  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

async function main() {
  console.log(`[whisper] Setting up whisper.cpp v${WHISPER_VERSION} in ${WHISPER_DIR}...`);
  const installResult = await installWhisperCpp({
    to: WHISPER_DIR,
    version: WHISPER_VERSION,
  });
  console.log(`[whisper] Binary install complete (alreadyExisted=${String(installResult.alreadyExisted)})`);

  console.log(`[whisper] Ensuring lightweight model "${MODEL_NAME}" is downloaded...`);
  let modelResult = null;
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      modelResult = await downloadWhisperModel({
        model: MODEL_NAME,
        folder: WHISPER_DIR,
        printOutput: true,
      });
      break;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(`[whisper] Model download attempt ${attempt}/${maxAttempts} failed: ${msg}`);
      if (attempt === maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
  if (!modelResult) {
    throw new Error('Model download returned empty result.');
  }
  const modelPath = path.join(WHISPER_DIR, `ggml-${MODEL_NAME}.bin`);
  console.log(
    `[whisper] Model ready (alreadyExisted=${String(modelResult.alreadyExisted)}, path=${modelPath})`
  );

  if (!fs.existsSync(modelPath)) {
    throw new Error(`Expected Whisper model file missing at ${modelPath}`);
  }
  const modelBytes = fs.statSync(modelPath).size;
  if (modelBytes !== EXPECTED_TINY_EN_BYTES) {
    throw new Error(
      `Whisper model size mismatch at ${modelPath}: got ${modelBytes} bytes, expected ${EXPECTED_TINY_EN_BYTES}`
    );
  }

  const exePath = findWhisperExecutable(WHISPER_DIR);
  if (!exePath) {
    throw new Error(`Could not locate whisper.cpp executable inside ${WHISPER_DIR}`);
  }

  execFileSync(exePath, ['--help'], {stdio: 'pipe', windowsHide: true, timeout: 15000});
  console.log(
    `[whisper] PASS: executable=${exePath}, model=${MODEL_NAME} (${(modelBytes / 1_048_576).toFixed(1)} MB)`
  );
}

main().catch((error) => {
  console.error('[whisper] FAIL:', error instanceof Error ? error.message : String(error));
  process.exit(1);
});
