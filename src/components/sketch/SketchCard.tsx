import React, {useMemo} from 'react';
import {
  computeOutlineFillPhases,
  getFillSweepClipPath,
  getInkWriteClipPath,
  stageProgress,
  type FillSweepDirection,
} from '../../lib/drawEngine';
import type {BoilSeed} from '../../lib/drawnLogicAnimation';
import {
  buildBoilVariants,
  buildRoughRectPaths,
  buildRoughRoundedRectPaths,
} from '../../lib/roughPaths';
import {SketchPathGroup} from './SketchPathGroup';

export interface SketchCardProps {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly progress: number;
  readonly boilSeed: BoilSeed;
  readonly strokeColor: string;
  readonly strokeWidth?: number | undefined;
  readonly roughness?: number | undefined;
  readonly bowing?: number | undefined;
  readonly borderRadius?: number | undefined;
  readonly backgroundColor?: string | undefined;
  readonly hachureFillColor?: string | undefined;
  readonly hachureOpacity?: number | undefined;
  readonly fillDirection?: FillSweepDirection | undefined;
  readonly showTape?: boolean | undefined;
  readonly tapeRotate?: number | undefined;
  readonly responsive?: boolean | undefined;
  readonly style?: React.CSSProperties | undefined;
  readonly contentStyle?: React.CSSProperties | undefined;
  readonly children: React.ReactNode | ((contentProgress: number) => React.ReactNode);
}

export const SketchCard: React.FC<SketchCardProps> = ({
  id,
  width,
  height,
  progress,
  boilSeed,
  strokeColor,
  strokeWidth = 3.6,
  roughness = 1.15,
  bowing = 1.0,
  borderRadius = 0,
  backgroundColor,
  hachureFillColor,
  hachureOpacity = 0.65,
  fillDirection = 'diag',
  showTape = false,
  tapeRotate = -2,
  responsive = false,
  style,
  contentStyle,
  children,
}) => {
  const pad = Math.max(4, Math.ceil(strokeWidth));
  const innerW = Math.max(4, width - pad * 2);
  const innerH = Math.max(4, height - pad * 2);

  const variants = useMemo(
    () =>
      buildBoilVariants((seed) => {
        const common = {
          id,
          x: pad,
          y: pad,
          width: innerW,
          height: innerH,
          stroke: strokeColor,
          strokeWidth,
          roughness,
          bowing,
          ...(hachureFillColor ? {hachureFillColor} : {}),
          seed,
        };
        return borderRadius > 0
          ? buildRoughRoundedRectPaths({...common, rx: borderRadius})
          : buildRoughRectPaths(common);
      }),
    [id, pad, innerW, innerH, strokeColor, strokeWidth, roughness, bowing, hachureFillColor, borderRadius]
  );

  const phases = computeOutlineFillPhases(progress, {
    outlineEnd: 0.6,
    fillStart: 0.38,
    fillEnd: 0.82,
    contentStart: 0.46,
    contentEnd: 1.0,
  });
  const hachureProgress = stageProgress(progress, 0.42, 0.88);
  const tapeProgress = stageProgress(progress, 0.52, 0.9);
  const bgClip = getFillSweepClipPath(phases.fill, fillDirection);
  const contentClip =
    typeof children === 'function' ? undefined : getInkWriteClipPath(phases.content, 4);
  const tapeClip = showTape ? getFillSweepClipPath(tapeProgress, 'ltr') : undefined;

  const isRenderFn = typeof children === 'function';

  return (
    <div
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {/* Background marker-sweep fill strictly behind border & content */}
      {backgroundColor && phases.fill > 0.001 ? (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: pad,
            backgroundColor,
            borderRadius: borderRadius > 0 ? borderRadius : 4,
            pointerEvents: 'none',
            ...(bgClip ? {clipPath: bgClip} : {}),
          }}
        />
      ) : null}

      {/* Hand-drawn RoughJS border & optional hachure scribble */}
      <svg
        width={responsive ? '100%' : width}
        height={responsive ? '100%' : height}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio={responsive ? 'none' : undefined}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          overflow: 'visible',
        }}
      >
        <SketchPathGroup
          strokePaths={variants[boilSeed].strokePaths}
          fillPaths={variants[boilSeed].fillPaths}
          progress={phases.outline}
          fillProgress={hachureProgress}
          fillOpacity={hachureOpacity}
        />
      </svg>

      {/* Optional masking tape strip */}
      {showTape && tapeProgress > 0.001 ? (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: -13,
            left: '50%',
            width: Math.min(146, Math.max(60, width * 0.24)),
            height: 24,
            backgroundColor: 'rgba(245, 232, 188, 0.88)',
            border: '1.5px solid rgba(31, 35, 40, 0.22)',
            borderRadius: 2,
            transform: `translateX(-50%) rotate(${tapeRotate}deg)`,
            pointerEvents: 'none',
            zIndex: 3,
            ...(tapeClip ? {clipPath: tapeClip} : {}),
          }}
        />
      ) : null}

      {/* Card inner content */}
      {isRenderFn ? (
        <div style={{position: 'relative', zIndex: 1, ...contentStyle}}>
          {children(phases.content)}
        </div>
      ) : (
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            visibility: phases.content <= 0.001 ? 'hidden' : 'visible',
            ...(contentClip ? {clipPath: contentClip} : {}),
            ...contentStyle,
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
};
