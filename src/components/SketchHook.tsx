import React, {useMemo} from 'react';
import {Easing, interpolate, spring} from 'remotion';
import {CLAMP, DRAWN_AIRPLANE_THEME} from '../config/drawnAirplaneTheme';
import {SOLD_SEATS, TOTAL_SEATS} from '../data/flightMath';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughRectPaths} from '../lib/roughPaths';
import {CabinPassengerSimulation} from './CabinPassengerSimulation';
import {SketchAnnotation} from './sketch/SketchAnnotation';

export interface SketchHookCues {
  readonly beat1Start: number;
  readonly seat14BPricePop: number;
  readonly seat14APricePop: number;
  readonly sameTagFrame: number;
  readonly beat2Start: number;
  readonly theyreNotStampFrame: number;
  readonly beat3Start: number;
  readonly losingMoneyStampFrame: number;
}

export interface SketchHookProps {
  readonly frame: number;
  readonly fps: number;
  readonly boilSeed: BoilSeed;
  readonly cues: SketchHookCues;
}

const TapeStrip: React.FC<{readonly rotate?: number}> = ({rotate = -2}) => (
  <div
    style={{
      position: 'absolute',
      top: -14,
      left: '50%',
      width: 132,
      height: 26,
      backgroundColor: 'rgba(245, 232, 188, 0.88)',
      border: '1.5px solid rgba(31, 35, 40, 0.22)',
      borderRadius: 2,
      transform: `translateX(-50%) rotate(${rotate}deg)`,
      pointerEvents: 'none',
    }}
  />
);

/**
 * Beat 3 minimal spoiler-free cabin seat grid:
 * 180 seats in a clean rounded airplane silhouette (143 neutral slate, 10 amber
 * seats that pop/fade out into red X outlines, 27 empty dashed outlines).
 * Zero bucket labels, zero numbers, zero legend, zero cost wall.
 */
