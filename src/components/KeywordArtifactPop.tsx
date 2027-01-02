import React, {useMemo} from 'react';
import {interpolate} from 'remotion';
import {CLAMP, DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {drawProgress, getFillSweepClipPath, stageProgress} from '../lib/drawEngine';
import {getBoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughRoundedRectPaths} from '../lib/roughPaths';
import {DrawCircle, DrawLine, DrawPath, DrawPolygon, DrawRect, DrawSvgText} from './sketch/SketchDrawSvg';
import {SketchPathGroup} from './sketch/SketchPathGroup';
import {SketchText} from './sketch/SketchText';

export type KeywordArtifactIcon =
  | 'fuel'
  | 'calculator'
  | 'hourglass'
  | 'leak'
  | 'padlock'
  | 'warning'
  | 'star'
  | 'checkout';

export interface KeywordArtifactPopProps {
  readonly frame: number;
  readonly triggerFrame: number;
  readonly durationInFrames?: number;
  readonly fps: number;
  readonly icon: KeywordArtifactIcon;
  readonly label: string;
  readonly subtitle: string;
  readonly accentColor: string;
  readonly bgTint: string;
}

const MiniSketchIcon: React.FC<{
  readonly icon: KeywordArtifactIcon;
  readonly color: string;
  readonly progress: number;
}> = ({icon, color, progress}) => {
  const {colors} = DRAWN_AIRPLANE_THEME;
  const p = progress;
  const p1 = stageProgress(p, 0, 0.72);
  const p2 = stageProgress(p, 0.25, 0.92);
  const p3 = stageProgress(p, 0.45, 1.0);

  return (
    <svg width={44} height={44} viewBox="0 0 48 48" aria-hidden="true" style={{flexShrink: 0}}>
      {icon === 'fuel' ? (
        <g>
          <DrawRect x={10} y={10} width={22} height={30} rx={3} fill="#FEE2E2" stroke={colors.ink} strokeWidth={2.8} progress={p1} />
          <DrawRect x={14} y={15} width={14} height={9} rx={2} fill="#FFFFFF" stroke={colors.ink} strokeWidth={2.2} progress={p2} />
          <DrawPath d="M 32 16 L 38 19 L 38 34 C 38 38 32 38 32 34" fill="none" stroke={colors.ink} strokeWidth={2.8} progress={p2} />
          <DrawLine x1={6} y1={40} x2={36} y2={40} stroke={colors.ink} strokeWidth={2.8} progress={p3} />
        </g>
      ) : icon === 'calculator' ? (
        <g>
          <DrawRect x={9} y={6} width={30} height={36} rx={4} fill="#FEF3C7" stroke={colors.ink} strokeWidth={2.6} progress={p1} />
          <DrawRect x={14} y={11} width={20} height={9} rx={2} fill="#FFFFFF" stroke={colors.ink} strokeWidth={2.2} progress={p2} />
          {[15, 24, 33].map((cx, ci) =>
            [26, 34].map((cy, ri) => (
              <DrawCircle
                key={`${cx}-${cy}`}
                cx={cx}
                cy={cy}
                r={2}
                fill={colors.ink}
                progress={stageProgress(p3, (ci * 2 + ri) * 0.12, 1.0)}
              />
            ))
          )}
        </g>
      ) : icon === 'hourglass' ? (
        <g>
          <DrawLine x1={12} y1={8} x2={36} y2={8} stroke={colors.ink} strokeWidth={2.8} progress={p1} />
          <DrawLine x1={12} y1={40} x2={36} y2={40} stroke={colors.ink} strokeWidth={2.8} progress={p1} />
          <DrawPath d="M 14 8 L 24 24 L 14 40" fill="none" stroke={colors.ink} strokeWidth={2.8} progress={p2} />
          <DrawPath d="M 34 8 L 24 24 L 34 40" fill="none" stroke={colors.ink} strokeWidth={2.8} progress={p2} />
          <DrawPolygon points="18,38 30,38 24,29" fill="#FCA5A5" bbox={{x: 18, y: 29, w: 12, h: 9}} fillDirection="btt" progress={p3} />
        </g>
      ) : icon === 'leak' ? (
        <g>
          <DrawCircle cx={24} cy={14} r={7} fill="#FEF3C7" stroke={colors.ink} strokeWidth={2.6} progress={p1} />
          <DrawSvgText x={24} y={18} clipX={16} clipY={6} clipWidth={16} clipHeight={16} progress={p2} textAnchor="middle" fontSize={12} fontWeight={700} fill={colors.ink}>
            $
          </DrawSvgText>
          <DrawPath d="M 24 24 C 31 32 31 40 24 40 C 17 40 17 32 24 24 Z" fill={color} stroke={colors.ink} strokeWidth={2.4} bbox={{x: 17, y: 24, w: 14, h: 16}} fillDirection="ttb" progress={p3} />
        </g>
      ) : icon === 'padlock' ? (
        <g>
          <DrawPath d="M 15 21 L 15 15 C 15 9 33 9 33 15 L 33 21" fill="none" stroke={colors.ink} strokeWidth={2.8} progress={p1} />
          <DrawRect x={11} y={21} width={26} height={20} rx={4} fill="#FEE2E2" stroke={colors.ink} strokeWidth={2.8} progress={p2} />
          <DrawCircle cx={24} cy={30} r={3} fill={colors.ink} progress={p3} />
        </g>
      ) : icon === 'warning' ? (
        <g>
          <DrawPolygon points="24,6 44,40 4,40" fill="#FEE2E2" stroke={colors.ink} strokeWidth={2.8} bbox={{x: 4, y: 6, w: 40, h: 34}} fillDirection="btt" progress={p1} />
          <DrawLine x1={24} y1={18} x2={24} y2={29} stroke={colors.red} strokeWidth={4} progress={p2} />
          <DrawCircle cx={24} cy={35} r={2.2} fill={colors.red} progress={p3} />
        </g>
      ) : icon === 'star' ? (
        <DrawPath
          d="M 24 5 L 29.5 17.5 L 43 19 L 33 28 L 35.8 41.5 L 24 34.5 L 12.2 41.5 L 15 28 L 5 19 L 18.5 17.5 Z"
          fill={colors.green}
          stroke={colors.ink}
          strokeWidth={2.6}
          strokeLinejoin="round"
          bbox={{x: 5, y: 5, w: 38, h: 37}}
          fillDirection="diag"
          progress={p}
        />
      ) : (
        <g>
          <DrawRect x={6} y={14} width={36} height={24} rx={4} fill="#E0F2FE" stroke={colors.ink} strokeWidth={2.6} progress={p1} />
          <DrawLine x1={6} y1={22} x2={42} y2={22} stroke={colors.ink} strokeWidth={4} progress={p2} />
          <DrawSvgText x={24} y={33} clipX={10} clipY={22} clipWidth={28} clipHeight={14} progress={p3} textAnchor="middle" fontSize={11} fontWeight={700} fill={colors.skyPen}>
            0%
          </DrawSvgText>
        </g>
      )}
    </svg>
  );
};

export const KeywordArtifactPop: React.FC<KeywordArtifactPopProps> = ({
  frame,
  triggerFrame,
  durationInFrames = 84,
  icon,
  label,
  subtitle,
  accentColor,
  bgTint,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const endFrame = triggerFrame + durationInFrames;

  const borderVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRoundedRectPaths({
          id: `kap-${icon}-${label}`,
          x: 3,
          y: 3,
          width: 334,
          height: 62,
          rx: 10,
          stroke: accentColor,
          strokeWidth: 2.8,
          roughness: 1.0,
          bowing: 0.85,
          seed,
        })
      ),
    [icon, label, accentColor]
  );

  if (frame < triggerFrame || frame > endFrame) {
    return null;
  }

  const boilSeed = getBoilSeed(frame);
  const enterP = drawProgress(frame, triggerFrame, 15);
  const exitP = interpolate(frame, [endFrame - 10, endFrame], [1, 0], CLAMP);

  const borderP = stageProgress(enterP, 0, 0.52);
  const fillP = stageProgress(enterP, 0.2, 0.65);
  const iconP = stageProgress(enterP, 0.22, 0.85);
  const textP = stageProgress(enterP, 0.44, 1.0);
  const tapeP = stageProgress(enterP, 0.48, 0.88);

  const bgClip = getFillSweepClipPath(fillP, 'ltr');
  const tapeClip = getFillSweepClipPath(tapeP, 'ltr');
  const exitClip = exitP < 0.999 ? `inset(-24% -4% -8% ${((1 - exitP) * 104).toFixed(1)}%)` : undefined;

  return (
    <div
      style={{
        position: 'absolute',
        left: 84,
        bottom: 16,
        zIndex: 12,
        transform: 'rotate(-1deg)',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 14,
        padding: '8px 20px 8px 12px',
        pointerEvents: 'none',
        ...(exitClip ? {clipPath: exitClip} : {}),
      }}
    >
      {/* Swept tinted card backing */}
      {fillP > 0.001 ? (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 3,
            backgroundColor: bgTint,
            borderRadius: 9,
            pointerEvents: 'none',
            ...(bgClip ? {clipPath: bgClip} : {}),
          }}
        />
      ) : null}

      {/* Hand-drawn RoughJS badge outline */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 340 68"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible'}}
      >
        <SketchPathGroup
          strokePaths={borderVariants[boilSeed].strokePaths}
          progress={borderP}
        />
      </svg>

      {tapeP > 0.001 ? (
        <div
          style={{
            position: 'absolute',
            top: -8,
            left: '50%',
            width: 60,
            height: 12,
            backgroundColor: 'rgba(245, 232, 188, 0.85)',
            border: '1px solid rgba(31,35,40,0.2)',
            transform: 'translateX(-50%) rotate(2deg)',
            ...(tapeClip ? {clipPath: tapeClip} : {}),
          }}
        />
      ) : null}

      <div style={{position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center'}}>
        <MiniSketchIcon icon={icon} color={accentColor} progress={iconP} />
      </div>
      <div style={{position: 'relative', zIndex: 1}}>
        <SketchText
          progress={stageProgress(textP, 0, 0.78)}
          style={{
            fontFamily: fonts.number,
            fontSize: 20,
            fontWeight: 700,
            color: accentColor,
            lineHeight: 1.05,
            ...TABULAR_NUMS,
          }}
        >
          {label}
        </SketchText>
        <SketchText
          progress={stageProgress(textP, 0.22, 1.0)}
          style={{fontFamily: fonts.hand, fontSize: 19, color: colors.ink, lineHeight: 1.1}}
        >
          {subtitle}
        </SketchText>
      </div>
    </div>
  );
};
