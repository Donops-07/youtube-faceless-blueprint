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
import {stageProgress} from '../lib/drawEngine';
import {buildBoilVariants, buildRoughLinePaths, buildRoughRectPaths} from '../lib/roughPaths';
import {SketchAnnotation} from './sketch/SketchAnnotation';
import {DrawLine, DrawRect, DrawSvgText} from './sketch/SketchDrawSvg';
import {SketchPathGroup} from './sketch/SketchPathGroup';

export interface BreakEvenBarsProps {
  readonly mode: 'flat-stress' | 'bucket-stack';
  readonly barProgress?: number;
  readonly drawProgress?: number; // 0..1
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
  drawProgress = 1,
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

  const axesP = stageProgress(drawProgress, 0, 0.5);
  const bgP = stageProgress(drawProgress, 0.16, 0.52);
  const ticksP = stageProgress(drawProgress, 0.28, 0.78);
  const wallTagP = stageProgress(drawProgress, 0.5, 0.92);
  const xLabelP = stageProgress(drawProgress, 0.45, 0.95);
  const calloutP = stageProgress(drawProgress, 0.6, 1.0);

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
        y1: plotBottom,
        x2: plotLeft,
        y2: plotTop,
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
  const wallTagX = mode === 'bucket-stack' ? plotLeft + 14 : plotRight - 256;
  const wallTagTextX = mode === 'bucket-stack' ? plotLeft + 136 : plotRight - 134;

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

      {/* Cream plot backing swept left-to-right */}
      <DrawRect x={plotLeft} y={plotTop} width={plotW} height={plotH} fill={colors.cardBg} progress={bgP} fillDirection="ltr" />

      {/* Horizontal guide lines */}
      {yTicks.map((tick) => {
        const ty = yForCents(tick);
        const isWall = tick === FIXED_COST_CENTS;
        return (
          <g key={tick}>
            <DrawLine
              x1={plotLeft}
              y1={ty}
              x2={plotRight}
              y2={ty}
              stroke={isWall ? 'url(#be-wall-paper-grad)' : 'rgba(31, 35, 40, 0.14)'}
              strokeWidth={isWall ? 4 : 1.5}
              strokeDasharray={isWall ? '14 8' : '6 6'}
              progress={ticksP}
            />
            <DrawSvgText
              x={plotLeft - 14}
              y={ty + 7}
              clipX={0}
              clipY={ty - 22}
              clipWidth={plotLeft - 8}
              clipHeight={36}
              progress={stageProgress(ticksP, 0, 0.65)}
              textAnchor="end"
              fontFamily={fonts.hand}
              fontSize={isWall ? 22 : 19}
              fill={isWall ? colors.red : colors.inkMuted}
              style={TABULAR_NUMS}
            >
              {isWall ? '$32.4k' : `$${tick / 100000}k`}
            </DrawSvgText>
          </g>
        );
      })}

      {/* Cost wall paper tag (left-aligned in bucket-stack so right-side P&L callout never overlaps) */}
      <DrawRect
        x={wallTagX}
        y={costWallY - 34}
        width={244}
        height={28}
        rx={5}
        fill={colors.paper}
        stroke={colors.red}
        strokeWidth={2.2}
        progress={wallTagP}
      />
      <DrawSvgText
        x={wallTagTextX}
        y={costWallY - 14}
        clipX={wallTagX + 4}
        clipY={costWallY - 36}
        clipWidth={236}
        clipHeight={32}
        progress={stageProgress(wallTagP, 0.35, 1.0)}
        textAnchor="middle"
        fontFamily={fonts.hand}
        fontSize={18}
        fill={colors.red}
        style={TABULAR_NUMS}
      >
        FIXED COST WALL · $32,400
      </DrawSvgText>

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
            const targetH = plotBottom - targetTopY;
            const currH = targetH * bar.progress;
            const by = plotBottom - currH;
            const isDeficit = bar.deltaCents < 0;
            const deficitP = isDeficit && bar.progress > 0.55 ? stageProgress(bar.progress, 0.55, 1.0) : 0;
            const deficitH = Math.max(4, targetTopY - costWallY - 4);

