import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME, PAPER_BUCKET_COLORS, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {
  BREAK_EVEN_SEAT_NUMBER,
  SEAT_COLUMNS,
  SEAT_ROWS,
  SOLD_SEATS,
  getBucketForSeatIndex,
  type FareBucketCode,
} from '../data/flightMath';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {
  buildBoilVariants,
  buildCurvedArrowData,
  buildRoughEllipsePaths,
  buildRoughHighlighterPath,
  buildRoughRectPaths,
  evolveRoughStroke,
} from '../lib/roughPaths';
import rough from 'roughjs';

export interface SeatGridProps {
  readonly mode: 'wireframe' | 'hook-row14' | 'flat140' | 'buckets';
  readonly soldSeats: number;
  readonly orientation?: 'horizontal' | 'vertical';
  readonly zoomRow14Progress?: number; // 0..1
  readonly activeBucket?: FareBucketCode | null;
  readonly highlightSeat149Progress?: number; // 0..1
  readonly showUnsoldOverlay?: boolean;
  readonly seat140Opacity?: number;
  readonly seat680Opacity?: number;
  readonly gapBadgeOpacity?: number;
  readonly boilSeed?: BoilSeed;
  readonly width?: number;
  readonly height?: number;
  readonly style?: React.CSSProperties;
}

const ROW_MARKERS = new Set([1, 5, 10, 14, 15, 20, 25, 30]);

