import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {
  AVG_COST_PER_SEAT_CENTS,
  FIXED_COST_CENTS,
  FIXED_COST_ITEMS,
  formatCents,
} from '../data/flightMath';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughRectPaths, evolveRoughStroke} from '../lib/roughPaths';
import {SketchAnnotation} from './sketch/SketchAnnotation';

export interface FlightReceiptProps {
  readonly revealCount?: number; // 0..5
  readonly showTotal?: boolean;
  readonly showPerSeat?: boolean;
  readonly compact?: boolean;
  readonly boilSeed?: BoilSeed;
  readonly style?: React.CSSProperties;
}

export const FlightReceipt: React.FC<FlightReceiptProps> = ({
  revealCount = 5,
  showTotal = true,
  showPerSeat = false,
  compact = false,
  boilSeed = 1,
  style,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const clamped = Math.max(0, Math.min(FIXED_COST_ITEMS.length, revealCount));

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
        backgroundColor: colors.cardBg,
        borderRadius: 6,
        padding: compact ? '22px 26px' : '30px 38px',
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 12 : 16,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${compact ? 660 : 900} ${compact ? 540 : 640}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        {borderVariants[boilSeed].strokePaths.map((p) => {
          const ev = evolveRoughStroke(p.d, 1);
          return (
            <path
              key={p.key}
              d={p.d}
              fill="none"
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeDasharray={ev.strokeDasharray}
              strokeDashoffset={ev.strokeDashoffset}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}
      </svg>

      <div
        style={{
          position: 'relative',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: `2px dashed ${colors.pencil}`,
          paddingBottom: compact ? 10 : 14,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: fonts.hand,
              fontSize: compact ? 20 : 22,
              letterSpacing: '0.08em',
              color: colors.inkMuted,
              textTransform: 'uppercase',
            }}
          >
            Flight Operating Ledger
          </div>
          <div
            style={{
              fontFamily: fonts.headline,
              fontSize: compact ? 38 : 48,
              fontWeight: 700,
              color: colors.ink,
              lineHeight: 1.05,
            }}
          >
            Fixed Flight Cost (180 Seats)
          </div>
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
          }}
        >
          SUNK BEFORE TAKEOFF
        </div>
      </div>

      <div style={{position: 'relative', display: 'flex', flexDirection: 'column', gap: compact ? 10 : 14}}>
        {FIXED_COST_ITEMS.map((item, idx) => {
          const itemProgress = Math.max(0, Math.min(1, clamped - idx));
          const barWidthPct = (item.sharePct / 35) * 100 * itemProgress;

          return (
            <div
              key={item.id}
              style={{
                opacity: itemProgress,
                transform: `translateX(${((1 - itemProgress) * 16).toFixed(2)}px)`,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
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
                <span
                  style={{
                    fontFamily: fonts.hand,
                    fontSize: compact ? 24 : 29,
                    color: colors.ink,
                  }}
                >
                  {compact ? item.shortLabel : item.label}
                </span>
                <div style={{display: 'flex', alignItems: 'baseline', gap: 14}}>
                  <span
                    style={{
                      fontFamily: fonts.hand,
                      fontSize: compact ? 19 : 22,
                      color: colors.inkMuted,
                      ...TABULAR_NUMS,
                    }}
                  >
                    {item.sharePct}%
                  </span>
                  <span
                    style={{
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
                  </span>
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

      {showTotal ? (
        <div
          style={{
            position: 'relative',
            borderTop: `3px solid ${colors.red}`,
            marginTop: 6,
            paddingTop: compact ? 12 : 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span
            style={{
              fontFamily: fonts.hand,
              fontSize: compact ? 26 : 30,
              letterSpacing: '0.06em',
              color: colors.ink,
            }}
          >
            TOTAL FIXED COST
          </span>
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
                progress={1}
                boilSeed={boilSeed}
                strokeWidth={12}
              />
            </svg>
            <span
              style={{
                position: 'relative',
                fontFamily: fonts.number,
                fontSize: compact ? 36 : 46,
                fontWeight: 700,
                color: colors.red,
                ...TABULAR_NUMS,
              }}
            >
              {formatCents(FIXED_COST_CENTS)}
            </span>
          </div>
        </div>
      ) : null}

      {showPerSeat ? (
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
          }}
        >
          <span
            style={{
              fontFamily: fonts.hand,
              fontSize: compact ? 22 : 26,
              color: colors.ink,
            }}
          >
            $32,400 ÷ 180 SEATS
          </span>
          <span
            style={{
              fontFamily: fonts.number,
              fontSize: compact ? 26 : 32,
              fontWeight: 700,
              color: colors.ink,
              ...TABULAR_NUMS,
            }}
          >
            {formatCents(AVG_COST_PER_SEAT_CENTS, {showDecimals: false})} / seat avg
          </span>
        </div>
      ) : null}
    </div>
  );
};
