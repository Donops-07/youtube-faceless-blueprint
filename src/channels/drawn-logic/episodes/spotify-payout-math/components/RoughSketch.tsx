import React, {useMemo} from 'react';
import rough from 'roughjs';
import type {Drawable, PathInfo} from 'roughjs/bin/core';
import {INK_SHADOW, INK_SHADOW_SM, ROUGH_DEFAULTS, SPOTIFY_THEME} from '../theme';

interface PathSpec {
  readonly key: string;
  readonly d: string;
  readonly stroke: string;
  readonly strokeWidth: number;
  readonly fill: string;
}

function drawableToSpecs(
  gen: ReturnType<typeof rough.generator>,
  drawable: Drawable,
  prefix: string
): readonly PathSpec[] {
  const paths: PathInfo[] = gen.toPaths(drawable);
  return paths
    .filter((p) => typeof p.d === 'string' && p.d.trim().length > 0)
    .map((p, idx) => ({
      key: `${prefix}-${idx}`,
      d: p.d,
      stroke: p.stroke,
      strokeWidth: p.strokeWidth,
      fill: p.fill ?? 'none',
    }));
}

interface RoughPaperCardProps {
  readonly width: number;
  readonly height: number;
  readonly seed: number;
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly roughness?: number;
  readonly fill?: string;
  readonly borderRadius?: number;
  readonly shadow?: 'md' | 'sm' | 'none';
  readonly padding?: string | number;
  readonly style?: React.CSSProperties;
  readonly children: React.ReactNode;
}

export const RoughPaperCard: React.FC<RoughPaperCardProps> = ({
  width,
  height,
  seed,
  stroke = SPOTIFY_THEME.colors.ink,
  strokeWidth = ROUGH_DEFAULTS.strokeWidth,
  roughness = ROUGH_DEFAULTS.roughness,
  fill = SPOTIFY_THEME.colors.paperCard,
  borderRadius = 10,
  shadow = 'md',
  padding = 24,
  style,
  children,
}) => {
  const pad = 6;
  const specs = useMemo(() => {
    const gen = rough.generator();
    const rect = gen.rectangle(pad, pad, width - pad * 2, height - pad * 2, {
      stroke,
      strokeWidth,
      roughness,
      bowing: ROUGH_DEFAULTS.bowing,
      seed,
    });
    return drawableToSpecs(gen, rect, `card-${seed}`).filter((p) => p.stroke !== 'none');
  }, [width, height, stroke, strokeWidth, roughness, seed]);

  const boxShadow =
    shadow === 'md' ? INK_SHADOW : shadow === 'sm' ? INK_SHADOW_SM : undefined;

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        backgroundColor: fill,
        borderRadius,
        border: '1.5px solid rgba(24, 24, 27, 0.14)',
        boxShadow,
        padding,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'visible',
          zIndex: 4,
        }}
      >
        {specs.map((p) => (
          <path
            key={p.key}
            d={p.d}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
      </svg>
      <div style={{position: 'relative', zIndex: 2, width: '100%', height: '100%'}}>
        {children}
      </div>
    </div>
  );
};

interface RoughMarkerHighlightProps {
  readonly color?: string;
  readonly seed?: number;
  readonly children: React.ReactNode;
  readonly style?: React.CSSProperties;
}

export const RoughMarkerHighlight: React.FC<RoughMarkerHighlightProps> = ({
  color = SPOTIFY_THEME.colors.yellowMarker,
  seed = 17,
  children,
  style,
}) => {
  const swipePath = useMemo(() => {
    const gen = rough.generator();
    const line = gen.line(4, 26, 196, 25, {
      stroke: color,
      strokeWidth: 36,
      roughness: 1.6,
      bowing: 0.9,
      seed,
    });
    return drawableToSpecs(gen, line, `hl-${seed}`);
  }, [color, seed]);

  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-block',
        padding: '0 10px',
        ...style,
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 200 44"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: -4,
          right: -4,
          top: 2,
          bottom: 0,
          zIndex: 0,
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      >
        {swipePath.map((p) => (
          <path
            key={p.key}
            d={p.d}
            stroke={p.stroke}
            strokeWidth={34}
            strokeOpacity={0.92}
            strokeLinecap="round"
            fill="none"
          />
        ))}
      </svg>
      <span style={{position: 'relative', zIndex: 1}}>{children}</span>
    </span>
  );
};

interface RoughSharpieCircleProps {
  readonly width: number;
  readonly height: number;
  readonly seed: number;
  readonly color?: string;
  readonly strokeWidth?: number;
  readonly progress?: number; // 0..1 draw-on
  readonly style?: React.CSSProperties;
}

