import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildCurvedArrowData, buildRoughRectPaths} from '../lib/roughPaths';

export interface SpoilageDilutionFlowProps {
  readonly activeFocus: 'spoilage' | 'dilution' | 'both';
  readonly revealProgress?: number;
  readonly compact?: boolean;
  readonly boilSeed?: BoilSeed;
  readonly style?: React.CSSProperties;
}

export const SpoilageDilutionFlow: React.FC<SpoilageDilutionFlowProps> = ({
  activeFocus,
  revealProgress = 1,
  compact = false,
  boilSeed = 1,
  style,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const clamped = Math.max(0, Math.min(1, revealProgress));
  const leftOpacity = activeFocus === 'dilution' ? 0.36 : 1;
  const rightOpacity = activeFocus === 'spoilage' ? 0.36 : 1;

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
        opacity: clamped,
        transform: `translateY(${((1 - clamped) * 20).toFixed(2)}px)`,
        ...style,
      }}
    >
      {/* Left: SPOILAGE */}
      <div
        style={{
          position: 'relative',
          backgroundColor: colors.cardBg,
          borderRadius: 6,
          padding: compact ? '26px' : '34px 36px',
          opacity: leftOpacity,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 600 420"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
        >
          {sketches.leftCard[boilSeed].fillPaths.map((p) => (
            <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} opacity={0.5} />
          ))}
          {sketches.leftCard[boilSeed].strokePaths.map((p) => (
            <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" />
          ))}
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
            }}
          >
            ENEMY 01 · SPOILAGE
          </span>
          <span style={{fontFamily: fonts.hand, fontSize: 19, color: colors.inkMuted}}>DOOR CLOSES</span>
        </div>

        <div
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
        </div>

        <svg width="100%" viewBox="0 0 460 116" style={{display: 'block', position: 'relative'}} aria-hidden="true">
          <defs>
            <linearGradient id="sd-grad-l" gradientUnits="userSpaceOnUse" x1={120} y1={58} x2={340} y2={58}>
              <stop offset="0%" stopColor={colors.skyPen} />
              <stop offset="100%" stopColor={colors.red} />
            </linearGradient>
          </defs>
          <rect x={14} y={24} width={98} height={68} rx={8} fill={colors.paper} stroke={colors.ink} strokeWidth={2.6} />
          <text x={63} y={54} textAnchor="middle" fontFamily={fonts.hand} fontSize={18} fill={colors.skyPen}>
            SEAT
          </text>
          <text x={63} y={77} textAnchor="middle" fontFamily={fonts.hand} fontSize={19} fill={colors.ink}>
            UNSOLD
          </text>

          {sketches.leftArrow[boilSeed].shaftPaths.map((p) => (
            <path key={p.key} d={p.d} fill="none" stroke="url(#sd-grad-l)" strokeWidth={p.strokeWidth} strokeLinecap="round" />
          ))}
          {sketches.leftArrow[boilSeed].headPaths.map((p) => (
            <path key={p.key} d={p.d} fill="none" stroke={colors.red} strokeWidth={p.strokeWidth} strokeLinecap="round" />
          ))}
          <text x={228} y={28} textAnchor="middle" fontFamily={fonts.hand} fontSize={17} fill={colors.inkMuted}>
            TAKEOFF
          </text>

          <rect x={348} y={24} width={98} height={68} rx={8} fill={colors.redTint} stroke={colors.red} strokeWidth={2.6} />
          <text x={397} y={68} textAnchor="middle" fontFamily={fonts.number} fontSize={32} fontWeight={700} fill={colors.red} style={TABULAR_NUMS}>
            $0
          </text>
        </svg>

        <div style={{position: 'relative', fontFamily: fonts.hand, fontSize: compact ? 23 : 26, color: colors.ink, lineHeight: 1.32}}>
          Once the jet bridge pulls back, an unsold seat expires forever — you can&apos;t sell it tomorrow.
        </div>
      </div>

      {/* Right: DILUTION */}
      <div
        style={{
          position: 'relative',
          backgroundColor: colors.cardBg,
          borderRadius: 6,
          padding: compact ? '26px' : '34px 36px',
          opacity: rightOpacity,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 600 420"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
        >
          {sketches.rightCard[boilSeed].strokePaths.map((p) => (
            <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" />
          ))}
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
            }}
          >
            ENEMY 02 · DILUTION
          </span>
          <span style={{fontFamily: fonts.hand, fontSize: 19, color: colors.inkMuted}}>NO FARE CAPS</span>
        </div>

        <div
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
        </div>

        <svg width="100%" viewBox="0 0 460 116" style={{display: 'block', position: 'relative'}} aria-hidden="true">
          <defs>
            <linearGradient id="sd-grad-r" gradientUnits="userSpaceOnUse" x1={130} y1={58} x2={340} y2={58}>
              <stop offset="0%" stopColor={colors.amber} />
              <stop offset="100%" stopColor={colors.red} />
            </linearGradient>
          </defs>
          <rect x={14} y={24} width={114} height={68} rx={8} fill={colors.amberHighlight} stroke={colors.ink} strokeWidth={2.6} />
          <text x={71} y={48} textAnchor="middle" fontFamily={fonts.hand} fontSize={16} fill={colors.ink}>
            WILL PAY
          </text>
          <text x={71} y={79} textAnchor="middle" fontFamily={fonts.number} fontSize={28} fontWeight={700} fill={colors.ink} style={TABULAR_NUMS}>
            $680
          </text>

          {sketches.rightArrow[boilSeed].shaftPaths.map((p) => (
            <path key={p.key} d={p.d} fill="none" stroke="url(#sd-grad-r)" strokeWidth={p.strokeWidth} strokeLinecap="round" />
          ))}
          {sketches.rightArrow[boilSeed].headPaths.map((p) => (
            <path key={p.key} d={p.d} fill="none" stroke={colors.red} strokeWidth={p.strokeWidth} strokeLinecap="round" />
          ))}
          <text x={232} y={102} textAnchor="middle" fontFamily={fonts.hand} fontSize={17} fill={colors.ink}>
            BUYS AT $140
          </text>

          <rect x={346} y={24} width={100} height={68} rx={8} fill={colors.redTint} stroke={colors.red} strokeWidth={2.6} />
          <text x={396} y={68} textAnchor="middle" fontFamily={fonts.number} fontSize={26} fontWeight={700} fill={colors.red} style={TABULAR_NUMS}>
            -$540
          </text>
        </svg>

        <div style={{position: 'relative', fontFamily: fonts.hand, fontSize: compact ? 23 : 26, color: colors.ink, lineHeight: 1.32}}>
          If every seat stayed cheap, urgent buyers pay $140 instead of $680 — leaving $540 on the table.
        </div>
      </div>
    </div>
  );
};
