import React, {useId} from 'react';
import {
  DRAW_EASING,
  clamp01,
  evolvePathFast,
  evolveSvgPrimitive,
  lerpPoint,
  stageProgress,
  type FillSweepDirection,
} from '../../lib/drawEngine';

export interface SvgBBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

function sanitizeSvgId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}

const SweepClipDef: React.FC<{
  readonly id: string;
  readonly bbox: SvgBBox;
  readonly progress: number;
  readonly direction: FillSweepDirection;
  readonly pad?: number;
}> = ({id, bbox, progress, direction, pad = 4}) => {
  const p = clamp01(progress);
  const x = bbox.x - pad;
  const y = bbox.y - pad;
  const w = Math.max(0, bbox.w + pad * 2);
  const h = Math.max(0, bbox.h + pad * 2);

  if (direction === 'diag') {
    const span = (w + h) * p;
    return (
      <clipPath id={id}>
        <polygon points={`${x},${y} ${x + span},${y} ${x},${y + span}`} />
      </clipPath>
    );
  }
  if (direction === 'rtl') {
    return (
      <clipPath id={id}>
        <rect x={x + w * (1 - p)} y={y} width={w * p} height={h} />
      </clipPath>
    );
  }
  if (direction === 'btt') {
    return (
      <clipPath id={id}>
        <rect x={x} y={y + h * (1 - p)} width={w} height={h * p} />
      </clipPath>
    );
  }
  if (direction === 'ttb') {
    return (
      <clipPath id={id}>
        <rect x={x} y={y} width={w} height={h * p} />
      </clipPath>
    );
  }
  return (
    <clipPath id={id}>
      <rect x={x} y={y} width={w * p} height={h} />
    </clipPath>
  );
};

export interface DrawPathProps {
  readonly d: string;
  readonly fill?: string | undefined;
  readonly stroke?: string | undefined;
  readonly strokeWidth?: number | undefined;
  readonly progress: number;
  readonly bbox?: SvgBBox | undefined;
  readonly fillDirection?: FillSweepDirection | undefined;
  readonly outlineEnd?: number | undefined;
  readonly fillStart?: number | undefined;
  readonly fillOpacity?: number | undefined;
  readonly strokeOpacity?: number | undefined;
  readonly strokeLinecap?: 'round' | 'butt' | 'square' | undefined;
  readonly strokeLinejoin?: 'round' | 'miter' | 'bevel' | undefined;
  readonly strokeDasharray?: string | undefined;
  readonly transform?: string | undefined;
}

export const DrawPath: React.FC<DrawPathProps> = ({
  d,
  fill,
  stroke,
  strokeWidth = 2.5,
  progress,
  bbox,
  fillDirection = 'ltr',
  outlineEnd = 0.65,
  fillStart = 0.44,
  fillOpacity = 1,
  strokeOpacity = 1,
  strokeLinecap = 'round',
  strokeLinejoin = 'round',
  strokeDasharray,
  transform,
}) => {
  const uid = sanitizeSvgId(useId());
  const p = clamp01(progress);
  if (p <= 0.001) {
    return null;
  }

  const hasFill = fill !== undefined && fill !== 'none' && fillOpacity > 0.001;
  const hasStroke = stroke !== undefined && stroke !== 'none' && strokeOpacity > 0.001;

  const outlineP = hasStroke ? stageProgress(p, 0, outlineEnd, DRAW_EASING.stroke) : 0;
  const fillP = hasFill ? stageProgress(p, hasStroke ? fillStart : 0, 1, DRAW_EASING.fill) : 0;

  const fillClipId = `dpf-${uid}`;
  const strokeClipId = `dps-${uid}`;
  const needFillClip = hasFill && bbox !== undefined && fillP > 0.001 && fillP < 0.999;
  const isDashedStroke = strokeDasharray !== undefined && strokeDasharray.trim().length > 0;
  const needStrokeClip = hasStroke && isDashedStroke && bbox !== undefined && outlineP > 0.001 && outlineP < 0.999;

  const evStroke =
    hasStroke && !isDashedStroke ? evolvePathFast(d, outlineP) : undefined;

  return (
    <g {...(transform ? {transform} : {})}>
      {needFillClip && bbox ? (
        <defs>
          <SweepClipDef id={fillClipId} bbox={bbox} progress={fillP} direction={fillDirection} pad={strokeWidth + 4} />
        </defs>
      ) : null}
      {needStrokeClip && bbox ? (
        <defs>
          <SweepClipDef id={strokeClipId} bbox={bbox} progress={outlineP} direction={fillDirection} pad={strokeWidth + 4} />
        </defs>
      ) : null}

      {hasFill && fillP > 0.001 ? (
        <path
          d={d}
          fill={fill}
          fillOpacity={bbox !== undefined ? fillOpacity : fillOpacity * fillP}
          stroke="none"
          {...(needFillClip ? {clipPath: `url(#${fillClipId})`} : {})}
        />
      ) : null}

      {hasStroke && outlineP > 0.001 ? (
        isDashedStroke ? (
          <path
            d={d}
            fill="none"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeOpacity={bbox !== undefined ? strokeOpacity : strokeOpacity * outlineP}
            strokeLinecap={strokeLinecap}
            strokeLinejoin={strokeLinejoin}
            strokeDasharray={strokeDasharray}
            {...(needStrokeClip ? {clipPath: `url(#${strokeClipId})`} : {})}
          />
        ) : evStroke?.visible ? (
          <path
            d={d}
            fill="none"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeOpacity={strokeOpacity}
            strokeLinecap={strokeLinecap}
            strokeLinejoin={strokeLinejoin}
            {...(evStroke.strokeDasharray !== 'none'
              ? {strokeDasharray: evStroke.strokeDasharray, strokeDashoffset: evStroke.strokeDashoffset}
              : {})}
          />
        ) : null
      ) : null}
    </g>
  );
};

