import {getLength} from '@remotion/paths';
import {Easing} from 'remotion';

export interface EvolvedStroke {
  readonly visible: boolean;
  readonly strokeDasharray: string;
  readonly strokeDashoffset: number;
}

export interface EvolvedPrimitiveStroke {
  readonly visible: boolean;
  readonly pathLength: number;
  readonly strokeDasharray: string;
  readonly strokeDashoffset: number;
}

export interface SequentialStrokeItem<T extends {readonly d: string}> {
  readonly entry: T;
  readonly progress: number;
}

export type FillSweepDirection = 'ltr' | 'rtl' | 'btt' | 'ttb' | 'diag';

export const DRAW_EASING = {
  stroke: Easing.inOut(Easing.quad),
  fill: Easing.out(Easing.cubic),
  text: Easing.out(Easing.quad),
  fast: Easing.out(Easing.cubic),
} as const;

export const DRAW_DEFAULTS = {
  outlineEnd: 0.65,
  fillStart: 0.46,
  fillEnd: 0.9,
  textStart: 0.44,
  textEnd: 1.0,
  strokeOverlap: 0.14,
} as const;

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    throw new Error(`clamp01 received non-finite value: ${String(value)}`);
  }
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function drawProgress(
  frame: number,
  startFrame: number,
  durationFrames: number,
  easing: (t: number) => number = DRAW_EASING.stroke
): number {
  if (!Number.isFinite(frame) || !Number.isFinite(startFrame) || !Number.isFinite(durationFrames)) {
    throw new Error(
      `drawProgress received non-finite input: frame=${String(frame)}, start=${String(startFrame)}, duration=${String(durationFrames)}`
    );
  }
  if (durationFrames <= 0) {
    return frame >= startFrame ? 1 : 0;
  }
  const raw = (frame - startFrame) / durationFrames;
  if (raw <= 0) return 0;
  if (raw >= 1) return 1;
  return clamp01(easing(raw));
}

export function stageProgress(
  parentProgress: number,
  start: number,
  end: number,
  easing?: (t: number) => number
): number {
  const p = clamp01(parentProgress);
  if (end <= start) {
    return p >= end ? 1 : 0;
  }
  const raw = (p - start) / (end - start);
  if (raw <= 0) return 0;
  if (raw >= 1) return 1;
  return easing ? clamp01(easing(raw)) : raw;
}

export function staggerProgress(
  parentProgress: number,
  index: number,
  count: number,
  overlap = 0.35
): number {
  const p = clamp01(parentProgress);
  if (count <= 0) return 0;
  if (count === 1) return p;
  const safeOverlap = Math.max(0, Math.min(0.95, overlap));
  const span = 1 / (1 + (count - 1) * (1 - safeOverlap));
  const step = span * (1 - safeOverlap);
  const start = index * step;
  const end = start + span;
  return stageProgress(p, start, end);
}

export function computeOutlineFillPhases(
  progress: number,
  opts?: {
    readonly outlineEnd?: number | undefined;
    readonly fillStart?: number | undefined;
    readonly fillEnd?: number | undefined;
    readonly contentStart?: number | undefined;
    readonly contentEnd?: number | undefined;
  }
): {
  readonly outline: number;
  readonly fill: number;
  readonly content: number;
} {
  const p = clamp01(progress);
  const outlineEnd = opts?.outlineEnd ?? DRAW_DEFAULTS.outlineEnd;
  const fillStart = opts?.fillStart ?? DRAW_DEFAULTS.fillStart;
  const fillEnd = opts?.fillEnd ?? DRAW_DEFAULTS.fillEnd;
  const contentStart = opts?.contentStart ?? DRAW_DEFAULTS.textStart;
  const contentEnd = opts?.contentEnd ?? DRAW_DEFAULTS.textEnd;

  return {
    outline: stageProgress(p, 0, outlineEnd, DRAW_EASING.stroke),
    fill: stageProgress(p, fillStart, fillEnd, DRAW_EASING.fill),
    content: stageProgress(p, contentStart, contentEnd, DRAW_EASING.text),
  };
}

const MAX_CACHE_ENTRIES = 5000;
const PATH_LENGTH_CACHE = new Map<string, number>();

export function getCachedPathLength(d: string): number {
  const trimmed = d.trim();
  if (trimmed.length === 0) {
    return 0;
  }
  const existing = PATH_LENGTH_CACHE.get(trimmed);
  if (existing !== undefined) {
    return existing;
  }
  const computed = getLength(trimmed);
  const safeLen = Number.isFinite(computed) && computed > 0 ? computed : 0;
  if (PATH_LENGTH_CACHE.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = PATH_LENGTH_CACHE.keys().next().value;
    if (oldestKey !== undefined) {
      PATH_LENGTH_CACHE.delete(oldestKey);
    }
  }
  PATH_LENGTH_CACHE.set(trimmed, safeLen);
  return safeLen;
}

