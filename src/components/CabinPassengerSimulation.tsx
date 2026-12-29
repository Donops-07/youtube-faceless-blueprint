import React, {useMemo} from 'react';
import {Easing, interpolate, spring} from 'remotion';
import {CLAMP, DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughRectPaths} from '../lib/roughPaths';

export interface CabinPassengerSimulationProps {
  readonly frame: number;
  readonly fps: number;
  readonly boilSeed: BoilSeed;
  readonly seat14BPriceFrame: number;
  readonly seat14APriceFrame: number;
}

const CloudShape: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly scale?: number;
  readonly fill?: string;
  readonly stroke?: string;
}> = ({x, y, scale = 1, fill = '#FFFFFF', stroke = 'rgba(31, 35, 40, 0.25)'}) => (
  <path
    d="M 0 18 C -10 18, -14 6, -4 2 C -4 -10, 12 -16, 22 -8 C 30 -18, 48 -14, 52 -2 C 64 -2, 66 18, 52 18 Z"
    fill={fill}
    stroke={stroke}
    strokeWidth={2}
    strokeLinejoin="round"
    transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale})`}
  />
);

export const CabinPassengerSimulation: React.FC<CabinPassengerSimulationProps> = ({
  frame,
  fps,
  boilSeed,
  seat14BPriceFrame,
  seat14APriceFrame,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const W = 920;
  const H = 560;
  const CABIN_Y = 104;
  const CABIN_H = 436;

  const frameVariants = useMemo(
    () =>
      buildBoilVariants((seed) => ({
        outer: buildRoughRectPaths({
          id: 'cabin-sim-outer-v2',
          x: 16,
          y: CABIN_Y,
          width: W - 32,
          height: CABIN_H,
          stroke: colors.ink,
          strokeWidth: 4,
          roughness: 1.05,
          seed,
        }),
        overhead1: buildRoughRectPaths({
          id: 'cabin-sim-bin1-v2',
          x: 252,
          y: CABIN_Y + 14,
          width: 288,
          height: 54,
          stroke: colors.ink,
          strokeWidth: 2.2,
          roughness: 0.85,
          seed,
        }),
        overhead2: buildRoughRectPaths({
          id: 'cabin-sim-bin2-v2',
          x: 558,
          y: CABIN_Y + 14,
          width: 312,
          height: 54,
          stroke: colors.ink,
          strokeWidth: 2.2,
          roughness: 0.85,
          seed,
        }),
      })),
    [colors.ink]
  );

  const v = frameVariants[boilSeed];

  // Continuous live cruise motion
  const cloudDrift1 = 220 - ((frame * 1.45) % 270);
  const cloudDrift2 = 250 - ((frame * 0.85 + 120) % 290);
  const cloudDrift3 = 230 - ((frame * 2.05 + 60) % 280);
  const wingBob = Math.sin(frame * 0.08) * 2.6;
  const breathA = Math.sin(frame * 0.11) * 2.1;
  const breathB = Math.sin(frame * 0.11 + 1.4) * 1.9;
  const blinkA = frame % 96 >= 90 && frame % 96 <= 93;
  const blinkB = frame % 112 >= 106 && frame % 112 <= 109;
  const steamShift = (frame * 0.09) % 1;

  // Reveal order: $680 over 14B FIRST, then $140 over 14A triggers 14B shock + WAIT... $140?!
  const pop14B = spring({
    frame: Math.max(0, frame - seat14BPriceFrame),
    fps,
    config: {damping: 12, stiffness: 210, mass: 0.72},
  });
  const pop14A = spring({
    frame: Math.max(0, frame - seat14APriceFrame),
    fps,
    config: {damping: 12, stiffness: 210, mass: 0.72},
  });
  const show14BTag = frame >= seat14BPriceFrame;
  const show14ATag = frame >= seat14APriceFrame;
  const isShocked = frame >= seat14APriceFrame + 4;
  const bubblePop = spring({
    frame: Math.max(0, frame - (seat14APriceFrame + 6)),
    fps,
    config: {damping: 12, stiffness: 215, mass: 0.68},
  });

  // Symmetrical 2-seat geometry: Seat 14A (left) + shared armrest + Seat 14B (right)
  const seat14AX = 268;
  const seat14BX = 588;
  const seatW = 242;
  const seatTopY = 216;
  const seatH = 260;
  const cxA = seat14AX + seatW / 2; // 389
  const cxB = seat14BX + seatW / 2; // 709

  return (
    <div style={{position: 'relative', width: W, height: H}}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Animated airplane cabin showing passengers in Seats 14A ($140) and 14B ($680) side by side"
        style={{display: 'block', width: '100%', height: '100%', overflow: 'visible'}}
      >
        <defs>
          <clipPath id="cabin-window-clip-v2">
            <rect x={58} y={208} width={154} height={224} rx={76} />
          </clipPath>
        </defs>

        {/* ========== PRICE TAGS POPPING ABOVE CHARACTERS (14B $680 FIRST, THEN 14A $140) ========== */}
        {show14ATag ? (
          <g
            transform={`translate(${cxA}, 52) scale(${(0.7 + 0.3 * Math.min(1.08, pop14A)).toFixed(3)}) rotate(-2)`}
            opacity={Math.min(1, pop14A * 2)}
          >
            <rect x={-96} y={-40} width={192} height={74} rx={14} fill="#E0F2FE" stroke={colors.skyPen} strokeWidth={4.5} />
            <polygon points="-14,34 14,34 0,52" fill="#E0F2FE" stroke={colors.skyPen} strokeWidth={4} strokeLinejoin="round" />
            <rect x={-16} y={28} width={32} height={10} fill="#E0F2FE" />
            <text x={0} y={16} textAnchor="middle" fontFamily={fonts.number} fontSize={50} fontWeight={700} fill={colors.skyPen} style={TABULAR_NUMS}>
              $140
            </text>
          </g>
        ) : null}

        {show14BTag ? (
          <g
            transform={`translate(${cxB}, 52) scale(${(0.7 + 0.3 * Math.min(1.08, pop14B)).toFixed(3)}) rotate(2)`}
            opacity={Math.min(1, pop14B * 2)}
          >
            <rect x={-98} y={-40} width={196} height={74} rx={14} fill="#FEF2F2" stroke={colors.red} strokeWidth={4.5} />
            <polygon points="-14,34 14,34 0,52" fill="#FEF2F2" stroke={colors.red} strokeWidth={4} strokeLinejoin="round" />
            <rect x={-16} y={28} width={32} height={10} fill="#FEF2F2" />
            <text x={0} y={16} textAnchor="middle" fontFamily={fonts.number} fontSize={50} fontWeight={700} fill={colors.red} style={TABULAR_NUMS}>
              $680
            </text>
          </g>
        ) : null}

        {/* ========== CLEAN CABIN INTERIOR BACKGROUND ========== */}
        <rect x={18} y={CABIN_Y + 2} width={W - 36} height={CABIN_H - 42} rx={10} fill="#F5EFE3" />
        {/* Subtle vertical panel seams */}
        <line x1={236} y1={184} x2={236} y2={500} stroke="rgba(31, 35, 40, 0.12)" strokeWidth={2} />
        <line x1={549} y1={184} x2={549} y2={500} stroke="rgba(31, 35, 40, 0.10)" strokeWidth={1.5} strokeDasharray="6 6" />

        {/* Clean overhead bins */}
        <rect x={254} y={CABIN_Y + 16} width={284} height={50} rx={7} fill="#EAE2D3" />
        <rect x={560} y={CABIN_Y + 16} width={308} height={50} rx={7} fill="#EAE2D3" />
        {[...v.overhead1.strokePaths, ...v.overhead2.strokePaths].map((p) => (
          <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" />
        ))}
        <rect x={372} y={CABIN_Y + 54} width={48} height={8} rx={4} fill="#CBD5E1" stroke={colors.ink} strokeWidth={1.6} />
        <rect x={690} y={CABIN_Y + 54} width={48} height={8} rx={4} fill="#CBD5E1" stroke={colors.ink} strokeWidth={1.6} />

        {/* Minimal reading-light strip */}
        <rect x={246} y={178} width={630} height={14} rx={4} fill="#DFD7C8" stroke={colors.ink} strokeWidth={1.5} />
        {[389, 709].map((lx) => (
          <circle key={lx} cx={lx} cy={185} r={3.5} fill="#FEF08A" stroke={colors.ink} strokeWidth={1.2} />
        ))}

        {/* ========== LIVE ANIMATED OVER-WING WINDOW ========== */}
        <rect x={48} y={198} width={174} height={244} rx={86} fill="#E5DEC9" stroke={colors.ink} strokeWidth={3.4} />
        <g clipPath="url(#cabin-window-clip-v2)">
          <rect x={58} y={208} width={154} height={224} fill="#C7E4FE" />
          <rect x={58} y={336} width={154} height={96} fill="#E4F2FE" />
          <circle cx={98} cy={248} r={20} fill="#FEF3C7" stroke="rgba(245, 158, 11, 0.35)" strokeWidth={2} />
          <CloudShape x={cloudDrift2} y={266} scale={0.78} fill="#F8FAFC" />
          <CloudShape x={cloudDrift1} y={310} scale={0.95} fill="#FFFFFF" />
          <CloudShape x={cloudDrift3} y={364} scale={1.15} fill="#FFFFFF" />
          <g transform={`translate(14, ${(wingBob + 74).toFixed(2)})`}>
            <path d="M 88 292 L 154 292 C 166 292, 166 318, 152 318 L 88 318 Z" fill="#CBD5E1" stroke={colors.ink} strokeWidth={2} />
            <ellipse cx={152} cy={305} rx={6} ry={12} fill="#475569" stroke={colors.ink} strokeWidth={1.6} />
            <path d="M 40 318 L 194 268 L 194 282 L 40 342 Z" fill="#F8FAFC" stroke={colors.ink} strokeWidth={2.4} strokeLinejoin="round" />
            <line x1={82} y1={314} x2={176} y2={278} stroke="rgba(31, 35, 40, 0.35)" strokeWidth={1.6} strokeDasharray="6 4" />
            <path d="M 182 272 L 194 246 L 198 274 Z" fill={colors.red} stroke={colors.ink} strokeWidth={1.8} strokeLinejoin="round" />
          </g>
          <line x1={76} y1={226} x2={126} y2={276} stroke="rgba(255,255,255,0.6)" strokeWidth={6} strokeLinecap="round" />
          <line x1={72} y1={250} x2={96} y2={274} stroke="rgba(255,255,255,0.5)" strokeWidth={3} strokeLinecap="round" />
        </g>
        <rect x={58} y={208} width={154} height={224} rx={76} fill="none" stroke={colors.ink} strokeWidth={3.2} />
        <path d="M 74 226 Q 135 216 196 226" fill="none" stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" />

        {/* ========== CABIN FLOOR ========== */}
        <rect x={18} y={500} width={W - 36} height={38} rx={4} fill="#DFD5C2" />
        <line x1={18} y1={500} x2={W - 18} y2={500} stroke={colors.ink} strokeWidth={2.6} />

        {/* ========== TWO IDENTICAL ECONOMY SEATS (14A & 14B) ========== */}
        {([
          {label: '14A', x: seat14AX, cx: cxA, seatTint: '#D8E5F2', accent: colors.skyPen},
          {label: '14B', x: seat14BX, cx: cxB, seatTint: '#E8DFD3', accent: colors.red},
        ] as const).map((s) => (
          <g key={s.label}>
            <line x1={s.x + 34} y1={488} x2={s.x + 26} y2={514} stroke={colors.ink} strokeWidth={5.5} strokeLinecap="round" />
            <line x1={s.x + seatW - 34} y1={488} x2={s.x + seatW - 26} y2={514} stroke={colors.ink} strokeWidth={5.5} strokeLinecap="round" />
            <rect
              x={s.x + 8}
              y={seatTopY}
              width={seatW - 16}
              height={seatH}
              rx={30}
              fill={s.seatTint}
              stroke={colors.ink}
              strokeWidth={3.4}
            />
            <rect
              x={s.x + 26}
              y={seatTopY + 18}
              width={seatW - 52}
              height={seatH - 42}
              rx={22}
              fill="none"
              stroke="rgba(31, 35, 40, 0.14)"
              strokeWidth={2}
              strokeDasharray="6 5"
            />
            <path
              d={`M ${s.x + 38} ${seatTopY + 2} L ${s.x + seatW - 38} ${seatTopY + 2} L ${s.x + seatW - 30} ${seatTopY + 56} Q ${s.cx} ${seatTopY + 66} ${s.x + 30} ${seatTopY + 56} Z`}
              fill="#FFFFFF"
              stroke={colors.ink}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <text
              x={s.cx}
              y={seatTopY + 38}
              textAnchor="middle"
              fontFamily={fonts.number}
              fontSize={24}
              fontWeight={700}
              fill={s.accent}
            >
              {s.label}
            </text>
            <rect
              x={s.x}
              y={458}
              width={seatW}
              height={36}
              rx={12}
              fill="#CBD5E1"
              stroke={colors.ink}
              strokeWidth={3.2}
            />
          </g>
        ))}

        {/* ========== PASSENGER 14A (RELAXED WITH COFFEE & HEADPHONES) ========== */}
        <g transform={`translate(0, ${breathA.toFixed(2)})`} opacity={show14ATag ? 1 : 0.78}>
          {show14ATag ? (
            <ellipse cx={cxA} cy={386} rx={118} ry={114} fill="rgba(2, 132, 199, 0.08)" stroke={colors.skyPen} strokeWidth={2.4} strokeDasharray="8 6" />
          ) : null}
          <path d={`M ${cxA - 90} 464 C ${cxA - 90} 386, ${cxA - 56} 356, ${cxA} 356 C ${cxA + 56} 356, ${cxA + 90} 386, ${cxA + 90} 464 Z`} fill="#0284C7" stroke={colors.ink} strokeWidth={3.2} />
          <path d={`M ${cxA - 42} 432 L ${cxA + 42} 432 L ${cxA + 36} 464 L ${cxA - 36} 464 Z`} fill="#0369A1" stroke={colors.ink} strokeWidth={2} />
          <line x1={cxA - 16} y1={364} x2={cxA - 18} y2={402} stroke="#E0F2FE" strokeWidth={3} strokeLinecap="round" />
          <line x1={cxA + 16} y1={364} x2={cxA + 18} y2={402} stroke="#E0F2FE" strokeWidth={3} strokeLinecap="round" />
          <rect x={cxA - 18} y={330} width={36} height={36} rx={10} fill="#F3C7A3" stroke={colors.ink} strokeWidth={2.8} />
          <path d={`M ${cxA - 28} 352 C ${cxA - 28} 376, ${cxA + 28} 376, ${cxA + 28} 352`} fill="none" stroke="#1E293B" strokeWidth={5.5} strokeLinecap="round" />
          <ellipse cx={cxA - 28} cy={352} rx={8.5} ry={11.5} fill="#334155" stroke={colors.ink} strokeWidth={2} />
          <ellipse cx={cxA + 28} cy={352} rx={8.5} ry={11.5} fill="#334155" stroke={colors.ink} strokeWidth={2} />
          <circle cx={cxA} cy={302} r={41} fill="#F3C7A3" stroke={colors.ink} strokeWidth={3.2} />
          <path d={`M ${cxA - 43} 298 C ${cxA - 45} 252, ${cxA - 4} 244, ${cxA + 18} 256 C ${cxA + 38} 252, ${cxA + 46} 276, ${cxA + 42} 298 C ${cxA + 30} 278, ${cxA - 5} 272, ${cxA - 24} 288 Z`} fill="#2B2118" stroke={colors.ink} strokeWidth={2.6} strokeLinejoin="round" />
          {blinkA ? (
            <>
              <line x1={cxA - 22} y1={302} x2={cxA - 9} y2={302} stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round" />
              <line x1={cxA + 9} y1={302} x2={cxA + 22} y2={302} stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx={cxA - 16} cy={302} r={4.4} fill={colors.ink} />
              <circle cx={cxA + 16} cy={302} r={4.4} fill={colors.ink} />
              <circle cx={cxA - 14.5} cy={300.5} r={1.5} fill="#FFFFFF" />
              <circle cx={cxA + 17.5} cy={300.5} r={1.5} fill="#FFFFFF" />
            </>
          )}
          <path d={`M ${cxA - 24} 290 Q ${cxA - 16} 284 ${cxA - 8} 290`} fill="none" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" />
          <path d={`M ${cxA + 8} 290 Q ${cxA + 16} 284 ${cxA + 24} 290`} fill="none" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" />
          <circle cx={cxA - 26} cy={314} r={5.5} fill="rgba(244, 114, 182, 0.35)" />
          <circle cx={cxA + 26} cy={314} r={5.5} fill="rgba(244, 114, 182, 0.35)" />
          <path d={`M ${cxA - 16} 318 Q ${cxA} 332 ${cxA + 16} 318`} fill="none" stroke={colors.ink} strokeWidth={3.2} strokeLinecap="round" />

          {/* Steaming coffee cup */}
          <g transform={`translate(${cxA - 74}, 396) rotate(-6)`}>
            <path d={`M 14 ${(-8 - steamShift * 14).toFixed(1)} Q 8 ${(-16 - steamShift * 14).toFixed(1)} 16 ${(-24 - steamShift * 14).toFixed(1)}`} fill="none" stroke="rgba(31,35,40,0.36)" strokeWidth={2.2} strokeLinecap="round" opacity={1 - steamShift} />
            <path d={`M 26 ${(-4 - steamShift * 14).toFixed(1)} Q 32 ${(-14 - steamShift * 14).toFixed(1)} 24 ${(-24 - steamShift * 14).toFixed(1)}`} fill="none" stroke="rgba(31,35,40,0.30)" strokeWidth={2.2} strokeLinecap="round" opacity={1 - steamShift} />
            <path d="M 4 8 L 36 8 L 32 48 L 8 48 Z" fill="#FFFFFF" stroke={colors.ink} strokeWidth={2.6} strokeLinejoin="round" />
            <path d="M 5.5 22 L 34.5 22 L 33 38 L 7 38 Z" fill="#D4A373" stroke={colors.ink} strokeWidth={2} />
            <rect x={1} y={2} width={38} height={7} rx={3} fill="#E2E8F0" stroke={colors.ink} strokeWidth={2.2} />
            <circle cx={20} cy={38} r={9} fill="#F3C7A3" stroke={colors.ink} strokeWidth={2.4} />
          </g>
        </g>

        {/* ========== PASSENGER 14B (LAPTOP + SHOCKED REACTION WHEN $140 POPS!) ========== */}
        <g transform={`translate(0, ${breathB.toFixed(2)})`}>
          {show14BTag ? (
            <ellipse cx={cxB} cy={386} rx={118} ry={114} fill="rgba(220, 38, 38, 0.08)" stroke={colors.red} strokeWidth={2.6} strokeDasharray="8 6" />
          ) : null}
          <path d={`M ${cxB - 90} 464 C ${cxB - 90} 386, ${cxB - 56} 356, ${cxB} 356 C ${cxB + 56} 356, ${cxB + 90} 386, ${cxB + 90} 464 Z`} fill="#1E293B" stroke={colors.ink} strokeWidth={3.2} />
          <polygon points={`${cxB - 24},358 ${cxB + 24},358 ${cxB},412`} fill="#FFFFFF" stroke={colors.ink} strokeWidth={2} />
          <polygon points={`${cxB - 5},360 ${cxB + 5},360 ${cxB + 10},406 ${cxB},420 ${cxB - 10},406`} fill={colors.red} stroke={colors.ink} strokeWidth={1.6} />
          <rect x={cxB - 18} y={330} width={36} height={36} rx={10} fill="#D99E73" stroke={colors.ink} strokeWidth={2.8} />
          <circle cx={cxB} cy={302} r={41} fill="#D99E73" stroke={colors.ink} strokeWidth={3.2} />
          <path d={`M ${cxB - 41} 298 C ${cxB - 41} 254, ${cxB + 39} 252, ${cxB + 41} 298 C ${cxB + 25} 276, ${cxB - 16} 274, ${cxB - 41} 298 Z`} fill="#1F2328" stroke={colors.ink} strokeWidth={2.6} strokeLinejoin="round" />

          {blinkB && !isShocked ? (
            <>
              <line x1={cxB - 22} y1={302} x2={cxB - 9} y2={302} stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round" />
              <line x1={cxB + 9} y1={302} x2={cxB + 22} y2={302} stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx={cxB - 16} cy={302} r={isShocked ? 7.5 : 4.4} fill={isShocked ? '#FFFFFF' : colors.ink} stroke={colors.ink} strokeWidth={isShocked ? 2.2 : 0} />
              <circle cx={cxB + 16} cy={302} r={isShocked ? 7.5 : 4.4} fill={isShocked ? '#FFFFFF' : colors.ink} stroke={colors.ink} strokeWidth={isShocked ? 2.2 : 0} />
              {isShocked ? (
                <>
                  <circle cx={cxB - 19} cy={303} r={3.4} fill={colors.ink} />
                  <circle cx={cxB + 13} cy={303} r={3.4} fill={colors.ink} />
                </>
              ) : null}
            </>
          )}

          {isShocked ? (
            <>
              <path d={`M ${cxB - 26} 284 Q ${cxB - 16} 273 ${cxB - 6} 284`} fill="none" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
              <path d={`M ${cxB + 6} 284 Q ${cxB + 16} 273 ${cxB + 26} 284`} fill="none" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
              <ellipse cx={cxB} cy={323} rx={8.5} ry={10.5} fill="#7F1D1D" stroke={colors.ink} strokeWidth={2.6} />
              <path d={`M ${cxB + 46} 272 C ${cxB + 54} 286, ${cxB + 52} 296, ${cxB + 46} 296 C ${cxB + 40} 296, ${cxB + 38} 286, ${cxB + 46} 272 Z`} fill="#38BDF8" stroke={colors.ink} strokeWidth={2} />
              <g stroke={colors.red} strokeWidth={3.4} strokeLinecap="round">
                <line x1={cxB - 48} y1={262} x2={cxB - 64} y2={246} />
                <line x1={cxB - 32} y1={246} x2={cxB - 38} y2={228} />
                <line x1={cxB + 46} y1={250} x2={cxB + 62} y2={236} />
              </g>
            </>
          ) : (
            <>
              <line x1={cxB - 24} y1={289} x2={cxB - 8} y2={289} stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" />
              <line x1={cxB + 8} y1={289} x2={cxB + 24} y2={289} stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" />
              <line x1={cxB - 12} y1={322} x2={cxB + 12} y2={322} stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round" />
            </>
          )}

          {/* Open silver laptop */}
          <g transform={`translate(${cxB - 64}, 410)`}>
            <rect x={0} y={0} width={128} height={54} rx={6} fill="#E2E8F0" stroke={colors.ink} strokeWidth={2.8} />
            <rect x={8} y={6} width={112} height={42} rx={3} fill="#FFFFFF" stroke="rgba(31,35,40,0.22)" strokeWidth={1.5} />
            <circle cx={64} cy={27} r={8} fill="#94A3B8" opacity={0.45} />
            <path d="M -8 54 L 136 54 L 142 66 L -14 66 Z" fill="#CBD5E1" stroke={colors.ink} strokeWidth={2.4} strokeLinejoin="round" />
          </g>
        </g>

        {/* ========== SHARED GOLDEN ARMREST ========== */}
        <g>
          <rect x={532} y={422} width={34} height={24} rx={8} fill={colors.amber} stroke={colors.ink} strokeWidth={3} />
          <rect x={541} y={446} width={16} height={40} rx={4} fill="#64748B" stroke={colors.ink} strokeWidth={2.4} />
        </g>

        {/* Comic speech bubble cleanly between 14A & 14B headrests */}
        {bubblePop > 0.02 ? (
          <g
            transform={`translate(458, 178) scale(${Math.min(1.06, bubblePop).toFixed(3)})`}
            opacity={Math.min(1, bubblePop * 2)}
          >
            <path
              d="M 0 12 Q 0 0 12 0 L 170 0 Q 182 0 182 12 L 182 44 Q 182 56 170 56 L 146 56 L 196 86 L 122 56 L 12 56 Q 0 56 0 44 Z"
              fill="#FFFFFF"
              stroke={colors.red}
              strokeWidth={3.4}
              strokeLinejoin="round"
            />
            <text x={91} y={36} textAnchor="middle" fontFamily={fonts.number} fontSize={23} fontWeight={700} fill={colors.red}>
              WAIT... $140?!
            </text>
          </g>
        ) : null}

        {/* Outer hand-drawn RoughJS cabin frame */}
        {v.outer.strokePaths.map((p) => (
          <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
    </div>
  );
};

export interface CruisingJetSimulationProps {
  readonly frame: number; // local frame starting at 0 when Act 2 opens
  readonly boilSeed: BoilSeed;
}

export const CruisingJetSimulation: React.FC<CruisingJetSimulationProps> = ({frame, boilSeed}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const W = 1520;
  const H = 470;

  const boxVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRectPaths({
          id: 'cruising-jet-frame',
          x: 8,
          y: 8,
          width: W - 16,
          height: H - 16,
          stroke: colors.ink,
          strokeWidth: 3.6,
          roughness: 1.05,
          seed,
        })
      ),
    [colors.ink]
  );

  const v = boxVariants[boilSeed];
  const floatY = Math.sin(frame * 0.065) * 7.5;
  const pitchDeg = Math.cos(frame * 0.055) * 0.85;
  const fanSpin = (frame * 18) % 360;

  // Parallax clouds scrolling right-to-left across the sky
  const farClouds = [
    {x: 1580 - ((frame * 2.1 + 120) % 1840), y: 90, s: 1.15},
    {x: 1580 - ((frame * 2.1 + 780) % 1840), y: 156, s: 0.9},
    {x: 1580 - ((frame * 2.1 + 1320) % 1840), y: 74, s: 1.05},
  ];
  const nearClouds = [
    {x: 1620 - ((frame * 4.4 + 240) % 1920), y: 342, s: 1.55},
    {x: 1620 - ((frame * 4.4 + 980) % 1920), y: 382, s: 1.8},
    {x: 1620 - ((frame * 4.4 + 1560) % 1920), y: 326, s: 1.35},
  ];

  // Enter smoothly from left side on first 22 frames
  const enterX = interpolate(frame, [0, 24], [-90, 0], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const calloutOp = interpolate(frame, [16, 36], [0, 1], CLAMP);

  // 18 passenger windows along fuselage
  const windows = Array.from({length: 18}, (_, i) => i);

  return (
    <div style={{width: W, height: H, position: 'relative', borderRadius: 12, overflow: 'hidden'}}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Animated side-profile commercial jetliner cruising above the clouds with pilot and seated passengers visible"
        style={{display: 'block', width: '100%', height: '100%'}}
      >
        <defs>
          <clipPath id="jet-sky-clip">
            <rect x={10} y={10} width={W - 20} height={H - 20} rx={10} />
          </clipPath>
        </defs>

        <g clipPath="url(#jet-sky-clip)">
          {/* Soft paper sky */}
          <rect x={10} y={10} width={W - 20} height={H - 20} fill="#DCEFFE" />
          <rect x={10} y={310} width={W - 20} height={150} fill="#EDF6FF" />

          {/* Distant clouds */}
          {farClouds.map((c, idx) => (
            <CloudShape key={`far-${idx}`} x={c.x} y={c.y} scale={c.s} fill="rgba(255,255,255,0.78)" stroke="rgba(31,35,40,0.16)" />
          ))}

          {/* Animated Commercial Narrowbody Jetliner */}
          <g transform={`translate(${(270 + enterX).toFixed(1)}, ${(148 + floatY).toFixed(1)}) rotate(${pitchDeg.toFixed(2)} 480 90)`}>
            {/* Contrail dashed lines trailing behind tail & engine */}
            <line x1={-320} y1={134} x2={340} y2={134} stroke="rgba(255,255,255,0.9)" strokeWidth={8} strokeDasharray="34 18" strokeDashoffset={frame * 9} strokeLinecap="round" />
            <line x1={-280} y1={152} x2={380} y2={152} stroke="rgba(255,255,255,0.65)" strokeWidth={4} strokeDasharray="24 22" strokeDashoffset={frame * 11} strokeLinecap="round" />

            {/* Upright vertical tail fin */}
            <path
              d="M 80 70 L 20 -58 L 96 -58 L 194 70 Z"
              fill={colors.skyPen}
              stroke={colors.ink}
              strokeWidth={3.6}
              strokeLinejoin="round"
            />
            <path d="M 48 -14 L 116 -14 L 146 28 L 62 28 Z" fill={colors.amber} stroke={colors.ink} strokeWidth={2} />
            <text x={96} y={14} textAnchor="middle" fontFamily={fonts.number} fontSize={20} fontWeight={700} fill={colors.ink}>
              DL-180
            </text>

            {/* Rear horizontal stabilizer */}
            <path d="M 28 96 L -12 110 L 42 122 L 112 108 Z" fill="#CBD5E1" stroke={colors.ink} strokeWidth={2.8} strokeLinejoin="round" />

            {/* Main Fuselage Body */}
            <path
              d="M 44 102 C 44 68, 120 62, 180 62 L 772 62 C 856 62, 932 96, 948 124 C 950 144, 916 154, 836 154 L 154 154 C 94 154, 44 134, 44 102 Z"
              fill="#FFFDF9"
              stroke={colors.ink}
              strokeWidth={3.8}
              strokeLinejoin="round"
            />

            {/* Airline cheatline stripe */}
            <path d="M 74 114 L 882 114 L 916 122 L 88 122 Z" fill={colors.skyPen} />
            <path d="M 78 123 L 906 123 L 914 128 L 86 128 Z" fill={colors.amber} />

            {/* Cockpit Window + Visible Pilot Silhouette */}
            <path
              d="M 812 72 L 862 72 C 884 72, 900 84, 906 96 L 812 96 Z"
              fill="#1E293B"
              stroke={colors.ink}
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            {/* Tiny pilot head & captain hat peeking inside cockpit */}
            <circle cx={856} cy={88} r={6} fill="#F3C7A3" />
            <path d="M 848 82 L 864 82 L 861 76 L 850 76 Z" fill="#0F172A" />
            <rect x={858} y={81} width={9} height={2.5} fill={colors.amber} />

            {/* 18 Passenger Windows with tiny silhouettes inside! */}
            {windows.map((i) => {
              const wx = 196 + i * 32;
              const occupied = i % 5 !== 4;
              return (
                <g key={i}>
                  <rect
                    x={wx}
                    y={82}
                    width={16}
                    height={22}
                    rx={7}
                    fill={occupied ? '#BAE6FD' : '#E2E8F0'}
                    stroke={colors.ink}
                    strokeWidth={1.8}
                  />
                  {occupied ? (
                    <circle cx={wx + 8} cy={95} r={4.2} fill={i % 3 === 0 ? '#1E293B' : i % 3 === 1 ? '#7C2D12' : '#334155'} />
                  ) : null}
                </g>
              );
            })}

            {/* Door outlines */}
            <rect x={156} y={76} width={24} height={54} rx={5} fill="none" stroke="rgba(31,35,40,0.45)" strokeWidth={1.8} />
            <rect x={776} y={76} width={24} height={54} rx={5} fill="none" stroke="rgba(31,35,40,0.45)" strokeWidth={1.8} />

            {/* Swept Main Wing */}
            <path
              d="M 416 126 L 606 126 L 470 198 L 352 198 Z"
              fill="#E2E8F0"
              stroke={colors.ink}
              strokeWidth={3.2}
              strokeLinejoin="round"
            />

            {/* Under-wing Turbofan Engine */}
            <g transform="translate(490, 152)">
              <rect x={0} y={0} width={98} height={46} rx={18} fill="#F8FAFC" stroke={colors.ink} strokeWidth={3} />
              <ellipse cx={92} cy={23} rx={10} ry={21} fill="#334155" stroke={colors.ink} strokeWidth={2.5} />
              {/* Subtle spinning blade shimmer */}
              <g transform={`translate(92, 23) rotate(${fanSpin})`}>
                <line x1={0} y1={-15} x2={0} y2={15} stroke="#94A3B8" strokeWidth={2} />
                <line x1={-6} y1={0} x2={6} y2={0} stroke="#94A3B8" strokeWidth={2} />
              </g>
              <rect x={14} y={6} width={20} height={34} rx={4} fill={colors.amber} opacity={0.65} />
            </g>
          </g>

          {/* Near foreground clouds drifting faster */}
          {nearClouds.map((c, idx) => (
            <CloudShape key={`near-${idx}`} x={c.x} y={c.y} scale={c.s} fill="#FFFFFF" stroke="rgba(31,35,40,0.22)" />
          ))}

          {/* Pinned sketchbook spec tags */}
          <g opacity={calloutOp}>
            <g transform="translate(52, 42)">
              <rect x={0} y={0} width={236} height={58} rx={10} fill="#FFFDF7" stroke={colors.ink} strokeWidth={2.6} />
              <text x={118} y={25} textAnchor="middle" fontFamily={fonts.hand} fontSize={20} fill={colors.inkMuted}>
                ALTITUDE · SPEED
              </text>
              <text x={118} y={48} textAnchor="middle" fontFamily={fonts.number} fontSize={20} fontWeight={700} fill={colors.skyPen} style={TABULAR_NUMS}>
                FL350 · 540 MPH
              </text>
            </g>

            <g transform="translate(1196, 40)">
              <rect x={0} y={0} width={274} height={66} rx={10} fill="#FEF2F2" stroke={colors.red} strokeWidth={3} />
              <text x={137} y={27} textAnchor="middle" fontFamily={fonts.hand} fontSize={21} fill={colors.inkMuted}>
                FIXED BILL BEFORE BOARDING
              </text>
              <text x={137} y={54} textAnchor="middle" fontFamily={fonts.number} fontSize={26} fontWeight={700} fill={colors.red} style={TABULAR_NUMS}>
                $32,400 LOCKED IN
              </text>
            </g>

            <g transform="translate(566, 390)">
              <rect x={0} y={0} width={388} height={52} rx={10} fill="#FEF3C7" stroke={colors.ink} strokeWidth={2.8} />
              <text x={194} y={34} textAnchor="middle" fontFamily={fonts.number} fontSize={24} fontWeight={700} fill={colors.ink} style={TABULAR_NUMS}>
                180 SEATS · 30 ROWS × 6
              </text>
            </g>
          </g>
        </g>

        {/* RoughJS outer frame */}
        {v.strokePaths.map((p) => (
          <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
    </div>
  );
};