export interface DrawRectProps {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly rx?: number | undefined;
  readonly ry?: number | undefined;
  readonly fill?: string | undefined;
  readonly stroke?: string | undefined;
  readonly strokeWidth?: number | undefined;
  readonly progress: number;
  readonly fillDirection?: FillSweepDirection | undefined;
  readonly outlineEnd?: number | undefined;
  readonly fillStart?: number | undefined;
  readonly fillOpacity?: number | undefined;
  readonly strokeOpacity?: number | undefined;
  readonly strokeDasharray?: string | undefined;
  readonly strokeLinejoin?: 'round' | 'miter' | 'bevel' | undefined;
  readonly transform?: string | undefined;
}

export const DrawRect: React.FC<DrawRectProps> = ({
  x,
  y,
  width,
  height,
  rx = 0,
  ry,
  fill,
  stroke,
  strokeWidth = 2.5,
  progress,
  fillDirection = 'ltr',
  outlineEnd = 0.65,
  fillStart = 0.44,
  fillOpacity = 1,
  strokeOpacity = 1,
  strokeDasharray,
  strokeLinejoin = 'round',
  transform,
}) => {
  const uid = sanitizeSvgId(useId());
  const p = clamp01(progress);
  if (p <= 0.001 || width <= 0 || height <= 0) {
    return null;
  }

  const hasFill = fill !== undefined && fill !== 'none' && fillOpacity > 0.001;
  const hasStroke = stroke !== undefined && stroke !== 'none' && strokeOpacity > 0.001;
  const outlineP = hasStroke ? stageProgress(p, 0, outlineEnd, DRAW_EASING.stroke) : 0;
  const fillP = hasFill ? stageProgress(p, hasStroke ? fillStart : 0, 1, DRAW_EASING.fill) : 0;

  const bbox: SvgBBox = {x, y, w: width, h: height};
  const useClipForFill = hasFill && rx > 0 && fillP > 0.001 && fillP < 0.999;
  const fillClipId = `drf-${uid}`;
  const isDashed = strokeDasharray !== undefined && strokeDasharray.trim().length > 0;
  const strokeClipId = `drs-${uid}`;
  const needStrokeClip = hasStroke && isDashed && outlineP > 0.001 && outlineP < 0.999;
  const ev = hasStroke && !isDashed ? evolveSvgPrimitive(outlineP) : undefined;

  let directFillX = x;
  let directFillY = y;
  let directFillW = width;
  let directFillH = height;
  if (hasFill && rx <= 0 && fillP < 0.999) {
    if (fillDirection === 'btt') {
      directFillH = height * fillP;
      directFillY = y + height - directFillH;
    } else if (fillDirection === 'ttb') {
      directFillH = height * fillP;
    } else if (fillDirection === 'rtl') {
      directFillW = width * fillP;
      directFillX = x + width - directFillW;
    } else {
      directFillW = width * fillP;
    }
  }

  return (
    <g {...(transform ? {transform} : {})}>
      {useClipForFill ? (
        <defs>
          <SweepClipDef id={fillClipId} bbox={bbox} progress={fillP} direction={fillDirection} pad={2} />
        </defs>
      ) : null}
      {needStrokeClip ? (
        <defs>
          <SweepClipDef id={strokeClipId} bbox={bbox} progress={outlineP} direction={fillDirection} pad={strokeWidth + 2} />
        </defs>
      ) : null}

      {hasFill && fillP > 0.001 ? (
        rx <= 0 && fillP < 0.999 && fillDirection !== 'diag' ? (
          <rect
            x={directFillX}
            y={directFillY}
            width={directFillW}
            height={directFillH}
            fill={fill}
            fillOpacity={fillOpacity}
            stroke="none"
          />
        ) : (
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            {...(rx > 0 ? {rx} : {})}
            {...(ry !== undefined ? {ry} : {})}
            fill={fill}
            fillOpacity={fillOpacity}
            stroke="none"
            {...(useClipForFill ? {clipPath: `url(#${fillClipId})`} : {})}
          />
        )
      ) : null}

      {hasStroke && outlineP > 0.001 ? (
        isDashed ? (
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            {...(rx > 0 ? {rx} : {})}
            {...(ry !== undefined ? {ry} : {})}
            fill="none"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeOpacity={strokeOpacity}
            strokeDasharray={strokeDasharray}
            strokeLinejoin={strokeLinejoin}
            {...(needStrokeClip ? {clipPath: `url(#${strokeClipId})`} : {})}
          />
        ) : ev?.visible ? (
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            {...(rx > 0 ? {rx} : {})}
            {...(ry !== undefined ? {ry} : {})}
            fill="none"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeOpacity={strokeOpacity}
            strokeLinecap="round"
            strokeLinejoin={strokeLinejoin}
            {...(ev.strokeDasharray !== 'none'
              ? {
                  pathLength: ev.pathLength,
                  strokeDasharray: ev.strokeDasharray,
                  strokeDashoffset: ev.strokeDashoffset,
                }
              : {})}
          />
        ) : null
      ) : null}
    </g>
  );
};

