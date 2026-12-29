import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME, PAPER_BUCKET_COLORS, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {ACTIVE_FARE_BUCKETS, formatCents, type FareBucketCode} from '../data/flightMath';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughRectPaths} from '../lib/roughPaths';

export interface BookingTimelineProps {
  readonly currentDay: number; // -90 .. 0
  readonly activeBucket: FareBucketCode | null;
  readonly soldSeats: number;
  readonly compact?: boolean;
  readonly boilSeed?: BoilSeed;
  readonly style?: React.CSSProperties;
}

const InkPadlock: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly locked: boolean;
  readonly color: string;
}> = ({x, y, locked, color}) => (
  <g transform={`translate(${x}, ${y})`}>
    {locked ? (
      <path d="M -5 -2 L -5 -8 A 5 5 0 0 1 5 -8 L 5 -2" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    ) : (
      <path d="M -5 -2 L -5 -8 A 5 5 0 0 1 4.5 -10" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    )}
    <rect x={-7} y={-2} width={14} height={11} rx={2} fill={locked ? color : 'none'} stroke={color} strokeWidth={2} />
  </g>
);

export const BookingTimeline: React.FC<BookingTimelineProps> = ({
  currentDay,
  activeBucket,
  soldSeats,
  compact = false,
  boilSeed = 1,
  style,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const clampedDay = Math.max(-90, Math.min(0, currentDay));
  const svgW = compact ? 920 : 1360;
  const svgH = compact ? 156 : 152;
  const railLeft = 36;
  const railRight = svgW - 36;
  const railW = railRight - railLeft;
  const railY = 50;

  const xForDay = (day: number) => railLeft + ((day + 90) / 90) * railW;
  const playheadX = xForDay(clampedDay);

  const outerBorder = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRectPaths({
          id: `bt-outer-${compact ? 'c' : 'f'}`,
          x: 4,
          y: 4,
          width: (compact ? 920 : 1360) - 8,
          height: 196,
          stroke: colors.ink,
          strokeWidth: 2.8,
          roughness: 1.15,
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
        padding: compact ? '14px 16px 10px' : '14px 20px 10px',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${compact ? 920 : 1360} 204`}
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        {outerBorder[boilSeed].strokePaths.map((p) => (
          <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" />
        ))}
      </svg>

      <div
        style={{
          position: 'relative',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 4,
          paddingInline: 8,
        }}
      >
        <span style={{fontFamily: fonts.hand, fontSize: compact ? 21 : 22, letterSpacing: '0.07em', color: colors.ink}}>
          BOOKING WINDOW · DAY -90 → DEPARTURE
        </span>
        <span
          style={{
            fontFamily: fonts.number,
            fontSize: compact ? 20 : 19,
            fontWeight: 700,
            color: clampedDay >= -3 ? colors.red : colors.ink,
            ...TABULAR_NUMS,
          }}
        >
          DAY {Math.round(clampedDay)}
        </span>
      </div>

      <svg
        width="100%"
        viewBox={`0 0 ${svgW} ${svgH}`}
        style={{display: 'block', position: 'relative'}}
        role="img"
        aria-label="Hand-drawn booking timeline across fare buckets Q, K, M, B, and Y"
      >
        <defs>
          <linearGradient id="bt-rail-paper-grad" gradientUnits="userSpaceOnUse" x1={railLeft} y1={railY} x2={railRight} y2={railY}>
            <stop offset="0%" stopColor={colors.skyPen} />
            <stop offset="65%" stopColor={colors.indigoPen} />
            <stop offset="100%" stopColor={colors.amber} />
          </linearGradient>
        </defs>

        <line x1={railLeft} y1={railY} x2={railRight} y2={railY} stroke={colors.pencil} strokeWidth={6} strokeLinecap="round" />
        <line
          x1={railLeft}
          y1={railY}
          x2={Math.max(railLeft + 1, playheadX)}
          y2={railY}
          stroke="url(#bt-rail-paper-grad)"
          strokeWidth={7}
          strokeLinecap="round"
        />

        {ACTIVE_FARE_BUCKETS.map((b, idx) => {
          const uniformSlot = railW / 5;
          const cardX = railLeft + idx * uniformSlot + 6;
          const cardW = uniformSlot - 12;
          const midX = cardX + cardW / 2;
          const x1 = xForDay(b.dayStart);
          const isLocked = soldSeats >= b.seatEndIndex;
          const isActive = activeBucket === b.code;
          const markerColor = PAPER_BUCKET_COLORS[b.code];

          return (
            <g key={b.code}>
              <line
                x1={x1}
                y1={railY - 12}
                x2={x1}
                y2={railY + 12}
                stroke={isLocked || isActive ? colors.ink : colors.pencil}
                strokeWidth={2.5}
              />

              <rect
                x={cardX}
                y={railY + 24}
                width={cardW}
                height={68}
                rx={6}
                fill={isActive ? colors.amberHighlight : colors.paper}
                stroke={isActive ? colors.ink : isLocked ? colors.red : 'rgba(31, 35, 40, 0.35)'}
                strokeWidth={isActive ? 3 : 2}
              />
              <rect x={cardX + 4} y={railY + 28} width={8} height={60} rx={3} fill={markerColor} />

              <text
                x={cardX + 20}
                y={railY + 52}
                fontFamily={fonts.number}
                fontSize={compact ? 18 : 20}
                fontWeight={700}
                fill={isLocked ? colors.inkMuted : colors.ink}
                style={TABULAR_NUMS}
              >
                {b.code} · {formatCents(b.priceCents, {showDecimals: false})}
              </text>

              <text
                x={cardX + 20}
                y={railY + 78}
                fontFamily={fonts.hand}
                fontSize={compact ? 16 : 18}
                fill={isLocked ? colors.red : isActive ? colors.green : colors.inkMuted}
                style={TABULAR_NUMS}
              >
                {isLocked ? `LOCKED (${b.seats})` : isActive ? `OPEN · ${b.seats} SEATS` : `${b.seats} SEATS`}
              </text>

              <InkPadlock x={cardX + cardW - 22} y={railY + 58} locked={isLocked} color={isLocked ? colors.red : isActive ? colors.green : colors.inkMuted} />

              <text
                x={b.code === 'Q' ? x1 + 4 : midX}
                y={railY - 22}
                textAnchor={b.code === 'Q' ? 'start' : 'middle'}
                fontFamily={fonts.hand}
                fontSize={16}
                fill={isActive ? colors.red : colors.inkMuted}
                style={TABULAR_NUMS}
              >
                D{b.dayStart}
              </text>
            </g>
          );
        })}

        <text x={railRight} y={railY - 22} textAnchor="end" fontFamily={fonts.hand} fontSize={17} fill={colors.red}>
          D0
        </text>

        <g transform={`translate(${playheadX.toFixed(2)}, ${railY})`}>
          <circle r={12} fill={colors.paper} stroke={clampedDay >= -3 ? colors.red : colors.ink} strokeWidth={3.5} />
          <circle r={4.5} fill={clampedDay >= -3 ? colors.red : colors.amber} />
        </g>
      </svg>
    </div>
  );
};
