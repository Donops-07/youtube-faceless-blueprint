import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME, PAPER_BUCKET_COLORS, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {
  ACTIVE_FARE_BUCKETS,
  FIXED_COST_CENTS,
  FLAT_STRESS_TESTS,
  SOLD_SEATS,
  formatCents,
  getProfitAtSeatCount,
  getRevenueAtSeatCount,
} from '../data/flightMath';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughLinePaths, buildRoughRectPaths} from '../lib/roughPaths';
import {SketchAnnotation} from './sketch/SketchAnnotation';

export interface BreakEvenBarsProps {
  readonly mode: 'flat-stress' | 'bucket-stack';
  readonly barProgress?: number;
  readonly show180Bar?: number;
  readonly show153Bar?: number;
  readonly showBreakEven211?: number;
  readonly soldSeats?: number;
  readonly boilSeed?: BoilSeed;
  readonly width?: number;
  readonly height?: number;
  readonly style?: React.CSSProperties;
}

export const BreakEvenBars: React.FC<BreakEvenBarsProps> = ({
  mode,
  barProgress = 1,
  show180Bar = 1,
  show153Bar = 1,
  showBreakEven211 = 0,
  soldSeats = SOLD_SEATS,
  boilSeed = 1,
  width = 920,
  height = 460,
  style,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const maxCents = 3_800_000;
  const plotLeft = 104;
  const plotRight = width - 48;
  const plotTop = 58;
  const plotBottom = height - 80;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const yForCents = (c: number) => plotBottom - (Math.max(0, Math.min(maxCents, c)) / maxCents) * plotH;
  const costWallY = yForCents(FIXED_COST_CENTS);
  const clampedSold = Math.max(0, Math.min(SOLD_SEATS, Math.floor(soldSeats)));
  const currentRev = getRevenueAtSeatCount(clampedSold);
  const currentPnl = getProfitAtSeatCount(clampedSold);

  const axisSketch = useMemo(() => {
    const xAxis = buildBoilVariants((seed) =>
      buildRoughLinePaths({
        id: `be-x-${width}`,
        x1: plotLeft,
        y1: plotBottom,
        x2: plotRight,
        y2: plotBottom,
        stroke: colors.ink,
        strokeWidth: 3,
        roughness: 1.2,
        seed,
      })
    );
    const yAxis = buildBoilVariants((seed) =>
      buildRoughLinePaths({
        id: `be-y-${height}`,
        x1: plotLeft,
        y1: plotTop,
        x2: plotLeft,
        y2: plotBottom,
        stroke: colors.ink,
        strokeWidth: 3,
        roughness: 1.2,
        seed,
      })
    );
    const deficitHachure = buildBoilVariants((seed) =>
      buildRoughRectPaths({
        id: 'be-def-h',
        x: 0,
        y: 0,
        width: 140,
        height: 120,
        stroke: colors.red,
        strokeWidth: 2,
        hachureFillColor: colors.redTint,
        seed,
      })
    );
    const profitHachure = buildBoilVariants((seed) =>
      buildRoughRectPaths({
        id: 'be-prof-h',
        x: 0,
        y: 0,
        width: 240,
        height: 44,
        stroke: colors.green,
        strokeWidth: 2.5,
        hachureFillColor: colors.greenTint,
        seed,
      })
    );
    return {xAxis, yAxis, deficitHachure, profitHachure};
  }, [plotLeft, plotRight, plotTop, plotBottom, width, height, colors.ink, colors.red, colors.redTint, colors.green, colors.greenTint]);

  const yTicks = [0, 1_000_000, 2_000_000, 3_240_000];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{display: 'block', ...style}}
      role="img"
      aria-label="Hand-drawn revenue versus $32,400 fixed cost wall chart"
    >
      <defs>
        <linearGradient
          id="be-wall-paper-grad"
          gradientUnits="userSpaceOnUse"
          x1={plotLeft}
          y1={costWallY}
          x2={plotRight}
          y2={costWallY}
        >
          <stop offset="0%" stopColor={colors.red} />
          <stop offset="100%" stopColor={colors.orangePen} />
        </linearGradient>
        <linearGradient
          id="be-profit-paper-grad"
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={plotTop}
          x2={0}
          y2={costWallY}
        >
          <stop offset="0%" stopColor={colors.green} />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>

      {/* Cream plot backing */}
      <rect x={plotLeft} y={plotTop} width={plotW} height={plotH} fill={colors.cardBg} />

      {/* Horizontal guide lines */}
      {yTicks.map((tick) => {
        const ty = yForCents(tick);
        const isWall = tick === FIXED_COST_CENTS;
        return (
          <g key={tick}>
            <line
              x1={plotLeft}
              y1={ty}
              x2={plotRight}
              y2={ty}
              stroke={isWall ? 'url(#be-wall-paper-grad)' : 'rgba(31, 35, 40, 0.14)'}
              strokeWidth={isWall ? 4 : 1.5}
              strokeDasharray={isWall ? '14 8' : '6 6'}
            />
            <text
              x={plotLeft - 14}
              y={ty + 7}
              textAnchor="end"
              fontFamily={fonts.hand}
              fontSize={isWall ? 22 : 19}
              fill={isWall ? colors.red : colors.inkMuted}
              style={TABULAR_NUMS}
            >
              {isWall ? '$32.4k' : `$${tick / 100000}k`}
            </text>
          </g>
        );
      })}

      {/* Cost wall paper tag (left-aligned in bucket-stack so right-side P&L callout never overlaps) */}
      <rect
        x={mode === 'bucket-stack' ? plotLeft + 14 : plotRight - 256}
        y={costWallY - 34}
        width={244}
        height={28}
        rx={5}
        fill={colors.paper}
        stroke={colors.red}
        strokeWidth={2.2}
      />
      <text
        x={mode === 'bucket-stack' ? plotLeft + 136 : plotRight - 134}
        y={costWallY - 14}
        textAnchor="middle"
        fontFamily={fonts.hand}
        fontSize={18}
        fill={colors.red}
        style={TABULAR_NUMS}
      >
        FIXED COST WALL · $32,400
      </text>

      {mode === 'flat-stress' ? (
        (() => {
          const bars = [
            {
              key: '180',
              label: '180 × $140',
              sub: '100% Full Cabin',
              revenueCents: FLAT_STRESS_TESTS.fullCabin180.revenueCents,
              deltaCents: FLAT_STRESS_TESTS.fullCabin180.deltaCents,
              color: colors.skyPen,
              progress: Math.max(0, Math.min(1, show180Bar * barProgress)),
              badge: '-$7,200',
            },
            {
              key: '153',
              label: '153 × $140',
              sub: '85% Typical Load',
              revenueCents: FLAT_STRESS_TESTS.typicalLoad153.revenueCents,
              deltaCents: FLAT_STRESS_TESTS.typicalLoad153.deltaCents,
              color: '#0369A1',
              progress: Math.max(0, Math.min(1, show153Bar * barProgress)),
              badge: '-$10,980',
            },
            {
              key: '211',
              label: '153 × $211.76',
              sub: 'Flat Break-Even',
              revenueCents: FIXED_COST_CENTS,
              deltaCents: 0,
              color: colors.green,
              progress: Math.max(0, Math.min(1, showBreakEven211 * barProgress)),
              badge: 'BREAK-EVEN',
            },
          ];

          const slotW = plotW / bars.length;
          const barW = Math.min(168, slotW * 0.56);

          return bars.map((bar, i) => {
            const cx = plotLeft + slotW * i + slotW / 2;
            const bx = cx - barW / 2;
            const targetTopY = yForCents(bar.revenueCents);
            const currH = (plotBottom - targetTopY) * bar.progress;
            const by = plotBottom - currH;
            const isDeficit = bar.deltaCents < 0;

            return (
              <g key={bar.key} opacity={bar.progress > 0.02 ? 1 : 0.14}>
                <rect
                  x={bx}
                  y={by}
                  width={barW}
                  height={currH}
                  rx={4}
                  fill={bar.color}
                  fillOpacity={0.86}
                  stroke={colors.ink}
                  strokeWidth={2.6}
                />

                {isDeficit && bar.progress > 0.65 ? (
                  <g opacity={(bar.progress - 0.65) / 0.35}>
                    <rect
                      x={bx + 6}
                      y={costWallY + 2}
                      width={barW - 12}
                      height={Math.max(4, targetTopY - costWallY - 4)}
                      fill={colors.redTint}
                      stroke={colors.red}
                      strokeWidth={2}
                      strokeDasharray="6 4"
                    />
                    <text
                      x={cx}
                      y={(costWallY + targetTopY) / 2 + 8}
                      textAnchor="middle"
                      fontFamily={fonts.number}
                      fontSize={22}
                      fontWeight={700}
                      fill={colors.red}
                      style={TABULAR_NUMS}
                    >
                      {bar.badge}
                    </text>
                  </g>
                ) : null}

                {bar.progress > 0.3 ? (
                  <text
                    x={cx}
                    y={by + 34}
                    textAnchor="middle"
                    fontFamily={fonts.number}
                    fontSize={20}
                    fontWeight={700}
                    fill={colors.paper}
                    style={TABULAR_NUMS}
                  >
                    {formatCents(Math.round(bar.revenueCents * bar.progress), {showDecimals: false})}
                  </text>
                ) : null}

                {!isDeficit && bar.progress > 0.78 ? (
                  <g>
                    <SketchAnnotation
                      id={`be-ok-check-${i}`}
                      variant="checkmark"
                      x={cx - 88}
                      y={by - 40}
                      width={26}
                      height={26}
                      color={colors.green}
                      progress={Math.min(1, (bar.progress - 0.78) / 0.22)}
                      boilSeed={boilSeed}
                      strokeWidth={4}
                    />
                    <text
                      x={cx + 12}
                      y={by - 18}
                      textAnchor="middle"
                      fontFamily={fonts.hand}
                      fontSize={22}
                      fill={colors.green}
                    >
                      {bar.badge}
                    </text>
                  </g>
                ) : null}

                <text
                  x={cx}
                  y={plotBottom + 32}
                  textAnchor="middle"
                  fontFamily={fonts.number}
                  fontSize={20}
                  fontWeight={700}
                  fill={colors.ink}
                  style={TABULAR_NUMS}
                >
                  {bar.label}
                </text>
                <text
                  x={cx}
                  y={plotBottom + 56}
                  textAnchor="middle"
                  fontFamily={fonts.hand}
                  fontSize={20}
                  fill={colors.inkMuted}
                >
                  {bar.sub}
                </text>
              </g>
            );
          });
        })()
      ) : (
        (() => {
          const stackW = Math.min(256, plotW * 0.38);
          const stackX = plotLeft + plotW * 0.12;
          let runningSeats = 0;
          let runningRev = 0;

          const segments = ACTIVE_FARE_BUCKETS.map((b) => {
            const seatsInBucket = Math.max(0, Math.min(b.seats, clampedSold - runningSeats));
            const segRev = seatsInBucket * b.priceCents;
            const segStartRev = runningRev;
            const segEndRev = runningRev + segRev;
            runningSeats += b.seats;
            runningRev += segRev;

            const belowTop = Math.min(segEndRev, FIXED_COST_CENTS);
            const aboveBottom = Math.max(segStartRev, FIXED_COST_CENTS);
            const belowH = belowTop > segStartRev ? yForCents(segStartRev) - yForCents(belowTop) : 0;
            const aboveH = segEndRev > aboveBottom ? yForCents(aboveBottom) - yForCents(segEndRev) : 0;

            return {
              bucket: b,
              segRev,
              belowY: yForCents(belowTop),
              belowH,
              aboveY: yForCents(segEndRev),
              aboveH,
              midY: (yForCents(segStartRev) + yForCents(segEndRev)) / 2,
            };
          });

          const totalTopY = yForCents(currentRev);
          const isProfit = currentPnl >= 0;

          return (
            <g>
              {segments.map((seg) => (
                <g key={seg.bucket.code}>
                  {seg.belowH > 0.5 ? (
                    <rect
                      x={stackX}
                      y={seg.belowY}
                      width={stackW}
                      height={seg.belowH}
                      fill={PAPER_BUCKET_COLORS[seg.bucket.code]}
                      fillOpacity={0.86}
                      stroke={colors.ink}
                      strokeWidth={1.6}
                    />
                  ) : null}
                  {seg.aboveH > 0.5 ? (
                    <rect
                      x={stackX}
                      y={seg.aboveY}
                      width={stackW}
                      height={seg.aboveH}
                      fill="url(#be-profit-paper-grad)"
                      stroke={colors.ink}
                      strokeWidth={2}
                    />
                  ) : null}
                  {seg.belowH + seg.aboveH >= 26 ? (
                    <text
                      x={stackX + stackW / 2}
                      y={seg.midY + 6}
                      textAnchor="middle"
                      fontFamily={fonts.number}
                      fontSize={16}
                      fontWeight={700}
                      fill={seg.bucket.code === 'Y' && seg.aboveH === 0 ? colors.ink : colors.paper}
                      style={TABULAR_NUMS}
                    >
                      {seg.bucket.code} · {formatCents(seg.segRev, {showDecimals: false})}
                    </text>
                  ) : null}
                </g>
              ))}

              <line
                x1={stackX + stackW + 8}
                y1={totalTopY}
                x2={stackX + stackW + 48}
                y2={totalTopY}
                stroke={isProfit ? colors.green : colors.red}
                strokeWidth={2.6}
              />
              <rect
                x={stackX + stackW + 48}
                y={Math.max(plotTop + 12, Math.min(plotBottom - 90, totalTopY - 38))}
                width={216}
                height={78}
                rx={6}
                fill={isProfit ? '#E8F5EC' : colors.cardBg}
                stroke={isProfit ? colors.green : colors.red}
                strokeWidth={2.6}
              />
              <text
                x={stackX + stackW + 64}
                y={Math.max(plotTop + 38, Math.min(plotBottom - 64, totalTopY - 12))}
                fontFamily={fonts.hand}
                fontSize={19}
                fill={colors.inkMuted}
                style={TABULAR_NUMS}
              >
                {clampedSold} SEATS SOLD
              </text>
              <text
                x={stackX + stackW + 64}
                y={Math.max(plotTop + 74, Math.min(plotBottom - 28, totalTopY + 24))}
                fontFamily={fonts.number}
                fontSize={29}
                fontWeight={700}
                fill={isProfit ? colors.green : colors.red}
                style={TABULAR_NUMS}
              >
                {formatCents(currentPnl, {showSign: true, showDecimals: false})}
              </text>

              <text
                x={stackX + stackW / 2}
                y={plotBottom + 32}
                textAnchor="middle"
                fontFamily={fonts.number}
                fontSize={19}
                fontWeight={700}
                fill={colors.ink}
                style={TABULAR_NUMS}
              >
                REV: {formatCents(currentRev, {showDecimals: false})}
              </text>
              <text
                x={stackX + stackW / 2}
                y={plotBottom + 56}
                textAnchor="middle"
                fontFamily={fonts.hand}
                fontSize={19}
                fill={colors.inkMuted}
              >
                Buckets Q → K → M → B → Y
              </text>
            </g>
          );
        })()
      )}

      {/* Hand-drawn RoughJS X and Y axes drawn over plot */}
      {axisSketch.xAxis[boilSeed].map((p) => (
        <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" />
      ))}
      {axisSketch.yAxis[boilSeed].map((p) => (
        <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" />
      ))}
    </svg>
  );
};