export function evolvePathFast(d: string, progress: number): EvolvedStroke {
  if (!Number.isFinite(progress)) {
    throw new Error(`evolvePathFast received non-finite progress: ${String(progress)}`);
  }
  const clamped = clamp01(progress);
  if (clamped <= 0.001 || d.trim().length === 0) {
    return {
      visible: false,
      strokeDasharray: '0 0',
      strokeDashoffset: 0,
    };
  }
  if (clamped >= 0.999) {
    return {
      visible: true,
      strokeDasharray: 'none',
      strokeDashoffset: 0,
    };
  }
  const len = getCachedPathLength(d);
  if (len <= 0.001) {
    return {
      visible: true,
      strokeDasharray: 'none',
      strokeDashoffset: 0,
    };
  }
  return {
    visible: true,
    strokeDasharray: `${len.toFixed(2)} ${len.toFixed(2)}`,
    strokeDashoffset: len * (1 - clamped),
  };
}

export function computeSequentialStrokes<T extends {readonly d: string}>(
  entries: readonly T[],
  progress: number,
  overlap: number = DRAW_DEFAULTS.strokeOverlap
): readonly SequentialStrokeItem<T>[] {
  if (entries.length === 0) {
    return [];
  }
  const p = clamp01(progress);
  if (p <= 0.001) {
    return entries.map((entry) => ({entry, progress: 0}));
  }
  if (p >= 0.999 || entries.length === 1) {
    return entries.map((entry) => ({entry, progress: p}));
  }

  const weights = entries.map((entry) => {
    const len = getCachedPathLength(entry.d);
    return len > 0.001 ? len : 1;
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  const safeOverlap = Math.max(0, Math.min(0.8, overlap));

  const items: SequentialStrokeItem<T>[] = [];
  let cursor = 0;

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const weight = weights[i] ?? 1;
    if (!entry) continue;
    const rawStart = cursor / totalWeight;
    cursor += weight;
    const rawEnd = cursor / totalWeight;
    const segSpan = rawEnd - rawStart;
    const pad = segSpan * safeOverlap * 0.5;
    const start = i === 0 ? 0 : Math.max(0, rawStart - pad);
    const end = i === entries.length - 1 ? 1 : Math.min(1, rawEnd + pad);
    items.push({
      entry,
      progress: stageProgress(p, start, end),
    });
  }

  return items;
}

export function evolveSvgPrimitive(progress: number): EvolvedPrimitiveStroke {
  const pathLength = 1000;
  const p = clamp01(progress);
  if (p <= 0.001) {
    return {
      visible: false,
      pathLength,
      strokeDasharray: '0 0',
      strokeDashoffset: 0,
    };
  }
  if (p >= 0.999) {
    return {
      visible: true,
      pathLength,
      strokeDasharray: 'none',
      strokeDashoffset: 0,
    };
  }
  return {
    visible: true,
    pathLength,
    strokeDasharray: `${pathLength} ${pathLength}`,
    strokeDashoffset: pathLength * (1 - p),
  };
}

export function lerpPoint(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  t: number
): {readonly x: number; readonly y: number} {
  const p = clamp01(t);
  return {
    x: x1 + (x2 - x1) * p,
    y: y1 + (y2 - y1) * p,
  };
}

export function getInkWriteClipPath(progress: number, slantPct = 4): string | undefined {
  const p = clamp01(progress);
  if (p <= 0.001) {
    return 'inset(0 100% 0 0)';
  }
  if (p >= 0.999) {
    return undefined;
  }
  const rightTop = p * (100 + slantPct);
  const rightBot = Math.max(0, rightTop - slantPct);
  return `polygon(-2% -18%, ${rightTop.toFixed(2)}% -18%, ${rightBot.toFixed(2)}% 120%, -2% 120%)`;
}

export function getFillSweepClipPath(
  progress: number,
  direction: FillSweepDirection = 'ltr'
): string | undefined {
  const p = clamp01(progress);
  if (p <= 0.001) {
    return 'inset(0 100% 0 0)';
  }
  if (p >= 0.999) {
    return undefined;
  }
  const rem = ((1 - p) * 100).toFixed(2);
  switch (direction) {
    case 'ltr':
      return `inset(-4% ${rem}% -4% -4%)`;
    case 'rtl':
      return `inset(-4% -4% -4% ${rem}%)`;
    case 'btt':
      return `inset(${rem}% -4% -4% -4%)`;
    case 'ttb':
      return `inset(-4% -4% ${rem}% -4%)`;
    case 'diag': {
      // Sweeps a slanted marker edge diagonally from top-left (-4%,-4%) across to bottom-right (104%,104%)
      const edge = p * 220 - 10;
      const xTop = edge;
      const yLeft = edge;
      return `polygon(-4% -4%, ${xTop.toFixed(2)}% -4%, -4% ${yLeft.toFixed(2)}%)`;
    }
  }
}
