import {getLength, getPointAtLength} from '@remotion/paths';
import rough from 'roughjs';
import type {Drawable, Options, PathInfo} from 'roughjs/bin/core';
import {SKETCH_THEME} from '../config/sketchTheme';
import {evolvePathFast, type EvolvedStroke} from './drawEngine';
import type {BoilSeed} from './drawnLogicAnimation';

export type {EvolvedStroke};

export interface SketchPathEntry {
  readonly key: string;
  readonly d: string;
  readonly stroke: string;
  readonly strokeWidth: number;
  readonly fill: string;
  readonly role: 'fill' | 'stroke';
}

export interface CurvedArrowVariant {
  readonly shaftPaths: readonly SketchPathEntry[];
  readonly headPaths: readonly SketchPathEntry[];
  readonly spineD: string;
  readonly spineLength: number;
}

const BOIL_SEEDS: readonly BoilSeed[] = [1, 2, 3];

export function buildBoilVariants<T>(factory: (seed: BoilSeed) => T): Record<BoilSeed, T> {
  const result = {} as Record<BoilSeed, T>;
  for (const seed of BOIL_SEEDS) {
    result[seed] = factory(seed);
  }
  return result;
}

function splitAbsoluteSubpaths(d: string): readonly string[] {
  const trimmed = d.trim();
  if (trimmed.length === 0) {
    return [];
  }
  // RoughJS emits absolute M/L/C/Q/Z paths. Only split when multiple uppercase 'M'
  // subpaths exist and no relative 'm' command is present so coordinates stay exact.
  if (!trimmed.includes('m') && trimmed.indexOf('M', 1) !== -1) {
    return trimmed
      .split(/(?=M)/)
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
  }
  return [trimmed];
}

function toSketchEntries(
  generator: ReturnType<typeof rough.generator>,
  drawable: Drawable,
  id: string,
  seed: BoilSeed,
  role: 'fill' | 'stroke'
): readonly SketchPathEntry[] {
  const rawPaths: PathInfo[] = generator.toPaths(drawable);
  const entries: SketchPathEntry[] = [];
  rawPaths.forEach((entry, slot) => {
    if (typeof entry.d !== 'string') {
      return;
    }
    const strokeVal = entry.stroke ?? 'none';
    const fillVal = entry.fill ?? 'none';
    if (strokeVal === 'none' && fillVal === 'none') {
      return;
    }
    const subpaths = splitAbsoluteSubpaths(entry.d);
    subpaths.forEach((subD, subIdx) => {
      entries.push({
        key: `${id}-s${seed}-${role}-${slot}-${subIdx}`,
        d: subD,
        stroke: strokeVal,
        strokeWidth: entry.strokeWidth,
        fill: fillVal,
        role,
      });
    });
  });
  return entries;
}

export function evolveRoughStroke(d: string, progress: number): EvolvedStroke {
  return evolvePathFast(d, progress);
}

export function sampleSpinePoint(spineD: string, spineLength: number, progress: number): {
  readonly x: number;
  readonly y: number;
} {
  const clamped = Math.max(0, Math.min(1, progress));
  const pt = getPointAtLength(spineD, spineLength * clamped);
  if (!pt) {
    throw new Error(`getPointAtLength returned null for spine "${spineD}" at progress ${clamped}.`);
  }
  return {x: pt.x, y: pt.y};
}