export interface DrawCircleProps {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly fill?: string | undefined;
  readonly stroke?: string | undefined;
  readonly strokeWidth?: number | undefined;
  readonly progress: number;
  readonly fillDirection?: FillSweepDirection | undefined;
  readonly outlineEnd?: number | undefined;
  readonly fillStart?: number | undefined;
  readonly fillOpacity?: number | undefined;
  readonly strokeOpacity?: number | undefined;
}

export const DrawCircle: React.FC<DrawCircleProps> = ({
  cx,
  cy,
  r,
  fill,
  stroke,
  strokeWidth = 2.5,
  progress,
  fillDirection = 'ltr',
  outlineEnd = 0.65,
  fillStart = 0.44,
  fillOpacity = 1,
  strokeOpacity = 1,
}) => {
  const uid = sanitizeSvgId(useId());
  const p = clamp01(progress);
  if (p <= 0.001 || r <= 0) {
    return null;
  }

  const hasFill = fill !== undefined && fill !== 'none' && fillOpacity > 0.001;
  const hasStroke = stroke !== undefined && stroke !== 'none' && strokeOpacity > 0.001;
  const outlineP = hasStroke ? stageProgress(p, 0, outlineEnd, DRAW_EASING.stroke) : 0;
  const fillP = hasFill ? stageProgress(p, hasStroke ? fillStart : 0, 1, DRAW_EASING.fill) : 0;
  const bbox: SvgBBox = {x: cx - r - 2, y: cy - r - 2, w: r * 2 + 4, h: r * 2 + 4};
  const clipId = `dcf-${uid}`;
  const needClip = hasFill && fillP > 0.001 && fillP < 0.999;
  const ev = hasStroke ? evolveSvgPrimitive(outlineP) : undefined;

  return (
    <g>
      {needClip ? (
        <defs>
          <SweepClipDef id={clipId} bbox={bbox} progress={fillP} direction={fillDirection} pad={2} />
        </defs>
      ) : null}
      {hasFill && fillP > 0.001 ? (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={fill}
          fillOpacity={fillOpacity}
          stroke="none"
          {...(needClip ? {clipPath: `url(#${clipId})`} : {})}
        />
      ) : null}
      {hasStroke && ev?.visible ? (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeOpacity={strokeOpacity}
          strokeLinecap="round"
          {...(ev.strokeDasharray !== 'none'
            ? {
                pathLength: ev.pathLength,
                strokeDasharray: ev.strokeDasharray,
                strokeDashoffset: ev.strokeDashoffset,
              }
            : {})}
        />
      ) : null}
    </g>
  );
};

