import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {
  AVG_COST_PER_SEAT_CENTS,
  FIXED_COST_CENTS,
  FIXED_COST_ITEMS,
  formatCents,
} from '../data/flightMath';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {getFillSweepClipPath, stageProgress} from '../lib/drawEngine';
import {buildBoilVariants, buildRoughRectPaths} from '../lib/roughPaths';
import {SketchAnnotation} from './sketch/SketchAnnotation';
import {DrawLine} from './sketch/SketchDrawSvg';
import {SketchPathGroup} from './sketch/SketchPathGroup';
import {SketchText} from './sketch/SketchText';

export interface FlightReceiptProps {
  readonly revealCount?: number; // 0..5
  readonly showTotal?: boolean;
  readonly showPerSeat?: boolean;
  readonly drawProgress?: number; // 0..1
  readonly totalProgress?: number; // 0..1
  readonly perSeatProgress?: number; // 0..1
  readonly compact?: boolean;
  readonly boilSeed?: BoilSeed;
  readonly style?: React.CSSProperties;
}

export const FlightReceipt: React.FC<FlightReceiptProps> = ({
  revealCount = 5,
  showTotal = true,
  showPerSeat = false,
  drawProgress = 1,
  totalProgress,
  perSeatProgress,
  compact = false,
  boilSeed = 1,
  style,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const clamped = Math.max(0, Math.min(FIXED_COST_ITEMS.length, revealCount));
  const effectiveTotalP = totalProgress !== undefined ? totalProgress : showTotal ? 1 : 0;
  const effectivePerSeatP = perSeatProgress !== undefined ? perSeatProgress : showPerSeat ? 1 : 0;

  const outlineP = stageProgress(drawProgress, 0, 0.56);
  const bgSweepP = stageProgress(drawProgress, 0.24, 0.62);
  const headerP = stageProgress(drawProgress, 0.34, 0.85);
  const dividerP = stageProgress(drawProgress, 0.38, 0.86);
  const stampP = stageProgress(drawProgress, 0.5, 0.96);

  const bgClip = getFillSweepClipPath(bgSweepP, 'diag');
  const stampClip = getFillSweepClipPath(stampP, 'ltr');
  const perSeatClip = getFillSweepClipPath(stageProgress(effectivePerSeatP, 0, 0.65), 'ltr');

  const borderVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRectPaths({
          id: `receipt-card-${compact ? 'c' : 'f'}`,
          x: 6,
          y: 6,
          width: compact ? 648 : 888,
          height: compact ? 528 : 628,
          stroke: colors.ink,
          strokeWidth: 3.5,
          roughness: 1.35,
          bowing: 1.15,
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
        padding: compact ? '22px 26px' : '30px 38px',
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 12 : 16,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {/* Swept cream paper backing */}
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
        viewBox={`0 0 ${compact ? 660 : 900} ${compact ? 540 : 640}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        <SketchPathGroup
          strokePaths={borderVariants[boilSeed].strokePaths}
          progress={outlineP}
        />
      </svg>

      <div
        style={{
          position: 'relative',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: compact ? 10 : 14,
        }}
      >
        <div>
          <SketchText
            progress={stageProgress(headerP, 0, 0.7)}
            style={{
              fontFamily: fonts.hand,
              fontSize: compact ? 20 : 22,
              letterSpacing: '0.08em',
              color: colors.inkMuted,
              textTransform: 'uppercase',
            }}
          >
            Flight Operating Ledger
          </SketchText>
          <SketchText
            progress={stageProgress(headerP, 0.22, 1.0)}
            style={{
              fontFamily: fonts.headline,
              fontSize: compact ? 38 : 48,
              fontWeight: 700,
              color: colors.ink,
              lineHeight: 1.05,
            }}
          >
            Fixed Flight Cost (180 Seats)
          </SketchText>
        </div>
        <div
          style={{
            fontFamily: fonts.hand,
            fontSize: compact ? 18 : 20,
            color: colors.red,
            backgroundColor: colors.redTint,
            border: `2.5px solid ${colors.red}`,
            borderRadius: 6,
            padding: '4px 12px',
            transform: 'rotate(-2deg)',
            visibility: stampP <= 0.001 ? 'hidden' : 'visible',
            ...(stampClip ? {clipPath: stampClip} : {}),
          }}
        >
          <SketchText as="span" progress={stageProgress(stampP, 0.25, 1.0)} style={{display: 'inline-block'}}>
            SUNK BEFORE TAKEOFF
          </SketchText>
        </div>

        {/* Dashed header divider drawn left-to-right */}
        <svg
          width="100%"
          height={4}
          viewBox="0 0 820 4"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{position: 'absolute', left: 0, right: 0, bottom: 0, pointerEvents: 'none'}}
        >
          <DrawLine
            x1={0}
            y1={2}
            x2={820}
            y2={2}
            stroke={colors.pencil}
            strokeWidth={2.5}
            strokeDasharray="10 7"
            progress={dividerP}
          />
        </svg>
      </div>

      <div style={{position: 'relative', display: 'flex', flexDirection: 'column', gap: compact ? 10 : 14}}>
        {FIXED_COST_ITEMS.map((item, idx) => {
          const itemProgress = Math.max(0, Math.min(1, clamped - idx));
          const rowTextP = stageProgress(itemProgress, 0, 0.72);
          const barWidthPct = (item.sharePct / 35) * 100 * stageProgress(itemProgress, 0.15, 1.0);

          return (
            <div
              key={item.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                visibility: itemProgress <= 0.001 ? 'hidden' : 'visible',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: 12,
                }}
              >
                <SketchText
                  as="span"
                  progress={stageProgress(rowTextP, 0, 0.8)}
                  style={{
                    display: 'inline-block',
                    fontFamily: fonts.hand,
                    fontSize: compact ? 24 : 29,
                    color: colors.ink,
                  }}
                >
                  {compact ? item.shortLabel : item.label}
                </SketchText>
                <div style={{display: 'flex', alignItems: 'baseline', gap: 14}}>
                  <SketchText
                    as="span"
                    progress={stageProgress(rowTextP, 0.35, 0.9)}
                    style={{
                      display: 'inline-block',
                      fontFamily: fonts.hand,
                      fontSize: compact ? 19 : 22,
                      color: colors.inkMuted,
                      ...TABULAR_NUMS,
                    }}
                  >
                    {item.sharePct}%
                  </SketchText>
                  <SketchText
                    as="span"
                    progress={stageProgress(rowTextP, 0.45, 1.0)}
                    style={{
                      display: 'inline-block',
                      fontFamily: fonts.number,
                      fontSize: compact ? 22 : 26,
                      fontWeight: 700,
                      color: idx === 0 ? colors.red : colors.ink,
                      minWidth: 122,
                      textAlign: 'right',
                      ...TABULAR_NUMS,
                    }}
                  >
                    {formatCents(item.amountCents, {showDecimals: false})}
                  </SketchText>
                </div>
              </div>

              <div
                style={{
                  width: '100%',
                  height: compact ? 8 : 10,
                  borderRadius: 4,
                  backgroundColor: 'rgba(31, 35, 40, 0.08)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${barWidthPct.toFixed(2)}%`,
                    height: '100%',
                    borderRadius: 4,
                    backgroundColor: idx === 0 ? colors.red : colors.skyPen,
                    opacity: 0.78,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {effectiveTotalP > 0.001 ? (
        <div
          style={{
            position: 'relative',
            marginTop: 6,
            paddingTop: compact ? 12 : 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              height: 3,
              width: `${(stageProgress(effectiveTotalP, 0, 0.5) * 100).toFixed(1)}%`,
              backgroundColor: colors.red,
            }}
          />
          <SketchText
            as="span"
            progress={stageProgress(effectiveTotalP, 0.15, 0.78)}
            style={{
              display: 'inline-block',
              fontFamily: fonts.hand,
              fontSize: compact ? 26 : 30,
              letterSpacing: '0.06em',
              color: colors.ink,
            }}
          >
            TOTAL FIXED COST
          </SketchText>
          <div style={{position: 'relative', display: 'inline-block'}}>
            <svg
              width={260}
              height={16}
              viewBox="0 0 260 16"
              aria-hidden="true"
              style={{position: 'absolute', left: -4, bottom: -4, overflow: 'visible'}}
            >
              <SketchAnnotation
                id="receipt-total-ul"
                variant="underline"
                x={2}
                y={0}
                width={256}
                height={12}
                color={colors.red}
                opacity={0.35}
                progress={effectiveTotalP}
                boilSeed={boilSeed}
                strokeWidth={12}
              />
            </svg>
            <SketchText
              as="span"
              progress={stageProgress(effectiveTotalP, 0.25, 1.0)}
              style={{
                position: 'relative',
                display: 'inline-block',
                fontFamily: fonts.number,
                fontSize: compact ? 36 : 46,
                fontWeight: 700,
                color: colors.red,
                ...TABULAR_NUMS,
              }}
            >
              {formatCents(FIXED_COST_CENTS)}
            </SketchText>
          </div>
        </div>
      ) : null}

      {effectivePerSeatP > 0.001 ? (
        <div
          style={{
            position: 'relative',
            backgroundColor: colors.amberHighlight,
            border: `2.5px solid ${colors.ink}`,
            borderRadius: 8,
            padding: compact ? '10px 14px' : '12px 18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            ...(perSeatClip ? {clipPath: perSeatClip} : {}),
          }}
        >
          <SketchText
            as="span"
            progress={stageProgress(effectivePerSeatP, 0.2, 0.8)}
            style={{
              display: 'inline-block',
              fontFamily: fonts.hand,
              fontSize: compact ? 22 : 26,
              color: colors.ink,
            }}
          >
            $32,400 ÷ 180 SEATS
          </SketchText>
          <SketchText
            as="span"
            progress={stageProgress(effectivePerSeatP, 0.4, 1.0)}
            style={{
              display: 'inline-block',
              fontFamily: fonts.number,
              fontSize: compact ? 26 : 32,
              fontWeight: 700,
              color: colors.ink,
              ...TABULAR_NUMS,
            }}
          >
            {formatCents(AVG_COST_PER_SEAT_CENTS, {showDecimals: false})} / seat avg
          </SketchText>
        </div>
      ) : null}
    </div>
  );
};