export function buildRoughRectPaths(params: {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly stroke: string;
  readonly strokeWidth?: number;
  readonly roughness?: number;
  readonly bowing?: number;
  readonly hachureFillColor?: string;
  readonly seed: BoilSeed;
}): {
  readonly fillPaths: readonly SketchPathEntry[];
  readonly strokePaths: readonly SketchPathEntry[];
} {
  const gen = rough.generator();
  const roughness = params.roughness ?? SKETCH_THEME.rough.roughness;
  const bowing = params.bowing ?? SKETCH_THEME.rough.bowing;
  const strokeWidth = params.strokeWidth ?? SKETCH_THEME.rough.strokeWidth;

  let fillPaths: readonly SketchPathEntry[] = [];
  if (params.hachureFillColor) {
    const fillDrawable = gen.rectangle(params.x + 4, params.y + 4, params.width - 8, params.height - 8, {
      stroke: 'none',
      fill: params.hachureFillColor,
      fillStyle: 'hachure',
      hachureAngle: -41,
      hachureGap: 14,
      fillWeight: 2,
      roughness: 1.1,
      seed: params.seed + 20,
    });
    fillPaths = toSketchEntries(gen, fillDrawable, `${params.id}-hachure`, params.seed, 'fill');
  }

  const borderDrawable = gen.rectangle(params.x, params.y, params.width, params.height, {
    stroke: params.stroke,
    strokeWidth,
    roughness,
    bowing,
    seed: params.seed,
  });
  const strokePaths = toSketchEntries(gen, borderDrawable, `${params.id}-border`, params.seed, 'stroke');

  return {fillPaths, strokePaths};
}

export function buildRoughEllipsePaths(params: {
  readonly id: string;
  readonly cx: number;
  readonly cy: number;
  readonly width: number;
  readonly height: number;
  readonly stroke: string;
  readonly strokeWidth?: number;
  readonly roughness?: number;
  readonly bowing?: number;
  readonly seed: BoilSeed;
}): readonly SketchPathEntry[] {
  const gen = rough.generator();
  const drawable = gen.ellipse(params.cx, params.cy, params.width, params.height, {
    stroke: params.stroke,
    strokeWidth: params.strokeWidth ?? SKETCH_THEME.rough.strokeWidth,
    roughness: params.roughness ?? SKETCH_THEME.rough.roughness,
    bowing: params.bowing ?? SKETCH_THEME.rough.bowing,
    seed: params.seed,
  });
  return toSketchEntries(gen, drawable, params.id, params.seed, 'stroke');
}

export function buildRoughLinePaths(params: {
  readonly id: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly stroke: string;
  readonly strokeWidth?: number;
  readonly roughness?: number;
  readonly bowing?: number;
  readonly disableMultiStroke?: boolean;
  readonly seed: BoilSeed;
}): readonly SketchPathEntry[] {
  const gen = rough.generator();
  const options: Options = {
    stroke: params.stroke,
    strokeWidth: params.strokeWidth ?? SKETCH_THEME.rough.strokeWidth,
    roughness: params.roughness ?? SKETCH_THEME.rough.roughness,
    bowing: params.bowing ?? SKETCH_THEME.rough.bowing,
    seed: params.seed,
    ...(params.disableMultiStroke !== undefined ? {disableMultiStroke: params.disableMultiStroke} : {}),
  };
  const drawable = gen.line(params.x1, params.y1, params.x2, params.y2, options);
  return toSketchEntries(gen, drawable, params.id, params.seed, 'stroke');
}

export function buildRoughHighlighterPath(params: {
  readonly id: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly stroke: string;
  readonly strokeWidth: number;
  readonly seed: BoilSeed;
}): readonly SketchPathEntry[] {
  const gen = rough.generator();
  const midX1 = params.x1 + (params.x2 - params.x1) * 0.33;
  const midX2 = params.x1 + (params.x2 - params.x1) * 0.67;
  const wobble = params.seed === 1 ? -2.2 : params.seed === 2 ? 1.8 : -0.8;
  const drawable = gen.curve(
    [
      [params.x1, params.y1 + wobble * 0.5],
      [midX1, params.y1 + wobble],
      [midX2, params.y2 - wobble],
      [params.x2, params.y2 - wobble * 0.4],
    ],
    {
      stroke: params.stroke,
      strokeWidth: params.strokeWidth,
      roughness: 0.75,
      bowing: 0.8,
      disableMultiStroke: true,
      seed: params.seed,
    }
  );
  return toSketchEntries(gen, drawable, params.id, params.seed, 'stroke');
}