export const RoughSharpieCircle: React.FC<RoughSharpieCircleProps> = ({
  width,
  height,
  seed,
  color = SPOTIFY_THEME.colors.crimson,
  strokeWidth = 4,
  progress = 1,
  style,
}) => {
  const specs = useMemo(() => {
    const gen = rough.generator();
    const ellipse = gen.ellipse(width / 2, height / 2, width - 8, height - 8, {
      stroke: color,
      strokeWidth,
      roughness: 1.55,
      bowing: 1.4,
      seed,
    });
    return drawableToSpecs(gen, ellipse, `circle-${seed}`).filter((p) => p.stroke !== 'none');
  }, [width, height, color, strokeWidth, seed]);

  const approxLen = Math.PI * (width + height) * 1.15;
  const clamped = Math.max(0, Math.min(1, progress));

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      style={{
        position: 'absolute',
        pointerEvents: 'none',
        overflow: 'visible',
        ...style,
      }}
    >
      {clamped > 0.01
        ? specs.map((p) => (
            <path
              key={p.key}
              d={p.d}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              strokeDasharray={clamped >= 0.99 ? undefined : approxLen}
              strokeDashoffset={clamped >= 0.99 ? undefined : approxLen * (1 - clamped)}
            />
          ))
        : null}
    </svg>
  );
};

interface RoughSvgRectProps {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly seed: number;
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly roughness?: number;
  readonly fill?: string;
  readonly fillStyle?: 'solid' | 'hachure' | 'cross-hatch' | 'zigzag';
  readonly hachureGap?: number;
  readonly fillWeight?: number;
}

export const RoughSvgRect: React.FC<RoughSvgRectProps> = ({
  x,
  y,
  width,
  height,
  seed,
  stroke = SPOTIFY_THEME.colors.ink,
  strokeWidth = ROUGH_DEFAULTS.strokeWidth,
  roughness = ROUGH_DEFAULTS.roughness,
  fill = 'none',
  fillStyle = 'solid',
  hachureGap = 10,
  fillWeight = 1.8,
}) => {
  const specs = useMemo(() => {
    const gen = rough.generator();
    const drawable = gen.rectangle(x, y, width, height, {
      stroke,
      strokeWidth,
      roughness,
      bowing: ROUGH_DEFAULTS.bowing,
      fill,
      fillStyle,
      hachureGap,
      fillWeight,
      seed,
    });
    return drawableToSpecs(gen, drawable, `srect-${seed}`);
  }, [x, y, width, height, stroke, strokeWidth, roughness, fill, fillStyle, hachureGap, fillWeight, seed]);

  return (
    <g>
      {specs.map((p) => (
        <path
          key={p.key}
          d={p.d}
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={p.fill}
        />
      ))}
    </g>
  );
};

interface RoughSvgLineProps {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly seed: number;
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly roughness?: number;
  readonly strokeDasharray?: string;
  readonly opacity?: number;
}

export const RoughSvgLine: React.FC<RoughSvgLineProps> = ({
  x1,
  y1,
  x2,
  y2,
  seed,
  stroke = SPOTIFY_THEME.colors.ink,
  strokeWidth = ROUGH_DEFAULTS.strokeWidth,
  roughness = ROUGH_DEFAULTS.roughness,
  strokeDasharray,
  opacity = 1,
}) => {
  const specs = useMemo(() => {
    const gen = rough.generator();
    const drawable = gen.line(x1, y1, x2, y2, {
      stroke,
      strokeWidth,
      roughness,
      bowing: ROUGH_DEFAULTS.bowing,
      seed,
    });
    return drawableToSpecs(gen, drawable, `sline-${seed}`);
  }, [x1, y1, x2, y2, stroke, strokeWidth, roughness, seed]);

  return (
    <g opacity={opacity}>
      {specs.map((p) => (
        <path
          key={p.key}
          d={p.d}
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          strokeLinecap="round"
          strokeDasharray={strokeDasharray}
          fill="none"
        />
      ))}
    </g>
  );
};

interface RoughSvgCurveProps {
  readonly points: readonly (readonly [number, number])[];
  readonly seed: number;
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly roughness?: number;
  readonly strokeDasharray?: string;
  readonly strokeDashoffset?: number;
  readonly markerEnd?: string;
  readonly opacity?: number;
}

export const RoughSvgCurve: React.FC<RoughSvgCurveProps> = ({
  points,
  seed,
  stroke = SPOTIFY_THEME.colors.ink,
  strokeWidth = ROUGH_DEFAULTS.strokeWidth,
  roughness = ROUGH_DEFAULTS.roughness,
  strokeDasharray,
  strokeDashoffset,
  markerEnd,
  opacity = 1,
}) => {
  const keyStr = points.map((pt) => `${pt[0]},${pt[1]}`).join('|');
  const specs = useMemo(() => {
    const gen = rough.generator();
    const mutable = points.map((pt): [number, number] => [pt[0], pt[1]]);
    const drawable = gen.curve(mutable, {
      stroke,
      strokeWidth,
      roughness,
      bowing: 0.8,
      seed,
    });
    return drawableToSpecs(gen, drawable, `scurve-${seed}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyStr, stroke, strokeWidth, roughness, seed]);

  return (
    <g opacity={opacity}>
      {specs.map((p) => (
        <path
          key={p.key}
          d={p.d}
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          markerEnd={markerEnd}
          fill="none"
        />
      ))}
    </g>
  );
};