            return (
              <g key={bar.key}>
                {bar.progress > 0.001 ? (
                  <DrawRect
                    x={bx}
                    y={targetTopY}
                    width={barW}
                    height={targetH}
                    rx={4}
                    fill={bar.color}
                    fillOpacity={0.86}
                    stroke={colors.ink}
                    strokeWidth={2.6}
                    fillDirection="btt"
                    progress={bar.progress}
                    outlineEnd={0.55}
                    fillStart={0.32}
                  />
                ) : null}

                {isDeficit && deficitP > 0.001 ? (
                  <g>
                    <g
                      transform={`translate(${bx + 6}, ${costWallY + 2}) scale(${((barW - 12) / 140).toFixed(4)}, ${(deficitH / 120).toFixed(4)})`}
                    >
                      <SketchPathGroup
                        strokePaths={[]}
                        fillPaths={axisSketch.deficitHachure[boilSeed].fillPaths}
                        progress={deficitP}
                        fillProgress={deficitP}
                        fillOpacity={0.62}
                      />
                    </g>
                    <DrawRect
                      x={bx + 6}
                      y={costWallY + 2}
                      width={barW - 12}
                      height={deficitH}
                      fill="none"
                      stroke={colors.red}
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      fillDirection="btt"
                      progress={deficitP}
                    />
                    <DrawSvgText
                      x={cx}
                      y={(costWallY + targetTopY) / 2 + 8}
                      clipX={bx + 4}
                      clipY={(costWallY + targetTopY) / 2 - 20}
                      clipWidth={barW - 8}
                      clipHeight={38}
                      progress={stageProgress(deficitP, 0.35, 1.0)}
                      textAnchor="middle"
                      fontFamily={fonts.number}
                      fontSize={22}
                      fontWeight={700}
                      fill={colors.red}
                      style={TABULAR_NUMS}
                    >
                      {bar.badge}
                    </DrawSvgText>
                  </g>
                ) : null}

                {bar.progress > 0.3 ? (
                  <DrawSvgText
                    x={cx}
                    y={by + 34}
                    clipX={bx}
                    clipY={by + 8}
                    clipWidth={barW}
                    clipHeight={36}
                    progress={stageProgress(bar.progress, 0.3, 0.65)}
                    textAnchor="middle"
                    fontFamily={fonts.number}
                    fontSize={20}
                    fontWeight={700}
                    fill={colors.paper}
                    style={TABULAR_NUMS}
                  >
                    {formatCents(Math.round(bar.revenueCents * bar.progress), {showDecimals: false})}
                  </DrawSvgText>
                ) : null}

                {!isDeficit && bar.progress > 0.72 ? (
                  <g>
                    <SketchAnnotation
                      id={`be-ok-check-${i}`}
                      variant="checkmark"
                      x={cx - 88}
                      y={targetTopY - 40}
                      width={26}
                      height={26}
                      color={colors.green}
                      progress={stageProgress(bar.progress, 0.72, 1.0)}
                      boilSeed={boilSeed}
                      strokeWidth={4}
                    />
                    <DrawSvgText
                      x={cx + 12}
                      y={targetTopY - 18}
                      clipX={cx - 60}
                      clipY={targetTopY - 42}
                      clipWidth={150}
                      clipHeight={32}
                      progress={stageProgress(bar.progress, 0.76, 1.0)}
                      textAnchor="middle"
                      fontFamily={fonts.hand}
                      fontSize={22}
                      fill={colors.green}
                    >
                      {bar.badge}
                    </DrawSvgText>
                  </g>
                ) : null}

                <DrawSvgText
                  x={cx}
                  y={plotBottom + 32}
                  clipX={cx - slotW / 2}
                  clipY={plotBottom + 8}
                  clipWidth={slotW}
                  clipHeight={32}
                  progress={xLabelP}
                  textAnchor="middle"
                  fontFamily={fonts.number}
                  fontSize={20}
                  fontWeight={700}
                  fill={colors.ink}
                  style={TABULAR_NUMS}
                >
                  {bar.label}
                </DrawSvgText>
                <DrawSvgText
                  x={cx}
                  y={plotBottom + 56}
                  clipX={cx - slotW / 2}
                  clipY={plotBottom + 34}
                  clipWidth={slotW}
                  clipHeight={32}
                  progress={stageProgress(xLabelP, 0.25, 1.0)}
                  textAnchor="middle"
                  fontFamily={fonts.hand}
                  fontSize={20}
                  fill={colors.inkMuted}
                >
                  {bar.sub}
                </DrawSvgText>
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
          const boxTopY = Math.max(plotTop + 12, Math.min(plotBottom - 90, totalTopY - 38));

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

              <DrawLine
                x1={stackX + stackW + 8}
                y1={totalTopY}
                x2={stackX + stackW + 48}
                y2={totalTopY}
                stroke={isProfit ? colors.green : colors.red}
                strokeWidth={2.6}
                progress={calloutP}
              />
              <DrawRect
                x={stackX + stackW + 48}
                y={boxTopY}
                width={216}
                height={78}
                rx={6}
                fill={isProfit ? '#E8F5EC' : colors.cardBg}
                stroke={isProfit ? colors.green : colors.red}
                strokeWidth={2.6}
                progress={calloutP}
              />
              <DrawSvgText
                x={stackX + stackW + 64}
                y={boxTopY + 26}
                clipX={stackX + stackW + 52}
                clipY={boxTopY + 4}
                clipWidth={206}
                clipHeight={30}
                progress={stageProgress(calloutP, 0.35, 1.0)}
                fontFamily={fonts.hand}
                fontSize={19}
                fill={colors.inkMuted}
                style={TABULAR_NUMS}
              >
                {clampedSold} SEATS SOLD
              </DrawSvgText>
              <DrawSvgText
                x={stackX + stackW + 64}
                y={boxTopY + 62}
                clipX={stackX + stackW + 52}
                clipY={boxTopY + 34}
                clipWidth={206}
                clipHeight={40}
                progress={stageProgress(calloutP, 0.5, 1.0)}
                fontFamily={fonts.number}
                fontSize={29}
                fontWeight={700}
                fill={isProfit ? colors.green : colors.red}
                style={TABULAR_NUMS}
              >
                {formatCents(currentPnl, {showSign: true, showDecimals: false})}
              </DrawSvgText>

              <DrawSvgText
                x={stackX + stackW / 2}
                y={plotBottom + 32}
                clipX={stackX - 20}
                clipY={plotBottom + 8}
                clipWidth={stackW + 40}
                clipHeight={32}
                progress={xLabelP}
                textAnchor="middle"
                fontFamily={fonts.number}
                fontSize={19}
                fontWeight={700}
                fill={colors.ink}
                style={TABULAR_NUMS}
              >
                REV: {formatCents(currentRev, {showDecimals: false})}
              </DrawSvgText>
              <DrawSvgText
                x={stackX + stackW / 2}
                y={plotBottom + 56}
                clipX={stackX - 20}
                clipY={plotBottom + 34}
                clipWidth={stackW + 40}
                clipHeight={32}
                progress={stageProgress(xLabelP, 0.25, 1.0)}
                textAnchor="middle"
                fontFamily={fonts.hand}
                fontSize={19}
                fill={colors.inkMuted}
              >
                Buckets Q → K → M → B → Y
              </DrawSvgText>
            </g>
          );
        })()
      )}

      {/* Hand-drawn RoughJS Y axis (bottom-to-top) and X axis (left-to-right) drawn over plot */}
      <SketchPathGroup
        strokePaths={axisSketch.yAxis[boilSeed]}
        progress={stageProgress(axesP, 0, 0.6)}
      />
      <SketchPathGroup
        strokePaths={axisSketch.xAxis[boilSeed]}
        progress={stageProgress(axesP, 0.35, 1.0)}
      />
    </svg>
  );
};
