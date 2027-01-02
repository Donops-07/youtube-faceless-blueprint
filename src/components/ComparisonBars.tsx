import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME, PAPER_BUCKET_COLORS, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {Y_MINUS_Q_DELTA_CENTS, formatCents, getBucketByCode} from '../data/flightMath';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {getFillSweepClipPath, stageProgress} from '../lib/drawEngine';
import {buildBoilVariants, buildRoughRectPaths} from '../lib/roughPaths';
import {SketchAnnotation} from './sketch/SketchAnnotation';
import {SketchCard} from './sketch/SketchCard';
import {DrawLine} from './sketch/SketchDrawSvg';
import {SketchPathGroup} from './sketch/SketchPathGroup';
import {SketchText} from './sketch/SketchText';

export interface ComparisonBarsProps {
  readonly barProgress?: number;
  readonly deltaBadgeProgress?: number;
  readonly drawProgress?: number; // 0..1
  readonly compact?: boolean;
  readonly boilSeed?: BoilSeed;
  readonly style?: React.CSSProperties;
}

const SeatMarks: React.FC<{
  readonly count: number;
  readonly visibleCount: number;
  readonly columns: number;
  readonly color: string;
  readonly size: number;
}> = ({count, visibleCount, columns, color, size}) => (
  <div style={{display: 'grid', gridTemplateColumns: `repeat(${columns}, ${size}px)`, gap: 5}}>
    {Array.from({length: count}).map((_, idx) => {
      const drawn = idx < visibleCount;
      return (
        <div
          key={idx}
          style={{
            width: size,
            height: size,
            borderRadius: 2,
            backgroundColor: drawn ? color : 'transparent',
            border: drawn ? '1.2px solid #1F2328' : '1.2px dashed rgba(31, 35, 40, 0.22)',
          }}
        />
      );
    })}
  </div>
);

