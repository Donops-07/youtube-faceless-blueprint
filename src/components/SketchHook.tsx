import React, {useMemo} from 'react';
import {Easing, interpolate, spring} from 'remotion';
import rough from 'roughjs';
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
 * Beat 3 minimal spoiler-free 180-seat airplane silhouette:
 * Full unclipped narrowbody outline (rounded nose cone, swept wings, engine
 * nacelles, horizontal stabilizers, dorsal tail fin) with deterministic solid
 * fills + lightweight RoughJS stroke-only overlay for zero flicker.
 */
export const CleanCabinGrid180: React.FC<{
  readonly vanishedCount: number; // 0..10
  readonly boilSeed: BoilSeed;
}> = ({vanishedCount, boilSeed}) => {
  const {colors} = DRAWN_AIRPLANE_THEME;
  const W = 1560;
  const H = 660;
  const ROWS = 6;
  const cellW = 31;
  const seatW = 25;
  const cellH = 31;
  const seatH = 25;
  const aisleGap = 32;
  const startX = 272;
  const startY = 226;

  // Deterministic smooth silhouette paths with generous padding inside 1560x660
  const bodyD =
    'M 42 330 C 44 264, 118 200, 240 200 L 1230 200 C 1345 200, 1456 266, 1516 320 C 1522 325, 1522 335, 1516 340 C 1456 394, 1345 460, 1230 460 L 240 460 C 118 460, 44 396, 42 330 Z';
  const wingTopD = 'M 540 204 L 825 32 L 896 38 L 764 204 Z';
  const wingBotD = 'M 540 456 L 825 628 L 896 622 L 764 456 Z';
  const tailTopD = 'M 1312 254 L 1454 134 L 1510 140 L 1438 282 Z';
  const tailBotD = 'M 1312 406 L 1454 526 L 1510 520 L 1438 378 Z';
  const tailFinD = 'M 1296 330 C 1348 318, 1430 318, 1508 326 L 1508 334 C 1430 342, 1348 342, 1296 330 Z';

  // Stroke-only RoughJS overlay precomputed across 3 boil seeds (never solid fill -> zero flicker)
  const planeSketchVariants = useMemo(
    () =>
      buildBoilVariants((seed) => {
        const gen = rough.generator();
        const bodyOpts = {
          stroke: colors.ink,
          strokeWidth: 2.0,
          roughness: 0.7,
          bowing: 0.5,
          fill: 'none',
          disableMultiStroke: true,
          seed,
        };
        const wingOpts = {
          stroke: colors.ink,
          strokeWidth: 1.6,
          roughness: 0.65,
          bowing: 0.45,
          fill: 'none',
          disableMultiStroke: true,
          seed: seed + 17,
        };
        return {
          body: gen.toPaths(gen.path(bodyD, bodyOpts)),
          wings: [
            ...gen.toPaths(gen.path(wingTopD, wingOpts)),
            ...gen.toPaths(gen.path(wingBotD, wingOpts)),
            ...gen.toPaths(gen.path(tailTopD, wingOpts)),
            ...gen.toPaths(gen.path(tailBotD, wingOpts)),
          ],
        };
      }),
    [colors.ink]
  );

  const pv = planeSketchVariants[boilSeed];
  const amberStart = SOLD_SEATS - 10 + 1; // 144..153
  const cutoffSeat = SOLD_SEATS - vanishedCount;

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{display: 'block', width: '100%', height: 'auto', overflow: 'visible'}}
      aria-label="Packed 180-seat airplane losing ten expensive seats"
    >
      {/* Deterministic swept main wings, engine nacelles & tail stabilizers */}
      <g>
        <path d={wingTopD} fill="#EFEAE0" stroke={colors.ink} strokeWidth={3.2} strokeLinejoin="round" />
        <path d={wingBotD} fill="#EFEAE0" stroke={colors.ink} strokeWidth={3.2} strokeLinejoin="round" />
        <path d={tailTopD} fill="#EFEAE0" stroke={colors.ink} strokeWidth={3.0} strokeLinejoin="round" />
        <path d={tailBotD} fill="#EFEAE0" stroke={colors.ink} strokeWidth={3.0} strokeLinejoin="round" />

        {/* Subtle wing flap seam lines */}
        <line x1={620} y1={170} x2={866} y2={48} stroke="rgba(31, 35, 40, 0.22)" strokeWidth={1.8} strokeDasharray="7 5" />
        <line x1={620} y1={490} x2={866} y2={612} stroke="rgba(31, 35, 40, 0.22)" strokeWidth={1.8} strokeDasharray="7 5" />

        {/* Under-wing engine nacelles */}
        <rect x={572} y={132} width={68} height={32} rx={13} fill="#CBD5E1" stroke={colors.ink} strokeWidth={2.6} />
        <line x1={588} y1={134} x2={588} y2={162} stroke="rgba(31, 35, 40, 0.3)" strokeWidth={2} />
        <rect x={572} y={496} width={68} height={32} rx={13} fill="#CBD5E1" stroke={colors.ink} strokeWidth={2.6} />
        <line x1={588} y1={498} x2={588} y2={526} stroke="rgba(31, 35, 40, 0.3)" strokeWidth={2} />

        {/* Subtle RoughJS stroke overlay on wings & stabilizers */}
        {pv.wings.map((entry, idx) => (
          <path
            key={`wing-r-${boilSeed}-${idx}`}
            d={entry.d}
            fill="none"
            stroke={entry.stroke}
            strokeWidth={entry.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </g>

      {/* Main fuselage smooth deterministic fill + crisp ink outline */}
      <path d={bodyD} fill={colors.cardBg} stroke={colors.ink} strokeWidth={3.8} strokeLinejoin="round" />

      {/* Cockpit windshield arcs cleanly inside nose cone */}
      <path d="M 102 324 C 108 296, 128 282, 152 282 L 154 298 C 138 298, 124 308, 120 326 Z" fill="#1E293B" stroke={colors.ink} strokeWidth={2.0} strokeLinejoin="round" />
      <path d="M 102 336 C 108 364, 128 378, 152 378 L 154 362 C 138 362, 124 352, 120 334 Z" fill="#1E293B" stroke={colors.ink} strokeWidth={2.0} strokeLinejoin="round" />

      {/* Subtle front & rear cabin door seam marks */}
      <line x1={220} y1={202} x2={220} y2={222} stroke="rgba(31, 35, 40, 0.35)" strokeWidth={2.2} strokeLinecap="round" />
      <line x1={220} y1={438} x2={220} y2={458} stroke="rgba(31, 35, 40, 0.35)" strokeWidth={2.2} strokeLinecap="round" />
      <line x1={1232} y1={202} x2={1232} y2={222} stroke="rgba(31, 35, 40, 0.35)" strokeWidth={2.2} strokeLinecap="round" />
      <line x1={1232} y1={438} x2={1232} y2={458} stroke="rgba(31, 35, 40, 0.35)" strokeWidth={2.2} strokeLinecap="round" />

      {/* Top-down dorsal vertical tail fin ridge */}
      <path d={tailFinD} fill="#CBD5E1" stroke={colors.ink} strokeWidth={2.6} strokeLinejoin="round" />

      {/* Dashed pencil aisle centerline */}
      <line x1={266} y1={330} x2={1204} y2={330} stroke="rgba(31, 35, 40, 0.22)" strokeWidth={2} strokeDasharray="10 8" />

      {/* Subtle RoughJS stroke overlay on fuselage */}
      {pv.body.map((entry, idx) => (
        <path
          key={`body-r-${boilSeed}-${idx}`}
          d={entry.d}
          fill="none"
          stroke={entry.stroke}
          strokeWidth={entry.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* All 180 seats cleanly nested inside the fuselage barrel (zero letters, zero spoilers) */}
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
              width={seatW}
              height={seatH}
              rx={4}
              fill="none"
              stroke="rgba(31, 35, 40, 0.20)"
              strokeWidth={1.3}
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
                width={seatW}
                height={seatH}
                rx={4}
                fill="#FEF2F2"
                stroke={colors.red}
                strokeWidth={2.2}
                strokeDasharray="4 3"
              />
              <line x1={x + 4} y1={y + 4} x2={x + seatW - 4} y2={y + seatH - 4} stroke={colors.red} strokeWidth={2.8} strokeLinecap="round" />
              <line x1={x + seatW - 4} y1={y + 4} x2={x + 4} y2={y + seatH - 4} stroke={colors.red} strokeWidth={2.8} strokeLinecap="round" />
            </g>
          );
        }

        return (
          <rect
            key={seatNum}
            x={x}
            y={y}
            width={seatW}
            height={seatH}
            rx={4}
            fill={isAmber ? colors.amber : '#CBD5E1'}
            stroke={colors.ink}
            strokeWidth={isAmber ? 2.2 : 1.2}
          />
        );
      })}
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
          gap: 24,
        }}
      >
        <div
          style={{
            width: 1480,
            height: 820,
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
            height: 68,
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
    const doodleOpacity = interpolate(
      frame,
      [cues.theyreNotStampFrame - 4, cues.theyreNotStampFrame + 2],
      [1, 0],
      CLAMP
    );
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

          {/* Single bold focal doodle: dice + rigged $? tag (dims cleanly beneath red stamp) */}
          <svg width={280} height={164} viewBox="0 0 280 164" style={{opacity: doodleOpacity}} aria-hidden="true">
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

          {/* Heavy opaque red rubber stamp: THEY'RE NOT */}
          {frame >= cues.theyreNotStampFrame ? (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '42%',
                zIndex: 2,
                transform: `translate(-50%, -50%) rotate(-7deg) scale(${(1.52 - 0.52 * Math.min(1.06, stampProg)).toFixed(3)})`,
                opacity: Math.min(1, stampProg * 2),
                backgroundColor: '#FFFBF5',
                border: `7px solid ${colors.red}`,
                borderRadius: 16,
                padding: '14px 46px',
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
        gap: 24,
        opacity: wipe3,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 1460,
          transform: `translate(${joltX.toFixed(1)}px, ${((1 - wipe3) * 26).toFixed(1)}px)`,
        }}
      >
        <CleanCabinGrid180 vanishedCount={vanishCount} boilSeed={boilSeed} />
      </div>

      <div style={{height: 112, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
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