export const SeatGrid: React.FC<SeatGridProps> = ({
  mode,
  soldSeats,
  orientation = 'horizontal',
  zoomRow14Progress = 0,
  activeBucket = null,
  highlightSeat149Progress = 0,
  showUnsoldOverlay = false,
  seat140Opacity = 1,
  seat680Opacity = 1,
  gapBadgeOpacity = 0,
  boilSeed = 1,
  width,
  height,
  style,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const clampedSold = Math.max(0, Math.min(SOLD_SEATS, Math.floor(soldSeats)));
  const zoom = Math.max(0, Math.min(1, zoomRow14Progress));
  const pulse149 = Math.max(0, Math.min(1, highlightSeat149Progress));

  const isHorizontal = orientation === 'horizontal';
  const vw = isHorizontal ? 1360 : 520;
  const vh = isHorizontal ? 430 : 1080;
  const outWidth = width ?? vw;
  const outHeight = height ?? vh;

  const pitch = isHorizontal ? 38 : 30;
  const seatW = isHorizontal ? 28 : 52;
  const seatH = isHorizontal ? 34 : 21;
  const aisleGap = isHorizontal ? 44 : 74;
  const seatGap = isHorizontal ? 8 : 10;

  const cabinStart = isHorizontal ? 110 : 96;
  const cabinCrossStart = isHorizontal ? 86 : 72;

  const getSeatCoords = (rowIdx: number, colIdx: number) => {
    const colOffset = colIdx < 3 ? colIdx * (seatW + seatGap) : colIdx * (seatW + seatGap) + aisleGap;
    if (isHorizontal) {
      return {
        x: cabinStart + rowIdx * pitch,
        y: cabinCrossStart + (colIdx < 3 ? colIdx * (seatH + seatGap) : colIdx * (seatH + seatGap) + aisleGap),
        w: seatW,
        h: seatH,
      };
    }
    return {
      x: cabinCrossStart + colOffset,
      y: cabinStart + rowIdx * pitch,
      w: seatW,
      h: seatH,
    };
  };

  // Precompute RoughJS airplane silhouette (fuselage + wings + tail fin) across 3 boil seeds
  const planeSketch = useMemo(() => {
    const bodyD = isHorizontal
      ? `M 36 ${vh / 2} C 50 96, 92 66, 128 66 L 1254 66 C 1304 66, 1344 126, 1348 ${vh / 2} C 1344 ${vh - 126}, 1304 ${vh - 66}, 1254 ${vh - 66} L 128 ${vh - 66} C 92 ${vh - 66}, 50 ${vh - 96}, 36 ${vh / 2} Z`
      : `M ${vw / 2} 22 C 110 38, 60 76, 60 112 L 60 996 C 60 1034, 118 1062, ${vw / 2} 1066 C ${vw - 118} 1062, ${vw - 60} 1034, ${vw - 60} 996 L ${vw - 60} 112 C ${vw - 60} 76, ${vw - 110} 38, ${vw / 2} 22 Z`;

    const wingTopD = isHorizontal ? `M 470 66 L 620 4 L 705 4 L 625 66 Z` : `M 60 440 L 6 540 L 6 600 L 60 560 Z`;
    const wingBotD = isHorizontal ? `M 470 ${vh - 66} L 620 ${vh - 4} L 705 ${vh - 4} L 625 ${vh - 66} Z` : `M ${vw - 60} 440 L ${vw - 6} 540 L ${vw - 6} 600 L ${vw - 60} 560 Z`;
    const tailTopD = isHorizontal ? `M 1190 66 L 1278 16 L 1318 16 L 1268 68 Z` : `M 60 940 L 18 1015 L 64 1018 Z`;
    const tailBotD = isHorizontal ? `M 1190 ${vh - 66} L 1278 ${vh - 16} L 1318 ${vh - 16} L 1268 ${vh - 68} Z` : `M ${vw - 60} 940 L ${vw - 18} 1015 L ${vw - 64} 1018 Z`;

    const variants = buildBoilVariants((seed) => {
      const gen = rough.generator();
      const wingOpts = {stroke: colors.ink, strokeWidth: 2.2, roughness: 1.2, bowing: 0.9, fill: 'rgba(31,35,40,0.04)', fillStyle: 'solid' as const, seed};
      const bodyOpts = {stroke: colors.ink, strokeWidth: 3.2, roughness: 1.15, bowing: 0.9, fill: colors.cardBg, fillStyle: 'solid' as const, seed: seed + 11};
      return {
        body: gen.toPaths(gen.path(bodyD, bodyOpts)),
        wings: [
          ...gen.toPaths(gen.path(wingTopD, wingOpts)),
          ...gen.toPaths(gen.path(wingBotD, wingOpts)),
          ...gen.toPaths(gen.path(tailTopD, wingOpts)),
          ...gen.toPaths(gen.path(tailBotD, wingOpts)),
        ],
      };
    });

    // Callout sketch boxes + curved arrows for Row 14 Hook (exact target centers computed from post-zoom transform below)
    const box14A = buildBoilVariants((seed) =>
      buildRoughRectPaths({
        id: 'sg-14a-box',
        x: isHorizontal ? 128 : 14,
        y: isHorizontal ? 46 : 368,
        width: isHorizontal ? 310 : 214,
        height: isHorizontal ? 114 : 104,
        stroke: colors.skyPen,
        strokeWidth: 3.4,
        seed,
      })
    );
    const hl14A = buildBoilVariants((seed) =>
      buildRoughHighlighterPath({
        id: 'sg-14a-hl',
        x1: isHorizontal ? 150 : 30,
        y1: isHorizontal ? 124 : 438,
        x2: isHorizontal ? 298 : 162,
        y2: isHorizontal ? 122 : 436,
        stroke: colors.skyPen,
        strokeWidth: 36,
        seed,
      })
    );
    const box14B = buildBoilVariants((seed) =>
      buildRoughRectPaths({
        id: 'sg-14b-box',
        x: isHorizontal ? 924 : 292,
        y: isHorizontal ? 132 : 368,
        width: isHorizontal ? 310 : 214,
        height: isHorizontal ? 114 : 104,
        stroke: colors.red,
        strokeWidth: 3.4,
        seed,
      })
    );
    const hl14B = buildBoilVariants((seed) =>
      buildRoughHighlighterPath({
        id: 'sg-14b-hl',
        x1: isHorizontal ? 948 : 310,
        y1: isHorizontal ? 210 : 438,
        x2: isHorizontal ? 1098 : 444,
        y2: isHorizontal ? 208 : 436,
        stroke: colors.amber,
        strokeWidth: 38,
        seed,
      })
    );
    const gapCircle = buildBoilVariants((seed) =>
      buildRoughEllipsePaths({
        id: 'sg-gap-circle',
        cx: isHorizontal ? 680 : 260,
        cy: isHorizontal ? 372 : 668,
        width: isHorizontal ? 364 : 292,
        height: 68,
        stroke: colors.red,
        strokeWidth: 3.4,
        roughness: 1.4,
        seed,
      })
    );

    return {variants, box14A, hl14A, box14B, hl14B, gapCircle};
  }, [isHorizontal, vw, vh, colors.ink, colors.cardBg, colors.skyPen, colors.red, colors.amber]);

  // Row 14 center for clean zoom that stays framed inside the cabin panel
  const row14Pos = getSeatCoords(13, 0);
  const row14BPos = getSeatCoords(13, 1);
  const row14CenterX = isHorizontal ? row14Pos.x + seatW / 2 : vw / 2;
  const row14CenterY = isHorizontal ? vh / 2 : row14Pos.y + seatH / 2;
  const scaleFactor = mode === 'hook-row14' ? 1 + zoom * (isHorizontal ? 0.62 : 0.48) : 1;
  const tx = mode === 'hook-row14' ? (vw / 2 - row14CenterX) * zoom : 0;
  const ty = mode === 'hook-row14' ? (vh / 2 - row14CenterY) * zoom : 0;

  // Map any SVG cabin coordinate through the exact same group transform
  const projectPt = (x: number, y: number) => ({
    x: vw / 2 + scaleFactor * (x - vw / 2 + tx),
    y: vh / 2 + scaleFactor * (y - vh / 2 + ty),
  });
  const tip14A = isHorizontal
    ? projectPt(row14Pos.x - 4, row14Pos.y + seatH / 2)
    : projectPt(row14Pos.x + seatW / 2, row14Pos.y - 4);
  const tip14B = isHorizontal
    ? projectPt(row14BPos.x + seatW + 4, row14BPos.y + seatH / 2)
    : projectPt(row14BPos.x + seatW / 2, row14BPos.y - 4);

  const arrow14A = useMemo(
    () =>
      buildBoilVariants((seed) => {
        const sx = isHorizontal ? 442 : 122;
        const sy = isHorizontal ? 104 : 476;
        const mx = (sx + tip14A.x) / 2;
        const my = Math.min(sy, tip14A.y) - 24;
        return buildCurvedArrowData({
          id: 'sg-arr-14a-dyn',
          spineD: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${tip14A.x.toFixed(1)} ${tip14A.y.toFixed(1)}`,
          tipX: tip14A.x,
          tipY: tip14A.y,
          angleRad: Math.atan2(tip14A.y - my, tip14A.x - mx),
          stroke: colors.skyPen,
          strokeWidth: 3.4,
          seed,
        });
      }),
    [isHorizontal, tip14A.x, tip14A.y, colors.skyPen]
  );

  const arrow14B = useMemo(
    () =>
      buildBoilVariants((seed) => {
        const sx = isHorizontal ? 920 : 398;
        const sy = isHorizontal ? 188 : 476;
        const mx = (sx + tip14B.x) / 2;
        const my = Math.min(sy, tip14B.y) - 18;
        return buildCurvedArrowData({
          id: 'sg-arr-14b-dyn',
          spineD: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${tip14B.x.toFixed(1)} ${tip14B.y.toFixed(1)}`,
          tipX: tip14B.x,
          tipY: tip14B.y,
          angleRad: Math.atan2(tip14B.y - my, tip14B.x - mx),
          stroke: colors.red,
          strokeWidth: 3.4,
          seed,
        });
      }),
    [isHorizontal, tip14B.x, tip14B.y, colors.red]
  );

  let seat149Center = {x: 0, y: 0};
  const seats: React.ReactNode[] = [];

  for (let r = 0; r < SEAT_ROWS; r += 1) {
    const rowNum = r + 1;
    const isRow14 = rowNum === 14;

    for (let c = 0; c < 6; c += 1) {
      const seatNum = r * 6 + c + 1;
      const colLetter = SEAT_COLUMNS[c] ?? 'A';
      const coords = getSeatCoords(r, c);
      const is14A = isRow14 && colLetter === 'A';
      const is14B = isRow14 && colLetter === 'B';
      const is149 = seatNum === BREAK_EVEN_SEAT_NUMBER;

      if (is149) {
        seat149Center = {x: coords.x + coords.w / 2, y: coords.y + coords.h / 2};
      }

      const bucketCode = getBucketForSeatIndex(seatNum);
      let fill: string = colors.paper;
      let stroke: string = 'rgba(31, 35, 40, 0.36)';
      let strokeWidth = 1.4;
      let fillOpacity = 1;

      if (mode === 'wireframe') {
        fill = colors.paper;
        stroke = 'rgba(31, 35, 40, 0.58)';
        strokeWidth = 1.6;
      } else if (mode === 'hook-row14') {
        if (is14A) {
          fill = colors.skyPen;
          stroke = colors.ink;
          strokeWidth = 2.6;
          fillOpacity = 0.25 + seat140Opacity * 0.72;
        } else if (is14B) {
          fill = colors.amber;
          stroke = colors.red;
          strokeWidth = 2.6;
          fillOpacity = 0.25 + seat680Opacity * 0.72;
        } else {
          fill = colors.paper;
          stroke = isRow14 ? colors.ink : 'rgba(31, 35, 40, 0.22)';
          fillOpacity = isRow14 ? 0.95 : 0.6;
        }
      } else if (mode === 'flat140') {
        if (seatNum <= clampedSold) {
          fill = colors.skyPen;
          stroke = colors.ink;
          fillOpacity = 0.82;
        } else {
          fill = colors.unsold;
          stroke = colors.red;
          strokeWidth = 1.5;
        }
      } else {
        if (seatNum <= clampedSold) {
          if (is149 && pulse149 > 0.05) {
            fill = colors.green;
            stroke = colors.ink;
            strokeWidth = 2.6;
          } else {
            fill = PAPER_BUCKET_COLORS[bucketCode];
            stroke = activeBucket === bucketCode ? colors.ink : 'rgba(31, 35, 40, 0.62)';
            strokeWidth = activeBucket === bucketCode ? 2 : 1.1;
          }
          fillOpacity = activeBucket && activeBucket !== bucketCode && !(is149 && pulse149 > 0.05) ? 0.78 : 0.94;
        } else if (showUnsoldOverlay && seatNum > SOLD_SEATS) {
          fill = colors.unsold;
          stroke = colors.red;
          strokeWidth = 1.4;
        } else {
          fill = colors.paper;
          stroke = 'rgba(31, 35, 40, 0.26)';
        }
      }

      seats.push(
        <rect
          key={seatNum}
          x={coords.x}
          y={coords.y}
          width={coords.w}
          height={coords.h}
          rx={4}
          fill={fill}
          fillOpacity={fillOpacity}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    }

    if (ROW_MARKERS.has(rowNum)) {
      const markerColor = mode === 'hook-row14' && isRow14 ? colors.red : colors.inkMuted;
      if (isHorizontal) {
        seats.push(
          <text
            key={`row-${rowNum}`}
            x={cabinStart + r * pitch + seatW / 2}
            y={56}
            textAnchor="middle"
            fontFamily={fonts.hand}
            fontSize={isRow14 && mode === 'hook-row14' ? 22 : 16}
            fill={markerColor}
          >
            {rowNum}
          </text>
        );
      } else {
        seats.push(
          <text
            key={`row-${rowNum}`}
            x={38}
            y={cabinStart + r * pitch + seatH / 2 + 6}
            textAnchor="middle"
            fontFamily={fonts.hand}
            fontSize={isRow14 && mode === 'hook-row14' ? 22 : 17}
            fill={markerColor}
          >
            {rowNum}
          </text>
        );
      }
    }
  }

  const colLabels = SEAT_COLUMNS.map((letter, idx) => {
    const p = getSeatCoords(0, idx);
    return isHorizontal ? (
      <text
        key={`col-${letter}`}
        x={76}
        y={p.y + p.h / 2 + 6}
        textAnchor="middle"
        fontFamily={fonts.hand}
        fontSize={20}
        fill={colors.inkMuted}
      >
        {letter}
      </text>
    ) : (
      <text
        key={`col-${letter}`}
        x={p.x + p.w / 2}
        y={72}
        textAnchor="middle"
        fontFamily={fonts.hand}
        fontSize={20}
        fill={colors.inkMuted}
      >
        {letter}
      </text>
    );
  });

  const seat149Circle = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughEllipsePaths({
          id: 'seat-149-circle',
          cx: seat149Center.x,
          cy: seat149Center.y,
          width: 64,
          height: 64,
          stroke: colors.green,
          strokeWidth: 4,
          roughness: 1.4,
          seed,
        })
      ),
    [seat149Center.x, seat149Center.y, colors.green]
  );

  const curPlane = planeSketch.variants[boilSeed];
  const hookVisible = mode === 'hook-row14' && zoom > 0.35;
  const hookOpacity = Math.min(1, Math.max(0, (zoom - 0.35) / 0.4));

  return (
    <svg
      width={outWidth}
      height={outHeight}
      viewBox={`0 0 ${vw} ${vh}`}
      style={{display: 'block', overflow: 'hidden', borderRadius: 10, ...style}}
      role="img"
      aria-label="Hand-drawn 30-row 180-seat airplane cabin layout"
    >
      <defs>
        <linearGradient
          id="seat149-paper-grad"
          gradientUnits="userSpaceOnUse"
          x1={seat149Center.x - 36}
          y1={seat149Center.y}
          x2={seat149Center.x + 36}
          y2={seat149Center.y}
        >
          <stop offset="0%" stopColor={colors.green} />
          <stop offset="100%" stopColor={colors.skyPen} />
        </linearGradient>
      </defs>

      <g
        transform={`translate(${vw / 2}, ${vh / 2}) scale(${scaleFactor.toFixed(4)}) translate(${(-vw / 2 + tx).toFixed(2)}, ${(-vh / 2 + ty).toFixed(2)})`}
      >
        {curPlane.wings.map((entry, idx) => (
          <path
            key={`wing-${boilSeed}-${idx}`}
            d={entry.d}
            fill={entry.fill === 'none' ? 'none' : entry.fill}
            stroke={entry.stroke === 'none' ? 'none' : entry.stroke}
            strokeWidth={entry.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {curPlane.body.map((entry, idx) => (
          <path
            key={`body-${boilSeed}-${idx}`}
            d={entry.d}
            fill={entry.fill === 'none' ? 'none' : entry.fill}
            stroke={entry.stroke === 'none' ? 'none' : entry.stroke}
            strokeWidth={entry.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}

        {/* Dashed pencil aisle centerline */}
        {isHorizontal ? (
          <line
            x1={108}
            y1={cabinCrossStart + 3 * seatH + 2 * seatGap + aisleGap / 2}
            x2={1252}
            y2={cabinCrossStart + 3 * seatH + 2 * seatGap + aisleGap / 2}
            stroke={colors.pencil}
            strokeWidth={2}
            strokeDasharray="10 8"
          />
        ) : (
          <line
            x1={cabinCrossStart + 3 * seatW + 2 * seatGap + aisleGap / 2}
            y1={96}
            x2={cabinCrossStart + 3 * seatW + 2 * seatGap + aisleGap / 2}
            y2={992}
            stroke={colors.pencil}
            strokeWidth={2}
            strokeDasharray="10 8"
          />
        )}

        {colLabels}
        {seats}

        {/* Hand-drawn green circle around Seat #149 */}
        {pulse149 > 0.02 && mode === 'buckets' ? (
          <g>
            {seat149Circle[boilSeed].map((p) => {
              const ev = evolveRoughStroke(p.d, Math.min(1, pulse149 * 1.4));
              if (!ev.visible) return null;
              return (
                <path
                  key={p.key}
                  d={p.d}
                  fill="none"
                  stroke="url(#seat149-paper-grad)"
                  strokeWidth={p.strokeWidth}
                  strokeDasharray={ev.strokeDasharray}
                  strokeDashoffset={ev.strokeDashoffset}
                  strokeLinecap="round"
                />
              );
            })}
            <rect
              x={seat149Center.x - 108}
              y={seat149Center.y - 86}
              width={216}
              height={42}
              rx={6}
              fill={colors.cardBg}
              stroke={colors.green}
              strokeWidth={2.6}
            />
            <text
              x={seat149Center.x}
              y={seat149Center.y - 59}
              textAnchor="middle"
              fontFamily={fonts.hand}
              fontSize={22}
              fill={colors.green}
              style={TABULAR_NUMS}
            >
              SEAT #149 · +$110!
            </text>
          </g>
        ) : null}
      </g>

      {/* Hand-drawn Row 14 Hook Callouts outside zoom transform so ink stays crisp */}
      {hookVisible ? (
        <g opacity={hookOpacity}>
          {/* 14A Callout */}
          <g opacity={seat140Opacity}>
            <rect
              x={isHorizontal ? 128 : 14}
              y={isHorizontal ? 46 : 368}
              width={isHorizontal ? 310 : 214}
              height={isHorizontal ? 114 : 104}
              rx={6}
              fill={colors.cardBg}
            />
            {planeSketch.hl14A[boilSeed].map((p) => (
              <path
                key={p.key}
                d={p.d}
                fill="none"
                stroke={p.stroke}
                strokeWidth={p.strokeWidth}
                strokeOpacity={0.22}
                strokeLinecap="butt"
              />
            ))}
            {planeSketch.box14A[boilSeed].strokePaths.map((p) => {
              const ev = evolveRoughStroke(p.d, seat140Opacity);
              if (!ev.visible) return null;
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
                />
              );
            })}
            <text
              x={isHorizontal ? 152 : 30}
              y={isHorizontal ? 84 : 402}
              fontFamily={fonts.hand}
              fontSize={24}
              fill={colors.skyPen}
            >
              SEAT 14A · WINDOW
            </text>
            <text
              x={isHorizontal ? 152 : 30}
              y={isHorizontal ? 139 : 454}
              fontFamily={fonts.number}
              fontSize={isHorizontal ? 48 : 42}
              fontWeight={700}
              fill={colors.ink}
              style={TABULAR_NUMS}
            >
              $140
            </text>
            {[...arrow14A[boilSeed].shaftPaths, ...arrow14A[boilSeed].headPaths].map((p) => {
              const ev = evolveRoughStroke(p.d, seat140Opacity);
              if (!ev.visible) return null;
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
                />
              );
            })}
          </g>

          {/* 14B Callout */}
          <g opacity={seat680Opacity}>
            <rect
              x={isHorizontal ? 924 : 292}
              y={isHorizontal ? 132 : 368}
              width={isHorizontal ? 310 : 214}
              height={isHorizontal ? 114 : 104}
              rx={6}
              fill={colors.cardBg}
            />
            {planeSketch.hl14B[boilSeed].map((p) => (
              <path
                key={p.key}
                d={p.d}
                fill="none"
                stroke={p.stroke}
                strokeWidth={p.strokeWidth}
                strokeOpacity={0.34}
                strokeLinecap="butt"
              />
            ))}
            {planeSketch.box14B[boilSeed].strokePaths.map((p) => {
              const ev = evolveRoughStroke(p.d, seat680Opacity);
              if (!ev.visible) return null;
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
                />
              );
            })}
            <text
              x={isHorizontal ? 948 : 308}
              y={isHorizontal ? 170 : 402}
              fontFamily={fonts.hand}
              fontSize={24}
              fill={colors.red}
            >
              SEAT 14B · MIDDLE
            </text>
            <text
              x={isHorizontal ? 948 : 308}
              y={isHorizontal ? 225 : 454}
              fontFamily={fonts.number}
              fontSize={isHorizontal ? 48 : 42}
              fontWeight={700}
              fill={colors.red}
              style={TABULAR_NUMS}
            >
              $680
            </text>
            {[...arrow14B[boilSeed].shaftPaths, ...arrow14B[boilSeed].headPaths].map((p) => {
              const ev = evolveRoughStroke(p.d, seat680Opacity);
              if (!ev.visible) return null;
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
                />
              );
            })}
          </g>

          {/* Red-circled gap badge */}
          {gapBadgeOpacity > 0.02 ? (
            <g opacity={gapBadgeOpacity}>
              <ellipse
                cx={isHorizontal ? 680 : 260}
                cy={isHorizontal ? 372 : 668}
                rx={isHorizontal ? 176 : 142}
                ry={32}
                fill={colors.cardBg}
                fillOpacity={0.96}
              />
              {planeSketch.gapCircle[boilSeed].map((p) => {
                const ev = evolveRoughStroke(p.d, gapBadgeOpacity);
                if (!ev.visible) return null;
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
                  />
                );
              })}
              <text
                x={isHorizontal ? 680 : 260}
                y={isHorizontal ? 380 : 676}
                textAnchor="middle"
                fontFamily={fonts.hand}
                fontSize={isHorizontal ? 30 : 25}
                fill={colors.red}
                style={TABULAR_NUMS}
              >
                +$540 GAP (4.86×)!
              </text>
            </g>
          ) : null}
        </g>
      ) : null}
    </svg>
  );
};