export const ComparisonBars: React.FC<ComparisonBarsProps> = ({
  barProgress = 1,
  deltaBadgeProgress = 1,
  drawProgress = 1,
  compact = false,
  boilSeed = 1,
  style,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const bucketQ = getBucketByCode('Q');
  const bucketY = getBucketByCode('Y');
  const p = Math.max(0, Math.min(1, barProgress));
  const badgeP = Math.max(0, Math.min(1, deltaBadgeProgress));
  const dp = Math.max(0, Math.min(1, drawProgress));

  const borderP = stageProgress(dp, 0, 0.44);
  const bgSweepP = stageProgress(dp, 0.2, 0.54);
  const headerP = stageProgress(dp, 0.26, 0.6);
  const tracksP = stageProgress(dp, 0.34, 0.64);
  const labelsP = stageProgress(dp, 0.36, 0.72);
  const lineP = stageProgress(Math.max(p, dp * 0.4), 0, 1.0);

  const bgClip = getFillSweepClipPath(bgSweepP, 'diag');
  const trackClip = getFillSweepClipPath(tracksP, 'ltr');

  const maxRev = 750_000;
  const qPct = (bucketQ.revenueCents / maxRev) * 100 * p;
  const yPct = (bucketY.revenueCents / maxRev) * 100 * p;

  const frameBorder = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRectPaths({
          id: `cmp-frame-${compact ? 'c' : 'f'}`,
          x: 6,
          y: 6,
          width: (compact ? 940 : 1460) - 12,
          height: (compact ? 560 : 520) - 12,
          stroke: colors.ink,
          strokeWidth: 3.5,
          roughness: 1.3,
          seed,
        })
      ),
    [compact, colors.ink]
  );

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 6,
        padding: compact ? '28px 26px' : '40px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 24 : 30,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {bgSweepP > 0.001 ? (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 6,
            backgroundColor: colors.cardBg,
            borderRadius: 4,
            pointerEvents: 'none',
            ...(bgClip ? {clipPath: bgClip} : {}),
          }}
        />
      ) : null}

      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${compact ? 940 : 1460} ${compact ? 560 : 520}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        <SketchPathGroup
          strokePaths={frameBorder[boilSeed].strokePaths}
          progress={borderP}
        />
      </svg>

      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: compact ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: compact ? 'flex-start' : 'center',
          gap: 16,
        }}
      >
        <div>
          <SketchText progress={stageProgress(headerP, 0, 0.72)} style={{fontFamily: fonts.hand, fontSize: compact ? 21 : 24, letterSpacing: '0.08em', color: colors.skyPen}}>
            SIDE-BY-SIDE SHOCK REVEAL
          </SketchText>
          <SketchText progress={stageProgress(headerP, 0.18, 1.0)} style={{fontFamily: fonts.headline, fontSize: compact ? 44 : 58, fontWeight: 700, color: colors.ink, lineHeight: 1.04}}>
            45 Cheap Seats vs. 10 Last-Minute Seats
          </SketchText>
        </div>

        {badgeP > 0.001 ? (
          <SketchCard
            id="cmp-delta-badge"
            width={compact ? 236 : 276}
            height={compact ? 92 : 102}
            progress={badgeP}
            boilSeed={boilSeed}
            strokeColor={colors.green}
            strokeWidth={3}
            borderRadius={8}
            backgroundColor={colors.greenTint}
            responsive
            style={{
              transform: 'rotate(-2deg)',
              padding: compact ? '10px 18px' : '12px 24px',
            }}
            contentStyle={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <span style={{fontFamily: fonts.number, fontSize: compact ? 34 : 40, fontWeight: 700, color: colors.green, lineHeight: 1.05, whiteSpace: 'nowrap', ...TABULAR_NUMS}}>
              {formatCents(Y_MINUS_Q_DELTA_CENTS, {showSign: true, showDecimals: false})} MORE
            </span>
            <span style={{fontFamily: fonts.hand, fontSize: 18, color: colors.ink, letterSpacing: '0.06em', whiteSpace: 'nowrap'}}>
              FROM 35 FEWER SEATS
            </span>
          </SketchCard>
        ) : null}
      </div>

      <div style={{position: 'relative', display: 'flex', flexDirection: 'column', gap: compact ? 24 : 30}}>
        {/* Bucket Q */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16}}>
            <SketchText progress={stageProgress(labelsP, 0, 0.78)} style={{display: 'flex', alignItems: 'center', gap: 14}}>
              <span
                style={{
                  fontFamily: fonts.hand,
                  fontSize: compact ? 23 : 26,
                  color: colors.paper,
                  backgroundColor: PAPER_BUCKET_COLORS.Q,
                  border: `2px solid ${colors.ink}`,
                  borderRadius: 6,
                  padding: '2px 12px',
                }}
              >
                BUCKET Q
              </span>
              <span style={{fontFamily: fonts.hand, fontSize: compact ? 25 : 29, color: colors.ink, ...TABULAR_NUMS}}>
                45 seats × $140
              </span>
            </SketchText>
            <SketchText as="span" progress={stageProgress(labelsP, 0.3, 1.0)} style={{display: 'inline-block', fontFamily: fonts.number, fontSize: compact ? 36 : 44, fontWeight: 700, color: PAPER_BUCKET_COLORS.Q, ...TABULAR_NUMS}}>
              {formatCents(Math.round(bucketQ.revenueCents * p), {showDecimals: false})}
            </SketchText>
          </div>

          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <div
              style={{
                flex: 1,
                height: compact ? 42 : 54,
                backgroundColor: colors.paper,
                border: `2.5px solid ${colors.ink}`,
                borderRadius: 6,
                overflow: 'hidden',
                visibility: tracksP <= 0.001 ? 'hidden' : 'visible',
                ...(trackClip ? {clipPath: trackClip} : {}),
              }}
            >
              <div style={{width: `${qPct.toFixed(2)}%`, height: '100%', backgroundColor: PAPER_BUCKET_COLORS.Q, opacity: 0.88}} />
            </div>
            {!compact ? <SeatMarks count={45} visibleCount={Math.round(45 * p)} columns={15} color={PAPER_BUCKET_COLORS.Q} size={11} /> : null}
          </div>
        </div>

        {/* Bucket Y */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16}}>
            <SketchText progress={stageProgress(labelsP, 0.18, 0.92)} style={{display: 'flex', alignItems: 'center', gap: 14}}>
              <span
                style={{
                  fontFamily: fonts.hand,
                  fontSize: compact ? 23 : 26,
                  color: colors.ink,
                  backgroundColor: PAPER_BUCKET_COLORS.Y,
                  border: `2px solid ${colors.ink}`,
                  borderRadius: 6,
                  padding: '2px 12px',
                }}
              >
                BUCKET Y
              </span>
              <span style={{fontFamily: fonts.hand, fontSize: compact ? 25 : 29, color: colors.ink, ...TABULAR_NUMS}}>
                10 seats × $680
              </span>
            </SketchText>
            <SketchText as="span" progress={stageProgress(labelsP, 0.42, 1.0)} style={{display: 'inline-block', fontFamily: fonts.number, fontSize: compact ? 36 : 44, fontWeight: 700, color: colors.orangePen, ...TABULAR_NUMS}}>
              {formatCents(Math.round(bucketY.revenueCents * p), {showDecimals: false})}
            </SketchText>
          </div>

          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <div
              style={{
                flex: 1,
                height: compact ? 42 : 54,
                backgroundColor: colors.paper,
                border: `2.5px solid ${colors.ink}`,
                borderRadius: 6,
                overflow: 'hidden',
                visibility: tracksP <= 0.001 ? 'hidden' : 'visible',
                ...(trackClip ? {clipPath: trackClip} : {}),
              }}
            >
              <div style={{width: `${yPct.toFixed(2)}%`, height: '100%', backgroundColor: PAPER_BUCKET_COLORS.Y, opacity: 0.9}} />
            </div>
            {!compact ? <SeatMarks count={10} visibleCount={Math.round(10 * p)} columns={15} color={PAPER_BUCKET_COLORS.Y} size={11} /> : null}
          </div>
        </div>
      </div>

      <svg width="100%" height="14" viewBox="0 0 1000 14" preserveAspectRatio="none" aria-hidden="true" style={{position: 'relative'}}>
        <defs>
          <linearGradient id="cmp-paper-line" gradientUnits="userSpaceOnUse" x1={0} y1={7} x2={1000} y2={7}>
            <stop offset="0%" stopColor={colors.skyPen} />
            <stop offset="50%" stopColor={colors.amber} />
            <stop offset="100%" stopColor={colors.green} />
          </linearGradient>
        </defs>
        <SketchAnnotation
          id="cmp-hl-bar"
          variant="underline"
          x={10}
          y={2}
          width={980}
          height={8}
          color={colors.amber}
          opacity={0.45}
          progress={p}
          boilSeed={boilSeed}
          strokeWidth={8}
        />
        <DrawLine x1={0} y1={7} x2={1000} y2={7} stroke="url(#cmp-paper-line)" strokeWidth={2.5} strokeDasharray="10 6" progress={lineP} />
      </svg>
    </div>
  );
};