const CleanCabinGrid180: React.FC<{
  readonly vanishedCount: number; // 0..10
  readonly boilSeed: BoilSeed;
}> = ({vanishedCount, boilSeed}) => {
  const {colors} = DRAWN_AIRPLANE_THEME;
  const W = 1120;
  const H = 370;
  const ROWS = 6;
  const cellW = 30;
  const cellH = 38;
  const aisleGap = 38;
  const startX = 110;
  const startY = 52;

  const hullVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRectPaths({
          id: 'clean-hook-cabin-hull',
          x: 24,
          y: 20,
          width: W - 48,
          height: H - 40,
          stroke: colors.ink,
          strokeWidth: 4,
          roughness: 1.0,
          seed,
        })
      ),
    [colors.ink]
  );

  const hv = hullVariants[boilSeed];
  const amberStart = SOLD_SEATS - 10 + 1; // 144..153
  const cutoffSeat = SOLD_SEATS - vanishedCount;

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{display: 'block', width: '100%', height: 'auto'}}
      aria-label="Packed 180-seat airplane cabin losing ten expensive seats"
    >
      {/* Subtle rounded fuselage wing hints */}
      <path d="M 380 20 L 455 -8 L 535 -8 L 495 20 Z" fill="rgba(31, 35, 40, 0.05)" stroke={colors.ink} strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M 380 350 L 455 378 L 535 378 L 495 350 Z" fill="rgba(31, 35, 40, 0.05)" stroke={colors.ink} strokeWidth={2.5} strokeLinejoin="round" />

      {/* Clean white paper interior */}
      <rect x={26} y={22} width={W - 52} height={H - 44} rx={36} fill={colors.cardBg} />

      {/* All 180 seats (zero letters, zero spoilers) */}
      {Array.from({length: TOTAL_SEATS}, (_, idx) => {
        const seatNum = idx + 1;
        const c = Math.floor(idx / ROWS);
        const r = idx % ROWS;
        const x = startX + c * cellW;
        const y = startY + r * cellH + (r >= 3 ? aisleGap : 0);

        const isAmber = seatNum >= amberStart && seatNum <= SOLD_SEATS;
        const isVanished = isAmber && seatNum > cutoffSeat;
        const isUnsold = seatNum > SOLD_SEATS;

        if (isUnsold) {
          return (
            <rect
              key={seatNum}
              x={x}
              y={y}
              width={cellW - 6}
              height={cellH - 8}
              rx={4}
              fill="none"
              stroke="rgba(31, 35, 40, 0.18)"
              strokeWidth={1.2}
              strokeDasharray="3 3"
            />
          );
        }

        if (isVanished) {
          return (
            <g key={seatNum}>
              <rect
                x={x}
                y={y}
                width={cellW - 6}
                height={cellH - 8}
                rx={4}
                fill="#FEF2F2"
                stroke={colors.red}
                strokeWidth={2.4}
                strokeDasharray="4 3"
              />
              <line x1={x + 4} y1={y + 4} x2={x + cellW - 10} y2={y + cellH - 12} stroke={colors.red} strokeWidth={3} strokeLinecap="round" />
              <line x1={x + cellW - 10} y1={y + 4} x2={x + 4} y2={y + cellH - 12} stroke={colors.red} strokeWidth={3} strokeLinecap="round" />
            </g>
          );
        }

        return (
          <rect
            key={seatNum}
            x={x}
            y={y}
            width={cellW - 6}
            height={cellH - 8}
            rx={4}
            fill={isAmber ? colors.amber : '#CBD5E1'}
            stroke={colors.ink}
            strokeWidth={isAmber ? 2.2 : 1.2}
          />
        );
      })}

      {/* Outer RoughJS fuselage frame */}
      {hv.strokePaths.map((p) => (
        <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
};

export const SketchHook: React.FC<SketchHookProps> = ({frame, fps, boilSeed, cues}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;

  const mythCardVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRectPaths({
          id: 'clean-myth-card',
          x: 6,
          y: 6,
          width: 768,
          height: 428,
          stroke: colors.ink,
          strokeWidth: 4,
          roughness: 1.05,
          seed,
        })
      ),
    [colors.ink]
  );

  // ==================== BEAT 1: 14B ($680) -> 14A ($140) -> SAME LEGROOM · SAME FLIGHT ====================
  if (frame < cues.beat2Start) {
    const enter = spring({
      frame: Math.max(0, frame - cues.beat1Start),
      fps,
      config: {damping: 15, stiffness: 155, mass: 0.85},
    });
    const tagPop = spring({
      frame: Math.max(0, frame - cues.sameTagFrame),
      fps,
      config: {damping: 14, stiffness: 185, mass: 0.72},
    });

    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 30,
        }}
      >
        <div
          style={{
            width: 1000,
            height: 608,
            transform: `scale(${(0.95 + 0.05 * Math.min(1.02, enter)).toFixed(3)})`,
            opacity: Math.min(1, enter * 1.6),
          }}
        >
          <CabinPassengerSimulation
            frame={frame}
            fps={fps}
            boilSeed={boilSeed}
            seat14BPriceFrame={cues.seat14BPricePop}
            seat14APriceFrame={cues.seat14APricePop}
          />
        </div>

        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {frame >= cues.sameTagFrame ? (
            <div
              style={{
                backgroundColor: colors.cardBg,
                border: `3.5px solid ${colors.ink}`,
                borderRadius: 999,
                padding: '10px 38px',
                fontFamily: fonts.number,
                fontSize: 28,
                fontWeight: 700,
                letterSpacing: '0.09em',
                color: colors.ink,
                opacity: Math.min(1, tagPop * 1.8),
                transform: `translateY(${((1 - Math.min(1, tagPop)) * 18).toFixed(1)}px)`,
              }}
            >
              SAME LEGROOM · SAME FLIGHT
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // ==================== BEAT 2: SINGLE TILTED CARD + RED "THEY'RE NOT" STAMP ====================
  if (frame < cues.beat3Start) {
    const wipe = interpolate(frame, [cues.beat2Start, cues.beat2Start + 7], [0, 1], {
      ...CLAMP,
      easing: Easing.out(Easing.cubic),
    });
    const strikeProg = interpolate(frame, [cues.theyreNotStampFrame - 6, cues.theyreNotStampFrame + 8], [0, 1], {
      ...CLAMP,
      easing: Easing.out(Easing.cubic),
    });
    const stampProg = spring({
      frame: Math.max(0, frame - cues.theyreNotStampFrame),
      fps,
      config: {damping: 11, stiffness: 225, mass: 0.72},
    });
    const mv = mythCardVariants[boilSeed];

    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: wipe,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 780,
            height: 440,
            backgroundColor: colors.cardBg,
            borderRadius: 14,
            transform: `translateY(${((1 - wipe) * 28).toFixed(1)}px) rotate(-1.6deg)`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
            padding: '44px 48px',
          }}
        >
          <TapeStrip rotate={2.5} />
          <svg
            width={780}
            height={440}
            viewBox="0 0 780 440"
            style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
            aria-hidden="true"
          >
            {mv.strokePaths.map((p) => (
              <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </svg>

          {/* Single bold focal doodle: dice + rigged $? tag */}
          <svg width={280} height={164} viewBox="0 0 280 164" aria-hidden="true">
            <g transform="translate(38, 28) rotate(-12)">
              <rect x={0} y={0} width={96} height={96} rx={16} fill="#FEF3C7" stroke={colors.ink} strokeWidth={4.5} />
              <circle cx={26} cy={26} r={8} fill={colors.ink} />
              <circle cx={70} cy={70} r={8} fill={colors.ink} />
              <circle cx={48} cy={48} r={8} fill={colors.ink} />
            </g>
            <g transform="translate(140, 32) rotate(14)">
              <path d="M0 26 L32 0 L118 0 L118 84 L32 84 Z" fill="#FEE2E2" stroke={colors.ink} strokeWidth={4.5} strokeLinejoin="round" />
              <circle cx={30} cy={42} r={8} fill={colors.cardBg} stroke={colors.ink} strokeWidth={3.2} />
              <text x={74} y={59} textAnchor="middle" fontFamily={fonts.number} fontSize={48} fontWeight={700} fill={colors.red}>
                $?
              </text>
            </g>
          </svg>

          <div
            style={{
              fontFamily: fonts.headline,
              fontSize: 68,
              fontWeight: 700,
              color: colors.ink,
              textAlign: 'center',
              lineHeight: 1.04,
            }}
          >
            The Airline Is Cheating You
          </div>

          {/* Red X slash across card */}
          {strikeProg > 0.01 ? (
            <svg
              width={780}
              height={440}
              viewBox="0 0 780 440"
              style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
              aria-hidden="true"
            >
              <SketchAnnotation
                id="myth-clean-x"
                variant="strike-x"
                x={120}
                y={40}
                width={540}
                height={344}
                color={colors.red}
                progress={strikeProg}
                boilSeed={boilSeed}
                strokeWidth={11}
              />
            </svg>
          ) : null}

          {/* Heavy red rubber stamp: THEY'RE NOT */}
          {frame >= cues.theyreNotStampFrame ? (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '41%',
                transform: `translate(-50%, -50%) rotate(-7deg) scale(${(1.52 - 0.52 * Math.min(1.06, stampProg)).toFixed(3)})`,
                opacity: Math.min(1, stampProg * 2),
                backgroundColor: 'rgba(254, 242, 242, 0.96)',
                border: `7px solid ${colors.red}`,
                borderRadius: 16,
                padding: '12px 42px',
                pointerEvents: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              <span
                style={{
                  fontFamily: fonts.number,
                  fontSize: 64,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: colors.red,
                }}
              >
                THEY&apos;RE NOT
              </span>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // ==================== BEAT 3: CLEAN PACKED CABIN - 10 SEATS -> "LOSING MONEY" STAMP ====================
  const wipe3 = interpolate(frame, [cues.beat3Start, cues.beat3Start + 7], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const vanishCount = Math.round(
    interpolate(frame, [cues.beat3Start + 8, Math.max(cues.beat3Start + 32, cues.losingMoneyStampFrame - 4)], [0, 10], {
      ...CLAMP,
      easing: Easing.inOut(Easing.cubic),
    })
  );
  const stampLoss = spring({
    frame: Math.max(0, frame - cues.losingMoneyStampFrame),
    fps,
    config: {damping: 11, stiffness: 220, mass: 0.72},
  });
  const joltDecay =
    frame >= cues.losingMoneyStampFrame && frame < cues.losingMoneyStampFrame + 12
      ? 1 - (frame - cues.losingMoneyStampFrame) / 12
      : 0;
  const joltX = joltDecay > 0 ? Math.sin((frame - cues.losingMoneyStampFrame) * 2.5) * 6 * joltDecay : 0;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 38,
        opacity: wipe3,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 1180,
          transform: `translate(${joltX.toFixed(1)}px, ${((1 - wipe3) * 26).toFixed(1)}px)`,
        }}
      >
        <CleanCabinGrid180 vanishedCount={vanishCount} boilSeed={boilSeed} />
      </div>

      <div style={{height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        {frame >= cues.losingMoneyStampFrame ? (
          <div
            style={{
              transform: `rotate(-3deg) scale(${(1.48 - 0.48 * Math.min(1.06, stampLoss)).toFixed(3)})`,
              opacity: Math.min(1, stampLoss * 2),
              backgroundColor: '#FEF2F2',
              border: `8px solid ${colors.red}`,
              borderRadius: 16,
              padding: '16px 56px',
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                fontFamily: fonts.number,
                fontSize: 66,
                fontWeight: 700,
                letterSpacing: '0.07em',
                color: colors.red,
              }}
            >
              LOSING MONEY
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
};