export interface DrawEllipseProps {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  readonly fill?: string | undefined;
  readonly stroke?: string | undefined;
  readonly strokeWidth?: number | undefined;
  readonly progress: number;
  readonly fillDirection?: FillSweepDirection | undefined;
  readonly outlineEnd?: number | undefined;
  readonly fillStart?: number | undefined;
  readonly fillOpacity?: number | undefined;
  readonly strokeOpacity?: number | undefined;
}

export const DrawEllipse: React.FC<DrawEllipseProps> = ({
  cx,
  cy,
  rx,
  ry,
  fill,
  stroke,
  strokeWidth = 2.5,
  progress,
  fillDirection = 'ltr',
  outlineEnd = 0.65,
  fillStart = 0.44,
  fillOpacity = 1,
  strokeOpacity = 1,
}) => {
  const uid = sanitizeSvgId(useId());
  const p = clamp01(progress);
  if (p <= 0.001 || rx <= 0 || ry <= 0) {
    return null;
  }

  const hasFill = fill !== undefined && fill !== 'none' && fillOpacity > 0.001;
  const hasStroke = stroke !== undefined && stroke !== 'none' && strokeOpacity > 0.001;
  const outlineP = hasStroke ? stageProgress(p, 0, outlineEnd, DRAW_EASING.stroke) : 0;
  const fillP = hasFill ? stageProgress(p, hasStroke ? fillStart : 0, 1, DRAW_EASING.fill) : 0;
  const bbox: SvgBBox = {x: cx - rx - 2, y: cy - ry - 2, w: rx * 2 + 4, h: ry * 2 + 4};
  const clipId = `def-${uid}`;
  const needClip = hasFill && fillP > 0.001 && fillP < 0.999;
  const ev = hasStroke ? evolveSvgPrimitive(outlineP) : undefined;

  return (
    <g>
      {needClip ? (
        <defs>
          <SweepClipDef id={clipId} bbox={bbox} progress={fillP} direction={fillDirection} pad={2} />
        </defs>
      ) : null}
      {hasFill && fillP > 0.001 ? (
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill={fill}
          fillOpacity={fillOpacity}
          stroke="none"
          {...(needClip ? {clipPath: `url(#${clipId})`} : {})}
        />
      ) : null}
      {hasStroke && ev?.visible ? (
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeOpacity={strokeOpacity}
          strokeLinecap="round"
          {...(ev.strokeDasharray !== 'none'
            ? {
                pathLength: ev.pathLength,
                strokeDasharray: ev.strokeDasharray,
                strokeDashoffset: ev.strokeDashoffset,
              }
            : {})}
        />
      ) : null}
    </g>
  );
};

export interface DrawPolygonProps {
  readonly points: string;
  readonly fill?: string | undefined;
  readonly stroke?: string | undefined;
  readonly strokeWidth?: number | undefined;
  readonly progress: number;
  readonly bbox: SvgBBox;
  readonly fillDirection?: FillSweepDirection | undefined;
  readonly outlineEnd?: number | undefined;
  readonly fillStart?: number | undefined;
  readonly fillOpacity?: number | undefined;
  readonly strokeOpacity?: number | undefined;
  readonly strokeLinejoin?: 'round' | 'miter' | 'bevel' | undefined;
}

