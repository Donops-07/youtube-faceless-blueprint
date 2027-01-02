import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {getFillSweepClipPath, stageProgress} from '../lib/drawEngine';
import {buildBoilVariants, buildCurvedArrowData, buildRoughRectPaths} from '../lib/roughPaths';
import {DrawRect, DrawSvgText} from './sketch/SketchDrawSvg';
import {SketchPathGroup} from './sketch/SketchPathGroup';
import {SketchText} from './sketch/SketchText';

export interface SpoilageDilutionFlowProps {
  readonly activeFocus: 'spoilage' | 'dilution' | 'both';
  readonly revealProgress?: number;
  readonly leftDrawProgress?: number;
  readonly rightDrawProgress?: number;
  readonly compact?: boolean;
  readonly boilSeed?: BoilSeed;
  readonly style?: React.CSSProperties;
}

export const SpoilageDilutionFlow: React.FC<SpoilageDilutionFlowProps> = ({
  activeFocus,
  revealProgress = 1,
  leftDrawProgress,
  rightDrawProgress,
  compact = false,
  boilSeed = 1,
  style,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const leftP = Math.max(0, Math.min(1, leftDrawProgress ?? revealProgress));
  const rightP = Math.max(0, Math.min(1, rightDrawProgress ?? revealProgress));
  const leftOpacity = activeFocus === 'dilution' ? 0.36 : 1;
  const rightOpacity = activeFocus === 'spoilage' ? 0.36 : 1;

  // Left card phases
  const lOutlineP = stageProgress(leftP, 0, 0.62);
  const lBgP = stageProgress(leftP, 0.22, 0.58);
  const lHachureP = stageProgress(leftP, 0.36, 0.82);
  const lHeadP = stageProgress(leftP, 0.3, 0.72);
  const lBox1P = stageProgress(leftP, 0.42, 0.68);
  const lArrP = stageProgress(leftP, 0.55, 0.82);
  const lArrHeadP = stageProgress(leftP, 0.76, 0.92);
  const lBox2P = stageProgress(leftP, 0.72, 0.95);
  const lBodyP = stageProgress(leftP, 0.68, 1.0);
  const lBgClip = getFillSweepClipPath(lBgP, 'diag');
  const lBadgeClip = getFillSweepClipPath(stageProgress(lHeadP, 0, 0.7), 'ltr');

  // Right card phases
  const rOutlineP = stageProgress(rightP, 0, 0.62);
  const rBgP = stageProgress(rightP, 0.22, 0.58);
  const rHeadP = stageProgress(rightP, 0.3, 0.72);
  const rBox1P = stageProgress(rightP, 0.42, 0.68);
  const rArrP = stageProgress(rightP, 0.55, 0.82);
  const rArrHeadP = stageProgress(rightP, 0.76, 0.92);
  const rBox2P = stageProgress(rightP, 0.72, 0.95);
  const rBodyP = stageProgress(rightP, 0.68, 1.0);
  const rBgClip = getFillSweepClipPath(rBgP, 'diag');
  const rBadgeClip = getFillSweepClipPath(stageProgress(rHeadP, 0, 0.7), 'ltr');

  const sketches = useMemo(() => {
    const leftCard = buildBoilVariants((seed) =>
      buildRoughRectPaths({
        id: 'sd-left',
        x: 5,
        y: 5,
        width: 590,
        height: 410,
        stroke: colors.red,
        strokeWidth: 3.4,
        hachureFillColor: colors.redTint,
        seed,
      })
    );
    const rightCard = buildBoilVariants((seed) =>
      buildRoughRectPaths({
        id: 'sd-right',
        x: 5,
        y: 5,
        width: 590,
        height: 410,
        stroke: colors.orangePen,
        strokeWidth: 3.4,
        seed,
      })
    );
    const leftArrow = buildBoilVariants((seed) =>
      buildCurvedArrowData({
        id: 'sd-arr-l',
        spineD: 'M 122 58 Q 230 22 336 58',
        tipX: 336,
        tipY: 58,
        angleRad: 0.32,
        stroke: colors.red,
        strokeWidth: 3.6,
        seed,
      })
    );
    const rightArrow = buildBoilVariants((seed) =>
      buildCurvedArrowData({
        id: 'sd-arr-r',
        spineD: 'M 134 58 Q 230 96 336 58',
        tipX: 336,
        tipY: 58,
        angleRad: -0.35,
        stroke: colors.red,
        strokeWidth: 3.6,
        seed,
      })
    );
    return {leftCard, rightCard, leftArrow, rightArrow};
  }, [colors.red, colors.redTint, colors.orangePen]);

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: compact ? '1fr' : '1fr 1fr',
        gap: compact ? 24 : 36,
        ...style,
      }}
    >
      {/* Left: SPOILAGE */}
      <div
        style={{
          position: 'relative',
          borderRadius: 6,
          padding: compact ? '26px' : '34px 36px',
          opacity: leftP <= 0.001 ? 0 : leftOpacity,
          visibility: leftP <= 0.001 ? 'hidden' : 'visible',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {lBgP > 0.001 ? (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 5,
              backgroundColor: colors.cardBg,
              borderRadius: 4,
              pointerEvents: 'none',
              ...(lBgClip ? {clipPath: lBgClip} : {}),
            }}
          />
        ) : null}

        <svg
          width="100%"
          height="100%"
          viewBox="0 0 600 420"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
        >
          <SketchPathGroup
            strokePaths={sketches.leftCard[boilSeed].strokePaths}
            fillPaths={sketches.leftCard[boilSeed].fillPaths}
            progress={lOutlineP}
            fillProgress={lHachureP}
            fillOpacity={0.5}
          />
        </svg>

        <div style={{position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <span
            style={{
              fontFamily: fonts.hand,
              fontSize: 22,
              color: colors.red,
              border: `2.5px solid ${colors.red}`,
              backgroundColor: colors.paper,
              borderRadius: 6,
              padding: '2px 12px',
              visibility: stageProgress(lHeadP, 0, 0.7) <= 0.001 ? 'hidden' : 'visible',
              ...(lBadgeClip ? {clipPath: lBadgeClip} : {}),
            }}
          >
            <SketchText as="span" progress={stageProgress(lHeadP, 0.12, 0.8)} style={{display: 'inline-block'}}>
              ENEMY 01 · SPOILAGE
            </SketchText>
          </span>
          <SketchText as="span" progress={stageProgress(lHeadP, 0.35, 1.0)} style={{display: 'inline-block', fontFamily: fonts.hand, fontSize: 19, color: colors.inkMuted}}>
            DOOR CLOSES
          </SketchText>
        </div>

        <SketchText
          progress={stageProgress(lHeadP, 0.25, 1.0)}
          style={{
            position: 'relative',
            fontFamily: fonts.headline,
            fontSize: compact ? 52 : 64,
            fontWeight: 700,
            color: colors.ink,
            lineHeight: 1.02,
            ...TABULAR_NUMS,
          }}
        >
          Empty Seat = <span style={{color: colors.red}}>$0</span>
        </SketchText>

        <svg width="100%" viewBox="0 0 460 116" style={{display: 'block', position: 'relative'}} aria-hidden="true">
          <defs>
            <linearGradient id="sd-grad-l" gradientUnits="userSpaceOnUse" x1={120} y1={58} x2={340} y2={58}>
              <stop offset="0%" stopColor={colors.skyPen} />
              <stop offset="100%" stopColor={colors.red} />
            </linearGradient>
          </defs>
          <DrawRect x={14} y={24} width={98} height={68} rx={8} fill={colors.paper} stroke={colors.ink} strokeWidth={2.6} progress={lBox1P} />
          <DrawSvgText x={63} y={54} clipX={16} clipY={30} clipWidth={94} clipHeight={32} progress={stageProgress(lBox1P, 0.4, 1.0)} textAnchor="middle" fontFamily={fonts.hand} fontSize={18} fill={colors.skyPen}>
            SEAT
          </DrawSvgText>
          <DrawSvgText x={63} y={77} clipX={16} clipY={54} clipWidth={94} clipHeight={32} progress={stageProgress(lBox1P, 0.55, 1.0)} textAnchor="middle" fontFamily={fonts.hand} fontSize={19} fill={colors.ink}>
            UNSOLD
          </DrawSvgText>

          <SketchPathGroup
            strokePaths={sketches.leftArrow[boilSeed].shaftPaths}
            progress={lArrP}
            strokeColorOverride="url(#sd-grad-l)"
          />
          <SketchPathGroup
            strokePaths={sketches.leftArrow[boilSeed].headPaths}
            progress={lArrHeadP}
            strokeColorOverride={colors.red}
          />
          <DrawSvgText x={228} y={28} clipX={170} clipY={6} clipWidth={116} clipHeight={30} progress={lArrP} textAnchor="middle" fontFamily={fonts.hand} fontSize={17} fill={colors.inkMuted}>
            TAKEOFF
          </DrawSvgText>

          <DrawRect x={348} y={24} width={98} height={68} rx={8} fill={colors.redTint} stroke={colors.red} strokeWidth={2.6} progress={lBox2P} />
          <DrawSvgText x={397} y={68} clipX={352} clipY={32} clipWidth={90} clipHeight={50} progress={stageProgress(lBox2P, 0.4, 1.0)} textAnchor="middle" fontFamily={fonts.number} fontSize={32} fontWeight={700} fill={colors.red} style={TABULAR_NUMS}>
            $0
          </DrawSvgText>
        </svg>

        <SketchText progress={lBodyP} style={{position: 'relative', fontFamily: fonts.hand, fontSize: compact ? 23 : 26, color: colors.ink, lineHeight: 1.32}}>
          Once the jet bridge pulls back, an unsold seat expires forever — you can&apos;t sell it tomorrow.
        </SketchText>
      </div>

      {/* Right: DILUTION */}
      <div
        style={{
          position: 'relative',
          borderRadius: 6,
          padding: compact ? '26px' : '34px 36px',
          opacity: rightP <= 0.001 ? 0 : rightOpacity,
          visibility: rightP <= 0.001 ? 'hidden' : 'visible',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {rBgP > 0.001 ? (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 5,
              backgroundColor: colors.cardBg,
              borderRadius: 4,
              pointerEvents: 'none',
              ...(rBgClip ? {clipPath: rBgClip} : {}),
            }}
          />
        ) : null}

        <svg
          width="100%"
          height="100%"
          viewBox="0 0 600 420"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
        >
          <SketchPathGroup
            strokePaths={sketches.rightCard[boilSeed].strokePaths}
            progress={rOutlineP}
          />
        </svg>

        <div style={{position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <span
            style={{
              fontFamily: fonts.hand,
              fontSize: 22,
              color: colors.orangePen,
              border: `2.5px solid ${colors.orangePen}`,
              backgroundColor: colors.amberHighlight,
              borderRadius: 6,
              padding: '2px 12px',
              visibility: stageProgress(rHeadP, 0, 0.7) <= 0.001 ? 'hidden' : 'visible',
              ...(rBadgeClip ? {clipPath: rBadgeClip} : {}),
            }}
          >
            <SketchText as="span" progress={stageProgress(rHeadP, 0.12, 0.8)} style={{display: 'inline-block'}}>
              ENEMY 02 · DILUTION
            </SketchText>
          </span>
          <SketchText as="span" progress={stageProgress(rHeadP, 0.35, 1.0)} style={{display: 'inline-block', fontFamily: fonts.hand, fontSize: 19, color: colors.inkMuted}}>
            NO FARE CAPS
          </SketchText>
        </div>

        <SketchText
          progress={stageProgress(rHeadP, 0.25, 1.0)}
          style={{
            position: 'relative',
            fontFamily: fonts.headline,
            fontSize: compact ? 48 : 60,
            fontWeight: 700,
            color: colors.ink,
            lineHeight: 1.02,
            ...TABULAR_NUMS,
          }}
        >
          $140 vs $680 = <span style={{color: colors.red}}>-$540</span>
        </SketchText>

        <svg width="100%" viewBox="0 0 460 116" style={{display: 'block', position: 'relative'}} aria-hidden="true">
          <defs>
            <linearGradient id="sd-grad-r" gradientUnits="userSpaceOnUse" x1={130} y1={58} x2={340} y2={58}>
              <stop offset="0%" stopColor={colors.amber} />
              <stop offset="100%" stopColor={colors.red} />
            </linearGradient>
          </defs>
          <DrawRect x={14} y={24} width={114} height={68} rx={8} fill={colors.amberHighlight} stroke={colors.ink} strokeWidth={2.6} progress={rBox1P} />
          <DrawSvgText x={71} y={48} clipX={18} clipY={28} clipWidth={106} clipHeight={28} progress={stageProgress(rBox1P, 0.4, 1.0)} textAnchor="middle" fontFamily={fonts.hand} fontSize={16} fill={colors.ink}>
            WILL PAY
          </DrawSvgText>
          <DrawSvgText x={71} y={79} clipX={18} clipY={50} clipWidth={106} clipHeight={38} progress={stageProgress(rBox1P, 0.55, 1.0)} textAnchor="middle" fontFamily={fonts.number} fontSize={28} fontWeight={700} fill={colors.ink} style={TABULAR_NUMS}>
            $680
          </DrawSvgText>

          <SketchPathGroup
            strokePaths={sketches.rightArrow[boilSeed].shaftPaths}
            progress={rArrP}
            strokeColorOverride="url(#sd-grad-r)"
          />
          <SketchPathGroup
            strokePaths={sketches.rightArrow[boilSeed].headPaths}
            progress={rArrHeadP}
            strokeColorOverride={colors.red}
          />
          <DrawSvgText x={232} y={102} clipX={156} clipY={80} clipWidth={152} clipHeight={30} progress={rArrP} textAnchor="middle" fontFamily={fonts.hand} fontSize={17} fill={colors.ink}>
            BUYS AT $140
          </DrawSvgText>

          <DrawRect x={346} y={24} width={100} height={68} rx={8} fill={colors.redTint} stroke={colors.red} strokeWidth={2.6} progress={rBox2P} />
          <DrawSvgText x={396} y={68} clipX={350} clipY={34} clipWidth={92} clipHeight={46} progress={stageProgress(rBox2P, 0.4, 1.0)} textAnchor="middle" fontFamily={fonts.number} fontSize={26} fontWeight={700} fill={colors.red} style={TABULAR_NUMS}>
            -$540
          </DrawSvgText>
        </svg>

        <SketchText progress={rBodyP} style={{position: 'relative', fontFamily: fonts.hand, fontSize: compact ? 23 : 26, color: colors.ink, lineHeight: 1.32}}>
          If every seat stayed cheap, urgent buyers pay $140 instead of $680 — leaving $540 on the table.
        </SketchText>
      </div>
    </div>
  );
};
