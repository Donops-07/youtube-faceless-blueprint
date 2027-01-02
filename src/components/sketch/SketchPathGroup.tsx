import React from 'react';
import {
  DRAW_DEFAULTS,
  computeSequentialStrokes,
  evolvePathFast,
  stageProgress,
} from '../../lib/drawEngine';
import type {SketchPathEntry} from '../../lib/roughPaths';

export interface SketchPathGroupProps {
  readonly strokePaths: readonly SketchPathEntry[];
  readonly fillPaths?: readonly SketchPathEntry[] | undefined;
  readonly progress: number;
  readonly fillProgress?: number | undefined;
  readonly fillOpacity?: number | undefined;
  readonly strokeOpacity?: number | undefined;
  readonly strokeColorOverride?: string | undefined;
  readonly strokeOverlap?: number | undefined;
  readonly fillOverlap?: number | undefined;
  readonly strokeLinecap?: 'round' | 'butt' | 'square' | undefined;
}

export const SketchPathGroup: React.FC<SketchPathGroupProps> = ({
  strokePaths,
  fillPaths,
  progress,
  fillProgress,
  fillOpacity = 1,
  strokeOpacity = 1,
  strokeColorOverride,
  strokeOverlap = DRAW_DEFAULTS.strokeOverlap,
  fillOverlap = 0.2,
  strokeLinecap = 'round',
}) => {
  const effectiveFillProgress =
    fillProgress !== undefined ? fillProgress : stageProgress(progress, 0.45, 1.0);

  const hasFill =
    fillPaths !== undefined && fillPaths.length > 0 && effectiveFillProgress > 0.001 && fillOpacity > 0.001;
  const hasStroke = strokePaths.length > 0 && progress > 0.001 && strokeOpacity > 0.001;

  if (!hasFill && !hasStroke) {
    return null;
  }

  const sequencedFills = hasFill
    ? computeSequentialStrokes(fillPaths, effectiveFillProgress, fillOverlap)
    : [];
  const sequencedStrokes = hasStroke
    ? computeSequentialStrokes(strokePaths, progress, strokeOverlap)
    : [];

  return (
    <g>
      {hasFill ? (
        <g opacity={fillOpacity}>
          {sequencedFills.map(({entry, progress: localP}) => {
            const ev = evolvePathFast(entry.d, localP);
            if (!ev.visible) {
              return null;
            }
            return (
              <path
                key={entry.key}
                d={entry.d}
                fill={entry.fill === 'none' ? 'none' : entry.fill}
                stroke={entry.stroke === 'none' ? 'none' : entry.stroke}
                strokeWidth={entry.strokeWidth}
                {...(ev.strokeDasharray !== 'none'
                  ? {strokeDasharray: ev.strokeDasharray, strokeDashoffset: ev.strokeDashoffset}
                  : {})}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}
        </g>
      ) : null}

      {hasStroke ? (
        <g opacity={strokeOpacity}>
          {sequencedStrokes.map(({entry, progress: localP}) => {
            const ev = evolvePathFast(entry.d, localP);
            if (!ev.visible) {
              return null;
            }
            const strokeColor =
              strokeColorOverride ?? (entry.stroke === 'none' ? 'none' : entry.stroke);
            return (
              <path
                key={entry.key}
                d={entry.d}
                fill={entry.fill === 'none' ? 'none' : entry.fill}
                stroke={strokeColor}
                strokeWidth={entry.strokeWidth}
                {...(ev.strokeDasharray !== 'none'
                  ? {strokeDasharray: ev.strokeDasharray, strokeDashoffset: ev.strokeDashoffset}
                  : {})}
                strokeLinecap={strokeLinecap}
                strokeLinejoin="round"
              />
            );
          })}
        </g>
      ) : null}
    </g>
  );
};
