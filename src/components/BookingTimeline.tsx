import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME, PAPER_BUCKET_COLORS, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {ACTIVE_FARE_BUCKETS, formatCents, type FareBucketCode} from '../data/flightMath';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {getFillSweepClipPath, stageProgress, staggerProgress} from '../lib/drawEngine';
import {buildBoilVariants, buildRoughRectPaths} from '../lib/roughPaths';
import {DrawCircle, DrawLine, DrawPath, DrawRect, DrawSvgText} from './sketch/SketchDrawSvg';
import {SketchPathGroup} from './sketch/SketchPathGroup';
import {SketchText} from './sketch/SketchText';

export interface BookingTimelineProps {
  readonly currentDay: number; // -90 .. 0
  readonly activeBucket: FareBucketCode | null;
  readonly soldSeats: number;
  readonly compact?: boolean;
  readonly boilSeed?: BoilSeed;
  readonly drawProgress?: number; // 0..1
  readonly style?: React.CSSProperties;
}

const InkPadlock: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly locked: boolean;
  readonly color: string;
  readonly progress: number;
}> = ({x, y, locked, color, progress}) => (
  <g transform={`translate(${x}, ${y})`}>
    <DrawPath
      d={locked ? 'M -5 -2 L -5 -8 A 5 5 0 0 1 5 -8 L 5 -2' : 'M -5 -2 L -5 -8 A 5 5 0 0 1 4.5 -10'}
      fill="none"
      stroke={color}
      strokeWidth={2.2}
      progress={stageProgress(progress, 0, 0.7)}
    />
    <DrawRect
      x={-7}
      y={-2}
      width={14}
      height={11}
      rx={2}
      fill={locked ? color : 'none'}
      stroke={color}
      strokeWidth={2}
      progress={stageProgress(progress, 0.25, 1.0)}
    />
  </g>
);