export function buildRoughStrikeXPaths(params: {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly stroke: string;
  readonly strokeWidth?: number;
  readonly seed: BoilSeed;
}): readonly SketchPathEntry[] {
  const gen = rough.generator();
  const opts: Options = {
    stroke: params.stroke,
    strokeWidth: params.strokeWidth ?? 4,
    roughness: 1.3,
    bowing: 1.1,
    seed: params.seed,
  };
  const d1 = gen.line(params.x, params.y + params.height, params.x + params.width, params.y, opts);
  const d2 = gen.line(params.x, params.y, params.x + params.width, params.y + params.height, {
    ...opts,
    seed: params.seed + 7,
  });
  return [
    ...toSketchEntries(gen, d1, `${params.id}-a`, params.seed, 'stroke'),
    ...toSketchEntries(gen, d2, `${params.id}-b`, params.seed, 'stroke'),
  ];
}

export function buildRoughCheckmarkPaths(params: {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly stroke: string;
  readonly strokeWidth?: number;
  readonly seed: BoilSeed;
}): readonly SketchPathEntry[] {
  const gen = rough.generator();
  const {x, y, size} = params;
  const drawable = gen.linearPath(
    [
      [x, y + size * 0.56],
      [x + size * 0.38, y + size * 0.92],
      [x + size, y + size * 0.08],
    ],
    {
      stroke: params.stroke,
      strokeWidth: params.strokeWidth ?? 5.5,
      roughness: 1.3,
      bowing: 1.1,
      seed: params.seed,
    }
  );
  return toSketchEntries(gen, drawable, params.id, params.seed, 'stroke');
}

export function buildCurvedArrowData(params: {
  readonly id: string;
  readonly spineD: string;
  readonly tipX: number;
  readonly tipY: number;
  readonly angleRad: number;
  readonly stroke: string;
  readonly strokeWidth?: number;
  readonly seed: BoilSeed;
}): CurvedArrowVariant {
  const gen = rough.generator();
  const strokeWidth = params.strokeWidth ?? SKETCH_THEME.rough.strokeWidth;
  const shaftDrawable = gen.path(params.spineD, {
    stroke: params.stroke,
    strokeWidth,
    roughness: 1.25,
    bowing: 1.0,
    fill: 'none',
    seed: params.seed,
  });
  const shaftPaths = toSketchEntries(gen, shaftDrawable, `${params.id}-shaft`, params.seed, 'stroke');

  const barbLength = 20;
  const spreadRad = 0.52;
  const leftX = params.tipX - barbLength * Math.cos(params.angleRad - spreadRad);
  const leftY = params.tipY - barbLength * Math.sin(params.angleRad - spreadRad);
  const rightX = params.tipX - barbLength * Math.cos(params.angleRad + spreadRad);
  const rightY = params.tipY - barbLength * Math.sin(params.angleRad + spreadRad);

  const headDrawable = gen.linearPath(
    [
      [leftX, leftY],
      [params.tipX, params.tipY],
      [rightX, rightY],
    ],
    {
      stroke: params.stroke,
      strokeWidth,
      roughness: 1.1,
      bowing: 0.9,
      seed: params.seed + 5,
    }
  );
  const headPaths = toSketchEntries(gen, headDrawable, `${params.id}-head`, params.seed, 'stroke');

  return {
    shaftPaths,
    headPaths,
    spineD: params.spineD,
    spineLength: getLength(params.spineD),
  };
}

export function buildRoughCoinPaths(params: {
  readonly id: string;
  readonly radius: number;
  readonly fillColor: string;
  readonly strokeColor: string;
  readonly seed: BoilSeed;
}): readonly SketchPathEntry[] {
  const gen = rough.generator();
  const drawable = gen.circle(0, 0, params.radius * 2, {
    fill: params.fillColor,
    fillStyle: 'solid',
    stroke: params.strokeColor,
    strokeWidth: 2.8,
    roughness: 1.25,
    bowing: 1.0,
    seed: params.seed,
  });
  return toSketchEntries(gen, drawable, params.id, params.seed, 'stroke');
}