export const DrawPolygon: React.FC<DrawPolygonProps> = ({
  points,
  fill,
  stroke,
  strokeWidth = 2.5,
  progress,
  bbox,
  fillDirection = 'ltr',
  outlineEnd = 0.65,
  fillStart = 0.44,
  fillOpacity = 1,
  strokeOpacity = 1,
  strokeLinejoin = 'round',
}) => {
  const uid = sanitizeSvgId(useId());
  const p = clamp01(progress);
  if (p <= 0.001) {
    return null;
  }

  const hasFill = fill !== undefined && fill !== 'none' && fillOpacity > 0.001;
  const hasStroke = stroke !== undefined && stroke !== 'none' && strokeOpacity > 0.001;
  const outlineP = hasStroke ? stageProgress(p, 0, outlineEnd, DRAW_EASING.stroke) : 0;
  const fillP = hasFill ? stageProgress(p, hasStroke ? fillStart : 0, 1, DRAW_EASING.fill) : 0;
  const clipId = `dpg-${uid}`;
  const needClip = hasFill && fillP > 0.001 && fillP < 0.999;
  const ev = hasStroke ? evolveSvgPrimitive(outlineP) : undefined;

  return (
    <g>
      {needClip ? (
        <defs>
          <SweepClipDef id={clipId} bbox={bbox} progress={fillP} direction={fillDirection} pad={strokeWidth + 2} />
        </defs>
      ) : null}
      {hasFill && fillP > 0.001 ? (
        <polygon
          points={points}
          fill={fill}
          fillOpacity={fillOpacity}
          stroke="none"
          {...(needClip ? {clipPath: `url(#${clipId})`} : {})}
        />
      ) : null}
      {hasStroke && ev?.visible ? (
        <polygon
          points={points}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeOpacity={strokeOpacity}
          strokeLinecap="round"
          strokeLinejoin={strokeLinejoin}
          {...(ev.strokeDasharray !== 'none'
            ? {
                pathLength: ev.pathLength,
                strokeDasharray: ev.strokeDasharray,
                strokeDashoffset: ev.strokeDashoffset,
              }
            : {})}
        />
      ) : null}
    </g>
  );
};

export interface DrawLineProps {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly stroke: string;
  readonly strokeWidth?: number | undefined;
  readonly progress: number;
  readonly strokeLinecap?: 'round' | 'butt' | 'square' | undefined;
  readonly strokeDasharray?: string | undefined;
  readonly strokeOpacity?: number | undefined;
}

export const DrawLine: React.FC<DrawLineProps> = ({
  x1,
  y1,
  x2,
  y2,
  stroke,
  strokeWidth = 2.5,
  progress,
  strokeLinecap = 'round',
  strokeDasharray,
  strokeOpacity = 1,
}) => {
  const p = clamp01(progress);
  if (p <= 0.001 || strokeOpacity <= 0.001) {
    return null;
  }
  const end = lerpPoint(x1, y1, x2, y2, p);
  return (
    <line
      x1={x1}
      y1={y1}
      x2={end.x}
      y2={end.y}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap={strokeLinecap}
      strokeOpacity={strokeOpacity}
      {...(strokeDasharray ? {strokeDasharray} : {})}
    />
  );
};

export interface DrawSvgTextProps {
  readonly x: number;
  readonly y: number;
  readonly clipX: number;
  readonly clipY: number;
  readonly clipWidth: number;
  readonly clipHeight: number;
  readonly progress: number;
  readonly textAnchor?: 'start' | 'middle' | 'end' | undefined;
  readonly fontFamily?: string | undefined;
  readonly fontSize?: number | undefined;
  readonly fontWeight?: number | string | undefined;
  readonly letterSpacing?: string | undefined;
  readonly fill?: string | undefined;
  readonly style?: React.CSSProperties | undefined;
  readonly children: React.ReactNode;
}

export const DrawSvgText: React.FC<DrawSvgTextProps> = ({
  x,
  y,
  clipX,
  clipY,
  clipWidth,
  clipHeight,
  progress,
  textAnchor,
  fontFamily,
  fontSize,
  fontWeight,
  letterSpacing,
  fill,
  style,
  children,
}) => {
  const uid = sanitizeSvgId(useId());
  const p = clamp01(progress);
  if (p <= 0.001) {
    return null;
  }
  const clipId = `dst-${uid}`;
  const needClip = p < 0.999;

  return (
    <g>
      {needClip ? (
        <defs>
          <clipPath id={clipId}>
            <rect x={clipX} y={clipY} width={Math.max(0, clipWidth * p)} height={clipHeight} />
          </clipPath>
        </defs>
      ) : null}
      <text
        x={x}
        y={y}
        {...(textAnchor ? {textAnchor} : {})}
        {...(fontFamily ? {fontFamily} : {})}
        {...(fontSize !== undefined ? {fontSize} : {})}
        {...(fontWeight !== undefined ? {fontWeight} : {})}
        {...(letterSpacing ? {letterSpacing} : {})}
        {...(fill ? {fill} : {})}
        {...(style ? {style} : {})}
        {...(needClip ? {clipPath: `url(#${clipId})`} : {})}
      >
        {children}
      </text>
    </g>
  );
};