export const BookingTimeline: React.FC<BookingTimelineProps> = ({
  currentDay,
  activeBucket,
  soldSeats,
  compact = false,
  boilSeed = 1,
  drawProgress = 1,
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

  const outlineP = stageProgress(drawProgress, 0, 0.46);
  const bgSweepP = stageProgress(drawProgress, 0.22, 0.56);
  const headerP = stageProgress(drawProgress, 0.32, 0.64);
  const railP = stageProgress(drawProgress, 0.36, 0.7);
  const cardsP = stageProgress(drawProgress, 0.46, 1.0);
  const playheadP = stageProgress(drawProgress, 0.65, 1.0);
  const bgClip = getFillSweepClipPath(bgSweepP, 'ltr');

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
        borderRadius: 6,
        padding: compact ? '14px 16px 10px' : '14px 20px 10px',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {bgSweepP > 0.001 ? (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 4,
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
        viewBox={`0 0 ${compact ? 920 : 1360} 204`}
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        <SketchPathGroup
          strokePaths={outerBorder[boilSeed].strokePaths}
          progress={outlineP}
        />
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
        <SketchText
          as="span"
          progress={headerP}
          style={{display: 'inline-block', fontFamily: fonts.hand, fontSize: compact ? 21 : 22, letterSpacing: '0.07em', color: colors.ink}}
        >
          BOOKING WINDOW · DAY -90 → DEPARTURE
        </SketchText>
        <SketchText
          as="span"
          progress={stageProgress(headerP, 0.35, 1.0)}
          style={{
            display: 'inline-block',
            fontFamily: fonts.number,
            fontSize: compact ? 20 : 19,
            fontWeight: 700,
            color: clampedDay >= -3 ? colors.red : colors.ink,
            ...TABULAR_NUMS,
          }}
        >
          DAY {Math.round(clampedDay)}
        </SketchText>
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

        <DrawLine x1={railLeft} y1={railY} x2={railRight} y2={railY} stroke={colors.pencil} strokeWidth={6} progress={railP} />
        {playheadP > 0.001 ? (
          <line
            x1={railLeft}
            y1={railY}
            x2={Math.max(railLeft + 1, railLeft + (playheadX - railLeft) * playheadP)}
            y2={railY}
            stroke="url(#bt-rail-paper-grad)"
            strokeWidth={7}
            strokeLinecap="round"
          />
        ) : null}

        {ACTIVE_FARE_BUCKETS.map((b, idx) => {
          const uniformSlot = railW / 5;
          const cardX = railLeft + idx * uniformSlot + 6;
          const cardW = uniformSlot - 12;
          const midX = cardX + cardW / 2;
          const x1 = xForDay(b.dayStart);
          const isLocked = soldSeats >= b.seatEndIndex;
          const isActive = activeBucket === b.code;
          const markerColor = PAPER_BUCKET_COLORS[b.code];

          const bP = staggerProgress(cardsP, idx, ACTIVE_FARE_BUCKETS.length, 0.45);
          const tickP = stageProgress(bP, 0, 0.35);
          const boxP = stageProgress(bP, 0.08, 0.72);
          const stripP = stageProgress(bP, 0.35, 0.85);
          const txtP = stageProgress(bP, 0.45, 1.0);
          const lockP = stageProgress(bP, 0.55, 1.0);

          return (
            <g key={b.code}>
              <DrawLine
                x1={x1}
                y1={railY - 12}
                x2={x1}
                y2={railY + 12}
                stroke={isLocked || isActive ? colors.ink : colors.pencil}
                strokeWidth={2.5}
                progress={tickP}
              />

              <DrawRect
                x={cardX}
                y={railY + 24}
                width={cardW}
                height={68}
                rx={6}
                fill={isActive ? colors.amberHighlight : colors.paper}
                stroke={isActive ? colors.ink : isLocked ? colors.red : 'rgba(31, 35, 40, 0.35)'}
                strokeWidth={isActive ? 3 : 2}
                progress={boxP}
                fillDirection="ltr"
              />
              <DrawRect x={cardX + 4} y={railY + 28} width={8} height={60} rx={3} fill={markerColor} progress={stripP} fillDirection="ttb" />

              <DrawSvgText
                x={cardX + 20}
                y={railY + 52}
                clipX={cardX + 14}
                clipY={railY + 28}
                clipWidth={cardW - 44}
                clipHeight={34}
                progress={txtP}
                fontFamily={fonts.number}
                fontSize={compact ? 18 : 20}
                fontWeight={700}
                fill={isLocked ? colors.inkMuted : colors.ink}
                style={TABULAR_NUMS}
              >
                {b.code} · {formatCents(b.priceCents, {showDecimals: false})}
              </DrawSvgText>

              <DrawSvgText
                x={cardX + 20}
                y={railY + 78}
                clipX={cardX + 14}
                clipY={railY + 56}
                clipWidth={cardW - 44}
                clipHeight={34}
                progress={stageProgress(txtP, 0.2, 1.0)}
                fontFamily={fonts.hand}
                fontSize={compact ? 16 : 18}
                fill={isLocked ? colors.red : isActive ? colors.green : colors.inkMuted}
                style={TABULAR_NUMS}
              >
                {isLocked ? `LOCKED (${b.seats})` : isActive ? `OPEN · ${b.seats} SEATS` : `${b.seats} SEATS`}
              </DrawSvgText>

              <InkPadlock
                x={cardX + cardW - 22}
                y={railY + 58}
                locked={isLocked}
                color={isLocked ? colors.red : isActive ? colors.green : colors.inkMuted}
                progress={lockP}
              />

              <DrawSvgText
                x={b.code === 'Q' ? x1 + 4 : midX}
                y={railY - 22}
                clipX={(b.code === 'Q' ? x1 : midX - 40)}
                clipY={railY - 44}
                clipWidth={84}
                clipHeight={30}
                progress={tickP}
                textAnchor={b.code === 'Q' ? 'start' : 'middle'}
                fontFamily={fonts.hand}
                fontSize={16}
                fill={isActive ? colors.red : colors.inkMuted}
                style={TABULAR_NUMS}
              >
                D{b.dayStart}
              </DrawSvgText>
            </g>
          );
        })}

        <DrawSvgText
          x={railRight}
          y={railY - 22}
          clipX={railRight - 56}
          clipY={railY - 44}
          clipWidth={60}
          clipHeight={30}
          progress={stageProgress(railP, 0.72, 1.0)}
          textAnchor="end"
          fontFamily={fonts.hand}
          fontSize={17}
          fill={colors.red}
        >
          D0
        </DrawSvgText>

        {playheadP > 0.001 ? (
          <g transform={`translate(${playheadX.toFixed(2)}, ${railY})`}>
            <DrawCircle r={12} cx={0} cy={0} fill={colors.paper} stroke={clampedDay >= -3 ? colors.red : colors.ink} strokeWidth={3.5} progress={playheadP} />
            <DrawCircle r={4.5} cx={0} cy={0} fill={clampedDay >= -3 ? colors.red : colors.amber} progress={stageProgress(playheadP, 0.4, 1.0)} />
          </g>
        ) : null}
      </svg>
    </div>
  );
};