export function buildRoughRoundedRectPaths(params: {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly rx: number;
  readonly stroke: string;
  readonly strokeWidth?: number;
  readonly roughness?: number;
  readonly bowing?: number;
  readonly hachureFillColor?: string;
  readonly seed: BoilSeed;
}): {
  readonly fillPaths: readonly SketchPathEntry[];
  readonly strokePaths: readonly SketchPathEntry[];
} {
  const gen = rough.generator();
  const roughness = params.roughness ?? SKETCH_THEME.rough.roughness;
  const bowing = params.bowing ?? SKETCH_THEME.rough.bowing;
  const strokeWidth = params.strokeWidth ?? SKETCH_THEME.rough.strokeWidth;
  const r = Math.max(0, Math.min(params.rx, params.width / 2, params.height / 2));
  const {x, y, width, height} = params;

  const d =
    r <= 0.1
      ? `M ${x} ${y} L ${x + width} ${y} L ${x + width} ${y + height} L ${x} ${y + height} Z`
      : [
          `M ${x + r} ${y}`,
          `L ${x + width - r} ${y}`,
          `Q ${x + width} ${y} ${x + width} ${y + r}`,
          `L ${x + width} ${y + height - r}`,
          `Q ${x + width} ${y + height} ${x + width - r} ${y + height}`,
          `L ${x + r} ${y + height}`,
          `Q ${x} ${y + height} ${x} ${y + height - r}`,
          `L ${x} ${y + r}`,
          `Q ${x} ${y} ${x + r} ${y}`,
          'Z',
        ].join(' ');

  let fillPaths: readonly SketchPathEntry[] = [];
  if (params.hachureFillColor) {
    const pad = Math.min(4, Math.min(width, height) * 0.1);
    const fillDrawable = gen.rectangle(x + pad, y + pad, width - pad * 2, height - pad * 2, {
      stroke: 'none',
      fill: params.hachureFillColor,
      fillStyle: 'hachure',
      hachureAngle: -41,
      hachureGap: 14,
      fillWeight: 2,
      roughness: 1.1,
      seed: params.seed + 20,
    });
    fillPaths = toSketchEntries(gen, fillDrawable, `${params.id}-hachure`, params.seed, 'fill');
  }

  const borderDrawable = gen.path(d, {
    stroke: params.stroke,
    strokeWidth,
    roughness,
    bowing,
    fill: 'none',
    seed: params.seed,
  });
  const strokePaths = toSketchEntries(gen, borderDrawable, `${params.id}-border`, params.seed, 'stroke');

  return {fillPaths, strokePaths};
}

export function buildRoughPathEntries(params: {
  readonly id: string;
  readonly d: string;
  readonly stroke: string;
  readonly strokeWidth?: number;
  readonly roughness?: number;
  readonly bowing?: number;
  readonly disableMultiStroke?: boolean;
  readonly seed: BoilSeed;
}): readonly SketchPathEntry[] {
  const gen = rough.generator();
  const options: Options = {
    stroke: params.stroke,
    strokeWidth: params.strokeWidth ?? SKETCH_THEME.rough.strokeWidth,
    roughness: params.roughness ?? SKETCH_THEME.rough.roughness,
    bowing: params.bowing ?? SKETCH_THEME.rough.bowing,
    fill: 'none',
    seed: params.seed,
    ...(params.disableMultiStroke !== undefined ? {disableMultiStroke: params.disableMultiStroke} : {}),
  };
  const drawable = gen.path(params.d, options);
  return toSketchEntries(gen, drawable, params.id, params.seed, 'stroke');
}
