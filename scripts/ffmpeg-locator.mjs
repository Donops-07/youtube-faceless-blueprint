import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);

function canRunBinary(binPath, args = ['-version']) {
  try {
    execFileSync(binPath, args, {stdio: 'pipe', windowsHide: true, timeout: 10000});
    return true;
  } catch {
    return false;
  }
}

function readWindowsRegistryPath() {
  if (process.platform !== 'win32') {
    return '';
  }
  try {
    const script = [
      "[Environment]::GetEnvironmentVariable('Path','Machine')",
      "[Environment]::GetEnvironmentVariable('Path','User')",
    ].join(';');
    const out = execFileSync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', script],
      {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 10000}
    );
    return out
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .join(path.delimiter);
  } catch {
    return '';
  }
}

function findInPathString(binaryName, pathString) {
  const dirs = pathString.split(path.delimiter).filter(Boolean);
  const exts = process.platform === 'win32' ? ['.exe', ''] : [''];
  for (const dir of dirs) {
    for (const ext of exts) {
      const candidate = path.join(dir, `${binaryName}${ext}`);
      if (fs.existsSync(candidate) && canRunBinary(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

function findWinGetPackageBinary(binaryName) {
  if (process.platform !== 'win32') {
    return null;
  }
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) {
    return null;
  }
  const linksCandidate = path.join(localAppData, 'Microsoft', 'WinGet', 'Links', `${binaryName}.exe`);
  if (fs.existsSync(linksCandidate) && canRunBinary(linksCandidate)) {
    return linksCandidate;
  }
  const packagesDir = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
  if (!fs.existsSync(packagesDir)) {
    return null;
  }
  for (const entry of fs.readdirSync(packagesDir, {withFileTypes: true})) {
    if (!entry.isDirectory() || !entry.name.toLowerCase().includes('ffmpeg')) {
      continue;
    }
    const root = path.join(packagesDir, entry.name);
    for (const sub of fs.readdirSync(root, {withFileTypes: true})) {
      if (!sub.isDirectory()) {
        continue;
      }
      const candidate = path.join(root, sub.name, 'bin', `${binaryName}.exe`);
      if (fs.existsSync(candidate) && canRunBinary(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

function findRemotionBundledBinary(binaryName) {
  const exe = process.platform === 'win32' ? `${binaryName}.exe` : binaryName;
  const remotionDir = path.join(process.cwd(), 'node_modules', '@remotion');
  if (!fs.existsSync(remotionDir)) {
    return null;
  }
  for (const entry of fs.readdirSync(remotionDir, {withFileTypes: true})) {
    if (!entry.isDirectory() || !entry.name.startsWith('compositor-')) {
      continue;
    }
    const candidate = path.join(remotionDir, entry.name, exe);
    if (fs.existsSync(candidate) && canRunBinary(candidate)) {
      return {path: candidate, source: `@remotion/${entry.name}`};
    }
  }
  return null;
}

function resolveBinary(binaryName, fallbackPackage) {
  const currentPath = process.env.PATH ?? '';
  const fromCurrentPath = findInPathString(binaryName, currentPath);
  if (fromCurrentPath) {
    return {path: fromCurrentPath, source: 'PATH'};
  }

  const registryPath = readWindowsRegistryPath();
  if (registryPath) {
    const fromRegistry = findInPathString(binaryName, registryPath);
    if (fromRegistry) {
      return {path: fromRegistry, source: 'Windows registry PATH'};
    }
  }

  const fromWinGet = findWinGetPackageBinary(binaryName);
  if (fromWinGet) {
    return {path: fromWinGet, source: 'WinGet package dir'};
  }

  const fromRemotion = findRemotionBundledBinary(binaryName);
  if (fromRemotion) {
    return fromRemotion;
  }

  if (fallbackPackage) {
    try {
      const mod = require(fallbackPackage);
      if (mod && typeof mod.path === 'string' && fs.existsSync(mod.path) && canRunBinary(mod.path)) {
        return {path: mod.path, source: fallbackPackage};
      }
    } catch {
      // Fallback package is optional.
    }
  }

  return null;
}

export function locateFfmpeg() {
  const ffmpeg = resolveBinary('ffmpeg', '@ffmpeg-installer/ffmpeg');
  if (!ffmpeg) {
    throw new Error(
      'FFmpeg binary not found on PATH, Windows registry PATH, WinGet Links, @remotion/compositor-*, or @ffmpeg-installer/ffmpeg.'
    );
  }
  const ffprobe = resolveBinary('ffprobe', '@ffprobe-installer/ffprobe');
  return {ffmpeg, ffprobe};
}
