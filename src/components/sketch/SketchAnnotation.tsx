import React, {useMemo} from 'react';
import {SKETCH_THEME} from '../../config/sketchTheme';
import {computeSequentialStrokes, evolvePathFast} from '../../lib/drawEngine';
import type {BoilSeed} from '../../lib/drawnLogicAnimation';
import {
  buildBoilVariants,
  buildRoughCheckmarkPaths,
  buildRoughEllipsePaths,
  buildRoughHighlighterPath,
  buildRoughRectPaths,
  buildRoughStrikeXPaths,
  type SketchPathEntry,
} from '../../lib/roughPaths';

export type SketchAnnotationVariant =
  | 'underline'
  | 'circle'
  | 'highlight'
  | 'box'
  | 'strike-x'
  | 'checkmark';

export interface SketchAnnotationProps {
  readonly id: string;
  readonly variant: SketchAnnotationVariant;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly color: string;
  readonly progress: number;
  readonly boilSeed: BoilSeed;
  readonly strokeWidth?: number;
  readonly opacity?: number;
}

export const SketchAnnotation: React.FC<SketchAnnotationProps> = ({
  id,
  variant,
  x,
  y,
  width,
  height,
  color,
  progress,
  boilSeed,
  strokeWidth,
  opacity = 1,
}) => {
  const variants = useMemo((): Record<BoilSeed, readonly SketchPathEntry[]> => {
    return buildBoilVariants((seed) => {
      switch (variant) {
        case 'underline':
          return buildRoughHighlighterPath({
            id,
            x1: x,
            y1: y + height * 0.6,
            x2: x + width,
            y2: y + height * 0.55,
            stroke: color,
            strokeWidth: strokeWidth ?? Math.max(8, height),
            seed,
          });
        case 'highlight':
          return buildRoughHighlighterPath({
            id,
            x1: x,
            y1: y + height * 0.52,
            x2: x + width,
            y2: y + height * 0.48,
            stroke: color,
            strokeWidth: strokeWidth ?? height,
            seed,
          });
        case 'circle':
          return buildRoughEllipsePaths({
            id,
            cx: x + width / 2,
            cy: y + height / 2,
            width,
            height,
            stroke: color,
            strokeWidth: strokeWidth ?? SKETCH_THEME.rough.strokeWidth,
            roughness: 1.5,
            bowing: 1.25,
            seed,
          });
        case 'box':
          return buildRoughRectPaths({
            id,
            x,
            y,
            width,
            height,
            stroke: color,
            strokeWidth: strokeWidth ?? SKETCH_THEME.rough.strokeWidth,
            seed,
          }).strokePaths;
        case 'strike-x':
          return buildRoughStrikeXPaths({
            id,
            x,
            y,
            width,
            height,
            stroke: color,
            strokeWidth: strokeWidth ?? 4,
            seed,
          });
        case 'checkmark':
          return buildRoughCheckmarkPaths({
            id,
            x,
            y,
            size: Math.min(width, height),
            stroke: color,
            strokeWidth: strokeWidth ?? 5.5,
            seed,
          });
      }
    });
  }, [id, variant, x, y, width, height, color, strokeWidth]);

  if (progress <= 0.001) {
    return null;
  }

  const paths = variants[boilSeed];
  const isMarker = variant === 'highlight' || variant === 'underline';
  const sequenced = computeSequentialStrokes(paths, progress, 0.12);

  return (
    <g opacity={opacity}>
      {sequenced.map(({entry, progress: localP}) => {
        const evolved = evolvePathFast(entry.d, localP);
        if (!evolved.visible) {
          return null;
        }
        return (
          <path
            key={entry.key}
            d={entry.d}
            fill="none"
            stroke={entry.stroke}
            strokeWidth={entry.strokeWidth}
            {...(evolved.strokeDasharray !== 'none'
              ? {
                  strokeDasharray: evolved.strokeDasharray,
                  strokeDashoffset: evolved.strokeDashoffset,
                }
              : {})}
            strokeLinecap={isMarker ? 'butt' : 'round'}
            strokeLinejoin="round"
          />
        );
      })}
    </g>
  );
};
