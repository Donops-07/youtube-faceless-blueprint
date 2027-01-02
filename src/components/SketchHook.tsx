import React, {useMemo} from 'react';
import {Easing, interpolate} from 'remotion';
import rough from 'roughjs';
import {CLAMP, DRAWN_AIRPLANE_THEME} from '../config/drawnAirplaneTheme';
import {SOLD_SEATS, TOTAL_SEATS} from '../data/flightMath';
import {
  clamp01,
  drawProgress,
  evolveSvgPrimitive,
  getFillSweepClipPath,
  stageProgress,
  staggerProgress,
} from '../lib/drawEngine';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughRectPaths} from '../lib/roughPaths';
import {CabinPassengerSimulation} from './CabinPassengerSimulation';
import {SketchAnnotation} from './sketch/SketchAnnotation';
import {SketchCard} from './sketch/SketchCard';
import {DrawCircle, DrawLine, DrawPath, DrawRect, DrawSvgText} from './sketch/SketchDrawSvg';
import {SketchPathGroup} from './sketch/SketchPathGroup';
import {SketchText} from './sketch/SketchText';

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

const TapeStrip: React.FC<{readonly rotate?: number; readonly progress?: number}> = ({
  rotate = -2,
  progress = 1,
}) => {
  if (progress <= 0.001) return null;
  const clip = getFillSweepClipPath(progress, 'ltr');
  return (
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
        ...(clip ? {clipPath: clip} : {}),
      }}
    />
  );
};

/**
 * Beat 3 minimal spoiler-free 180-seat airplane silhouette:
 * Full unclipped narrowbody outline (rounded nose cone, swept wings, engine
 * nacelles, horizontal stabilizers, dorsal tail fin) with progressive draw-on
 * and continuous sequential seat cross-outs.
 */
export const CleanCabinGrid180: React.FC<{
  readonly vanishedCount: number; // 0..10 (fallback when vanishProgress omitted)
  readonly vanishProgress?: number; // continuous 0..10
  readonly drawProgress?: number; // 0..1
  readonly boilSeed: BoilSeed;
}> = ({vanishedCount, vanishProgress, drawProgress: dpProp = 1, boilSeed}) => {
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

  const dp = clamp01(dpProp);
  const stage1P = stageProgress(dp, 0, 0.48);
  const wingsP = stageProgress(stage1P, 0, 0.78);
  const bodyP = stageProgress(stage1P, 0.14, 0.92);
  const detailsP = stageProgress(stage1P, 0.42, 1.0);
  const seatsP = stageProgress(dp, 0.34, 1.0);
  const effectiveVanish = vanishProgress !== undefined ? vanishProgress : vanishedCount;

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
          body: gen.toPaths(gen.path(bodyD, bodyOpts)).map((e, idx) => ({
            key: `b-${seed}-${idx}`,
            d: e.d,
            stroke: e.stroke,
            strokeWidth: e.strokeWidth,
            fill: e.fill ?? 'none',
            role: 'stroke' as const,
          })),
          wings: [
            ...gen.toPaths(gen.path(wingTopD, wingOpts)),
            ...gen.toPaths(gen.path(wingBotD, wingOpts)),
            ...gen.toPaths(gen.path(tailTopD, wingOpts)),
            ...gen.toPaths(gen.path(tailBotD, wingOpts)),
          ].map((e, idx) => ({
            key: `w-${seed}-${idx}`,
            d: e.d,
            stroke: e.stroke,
            strokeWidth: e.strokeWidth,
            fill: e.fill ?? 'none',
            role: 'stroke' as const,
          })),
        };
      }),
    [colors.ink]
  );

  const pv = planeSketchVariants[boilSeed];
  const amberStart = SOLD_SEATS - 10 + 1; // 144..153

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
        <DrawPath d={wingTopD} fill="#EFEAE0" stroke={colors.ink} strokeWidth={3.2} strokeLinejoin="round" bbox={{x: 540, y: 32, w: 356, h: 172}} fillDirection="btt" progress={wingsP} />
        <DrawPath d={wingBotD} fill="#EFEAE0" stroke={colors.ink} strokeWidth={3.2} strokeLinejoin="round" bbox={{x: 540, y: 456, w: 356, h: 172}} fillDirection="ttb" progress={wingsP} />
        <DrawPath d={tailTopD} fill="#EFEAE0" stroke={colors.ink} strokeWidth={3.0} strokeLinejoin="round" bbox={{x: 1312, y: 134, w: 198, h: 148}} fillDirection="btt" progress={wingsP} />
        <DrawPath d={tailBotD} fill="#EFEAE0" stroke={colors.ink} strokeWidth={3.0} strokeLinejoin="round" bbox={{x: 1312, y: 378, w: 198, h: 148}} fillDirection="ttb" progress={wingsP} />

        {/* Subtle wing flap seam lines */}
        <DrawLine x1={620} y1={170} x2={866} y2={48} stroke="rgba(31, 35, 40, 0.22)" strokeWidth={1.8} strokeDasharray="7 5" progress={detailsP} />
        <DrawLine x1={620} y1={490} x2={866} y2={612} stroke="rgba(31, 35, 40, 0.22)" strokeWidth={1.8} strokeDasharray="7 5" progress={detailsP} />

        {/* Under-wing engine nacelles */}
        <DrawRect x={572} y={132} width={68} height={32} rx={13} fill="#CBD5E1" stroke={colors.ink} strokeWidth={2.6} progress={detailsP} />
        <DrawLine x1={588} y1={134} x2={588} y2={162} stroke="rgba(31, 35, 40, 0.3)" strokeWidth={2} progress={detailsP} />
        <DrawRect x={572} y={496} width={68} height={32} rx={13} fill="#CBD5E1" stroke={colors.ink} strokeWidth={2.6} progress={detailsP} />
        <DrawLine x1={588} y1={498} x2={588} y2={526} stroke="rgba(31, 35, 40, 0.3)" strokeWidth={2} progress={detailsP} />

        {/* Subtle RoughJS stroke overlay on wings & stabilizers */}
        <SketchPathGroup strokePaths={pv.wings} progress={stageProgress(wingsP, 0.25, 1.0)} />
      </g>

      {/* Main fuselage smooth deterministic fill + crisp ink outline */}
      <DrawPath d={bodyD} fill={colors.cardBg} stroke={colors.ink} strokeWidth={3.8} strokeLinejoin="round" bbox={{x: 42, y: 200, w: 1480, h: 260}} fillDirection="ltr" progress={bodyP} />

      {/* Cockpit windshield arcs cleanly inside nose cone */}
      <DrawPath d="M 102 324 C 108 296, 128 282, 152 282 L 154 298 C 138 298, 124 308, 120 326 Z" fill="#1E293B" stroke={colors.ink} strokeWidth={2.0} strokeLinejoin="round" bbox={{x: 102, y: 282, w: 52, h: 44}} progress={detailsP} />
      <DrawPath d="M 102 336 C 108 364, 128 378, 152 378 L 154 362 C 138 362, 124 352, 120 334 Z" fill="#1E293B" stroke={colors.ink} strokeWidth={2.0} strokeLinejoin="round" bbox={{x: 102, y: 334, w: 52, h: 44}} progress={detailsP} />

      {/* Subtle front & rear cabin door seam marks */}
      <DrawLine x1={220} y1={202} x2={220} y2={222} stroke="rgba(31, 35, 40, 0.35)" strokeWidth={2.2} progress={detailsP} />
      <DrawLine x1={220} y1={438} x2={220} y2={458} stroke="rgba(31, 35, 40, 0.35)" strokeWidth={2.2} progress={detailsP} />
      <DrawLine x1={1232} y1={202} x2={1232} y2={222} stroke="rgba(31, 35, 40, 0.35)" strokeWidth={2.2} progress={detailsP} />
      <DrawLine x1={1232} y1={438} x2={1232} y2={458} stroke="rgba(31, 35, 40, 0.35)" strokeWidth={2.2} progress={detailsP} />

      {/* Top-down dorsal vertical tail fin ridge */}
      <DrawPath d={tailFinD} fill="#CBD5E1" stroke={colors.ink} strokeWidth={2.6} strokeLinejoin="round" bbox={{x: 1296, y: 318, w: 212, h: 24}} progress={detailsP} />

      {/* Dashed pencil aisle centerline */}
      <DrawLine x1={266} y1={330} x2={1204} y2={330} stroke="rgba(31, 35, 40, 0.22)" strokeWidth={2} strokeDasharray="10 8" progress={detailsP} />

      {/* Subtle RoughJS stroke overlay on fuselage */}
      <SketchPathGroup strokePaths={pv.body} progress={stageProgress(bodyP, 0.25, 1.0)} />

      {/* All 180 seats cleanly nested inside the fuselage barrel (sketched nose-to-tail column-by-column) */}
      {Array.from({length: TOTAL_SEATS}, (_, idx) => {
        const seatNum = idx + 1;
        const c = Math.floor(idx / ROWS);
        const r = idx % ROWS;
        const x = startX + c * cellW;
        const y = startY + r * cellH + (r >= 3 ? aisleGap : 0);

        const colP = dp >= 0.999 ? 1 : staggerProgress(seatsP, c, 30, 0.72);
        if (colP <= 0.001) {
          return null;
        }
        const seatEv = colP < 0.999 ? evolveSvgPrimitive(stageProgress(colP, 0, 0.65)) : undefined;
        const fillW = colP < 0.999 ? seatW * stageProgress(colP, 0.35, 1.0) : seatW;

        const isAmber = seatNum >= amberStart && seatNum <= SOLD_SEATS;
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
              opacity={colP}
            />
          );
        }

        if (isAmber) {
          // Vanish from seat 153 down to 144 sequentially
          const vanishIdx = SOLD_SEATS - seatNum; // 0..9
          const vP = clamp01(effectiveVanish - vanishIdx);
          if (vP > 0.001) {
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
                <DrawLine x1={x + 4} y1={y + 4} x2={x + seatW - 4} y2={y + seatH - 4} stroke={colors.red} strokeWidth={2.8} progress={stageProgress(vP, 0.05, 0.55)} />
                <DrawLine x1={x + seatW - 4} y1={y + 4} x2={x + 4} y2={y + seatH - 4} stroke={colors.red} strokeWidth={2.8} progress={stageProgress(vP, 0.45, 1.0)} />
              </g>
            );
          }
        }

        const seatFill = isAmber ? colors.amber : '#CBD5E1';
        if (colP < 0.999) {
          return (
            <g key={seatNum}>
              {fillW > 0.5 ? (
                <rect x={x} y={y} width={fillW} height={seatH} rx={3} fill={seatFill} />
              ) : null}
              <rect
                x={x}
                y={y}
                width={seatW}
                height={seatH}
                rx={4}
                fill="none"
                stroke={colors.ink}
                strokeWidth={isAmber ? 2.2 : 1.2}
                {...(seatEv && seatEv.visible && seatEv.strokeDasharray !== 'none'
                  ? {
                      pathLength: seatEv.pathLength,
                      strokeDasharray: seatEv.strokeDasharray,
                      strokeDashoffset: seatEv.strokeDashoffset,
                    }
                  : {})}
              />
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
            fill={seatFill}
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
    const tagDrawP = drawProgress(frame, cues.sameTagFrame, 15);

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
        <div style={{width: 1480, height: 820}}>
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
          {tagDrawP > 0.001 ? (
            <SketchCard
              id="hook-same-tag"
              width={532}
              height={62}
              progress={tagDrawP}
              boilSeed={boilSeed}
              strokeColor={colors.ink}
              strokeWidth={3.5}
              borderRadius={30}
              backgroundColor={colors.cardBg}
              fillDirection="ltr"
              responsive
              style={{
                padding: '10px 38px',
              }}
            >
              <span
                style={{
                  fontFamily: fonts.number,
                  fontSize: 28,
                  fontWeight: 700,
                  letterSpacing: '0.09em',
                  color: colors.ink,
                  whiteSpace: 'nowrap',
                }}
              >
                SAME LEGROOM · SAME FLIGHT
              </span>
            </SketchCard>
          ) : null}
        </div>
      </div>
    );
  }

  // ==================== BEAT 2: SINGLE TILTED CARD + RED "THEY'RE NOT" STAMP ====================
  if (frame < cues.beat3Start) {
    const cardP = drawProgress(frame, cues.beat2Start, 18);
    const cardBgP = stageProgress(cardP, 0.25, 0.72);
    const tapeP = stageProgress(cardP, 0.45, 0.92);
    const doodleP = drawProgress(frame, cues.beat2Start + 8, 20);
    const textP = drawProgress(frame, cues.beat2Start + 16, 20);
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
    const stampP = drawProgress(frame, cues.theyreNotStampFrame, 10);
    const mv = mythCardVariants[boilSeed];
    const cardBgClip = getFillSweepClipPath(cardBgP, 'diag');

    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 780,
            height: 440,
            borderRadius: 14,
            transform: 'rotate(-1.6deg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
            padding: '44px 48px',
          }}
        >
          {cardBgP > 0.001 ? (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 6,
                backgroundColor: colors.cardBg,
                borderRadius: 10,
                pointerEvents: 'none',
                ...(cardBgClip ? {clipPath: cardBgClip} : {}),
              }}
            />
          ) : null}

          <TapeStrip rotate={2.5} progress={tapeP} />
          <svg
            width={780}
            height={440}
            viewBox="0 0 780 440"
            style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
            aria-hidden="true"
          >
            <SketchPathGroup strokePaths={mv.strokePaths} progress={cardP} />
          </svg>

          {/* Single bold focal doodle: dice + rigged $? tag drawn stroke-by-stroke */}
          <svg width={280} height={164} viewBox="0 0 280 164" style={{position: 'relative', opacity: doodleOpacity}} aria-hidden="true">
            <g transform="translate(38, 28) rotate(-12)">
              <DrawRect x={0} y={0} width={96} height={96} rx={16} fill="#FEF3C7" stroke={colors.ink} strokeWidth={4.5} progress={stageProgress(doodleP, 0, 0.72)} />
              <DrawCircle cx={26} cy={26} r={8} fill={colors.ink} progress={stageProgress(doodleP, 0.42, 0.78)} />
              <DrawCircle cx={70} cy={70} r={8} fill={colors.ink} progress={stageProgress(doodleP, 0.5, 0.85)} />
              <DrawCircle cx={48} cy={48} r={8} fill={colors.ink} progress={stageProgress(doodleP, 0.58, 0.92)} />
            </g>
            <g transform="translate(140, 32) rotate(14)">
              <DrawPath
                d="M0 26 L32 0 L118 0 L118 84 L32 84 Z"
                fill="#FEE2E2"
                stroke={colors.ink}
                strokeWidth={4.5}
                strokeLinejoin="round"
                bbox={{x: 0, y: 0, w: 118, h: 84}}
                progress={stageProgress(doodleP, 0.25, 0.95)}
              />
              <DrawCircle cx={30} cy={42} r={8} fill={colors.cardBg} stroke={colors.ink} strokeWidth={3.2} progress={stageProgress(doodleP, 0.55, 0.98)} />
              <DrawSvgText x={74} y={59} clipX={42} clipY={16} clipWidth={68} clipHeight={52} progress={stageProgress(doodleP, 0.6, 1.0)} textAnchor="middle" fontFamily={fonts.number} fontSize={48} fontWeight={700} fill={colors.red}>
                $?
              </DrawSvgText>
            </g>
          </svg>

          <SketchText
            progress={textP}
            style={{
              position: 'relative',
              fontFamily: fonts.headline,
              fontSize: 68,
              fontWeight: 700,
              color: colors.ink,
              textAlign: 'center',
              lineHeight: 1.04,
            }}
          >
            The Airline Is Cheating You
          </SketchText>

          {/* Sequential 2-stroke red X slash across card */}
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

          {/* Heavy opaque red rubber stamp drawn cleanly over card */}
          {stampP > 0.001 ? (
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '42%',
                zIndex: 2,
                transform: 'translate(-50%, -50%) rotate(-7deg)',
                pointerEvents: 'none',
              }}
            >
              <SketchCard
                id="hook-theyre-not"
                width={560}
                height={118}
                progress={stampP}
                boilSeed={boilSeed}
                strokeColor={colors.red}
                strokeWidth={7}
                borderRadius={16}
                backgroundColor="#FFFBF5"
                fillDirection="ltr"
                responsive
                style={{padding: '14px 46px'}}
              >
                <span
                  style={{
                    fontFamily: fonts.number,
                    fontSize: 64,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: colors.red,
                    whiteSpace: 'nowrap',
                  }}
                >
                  THEY&apos;RE NOT
                </span>
              </SketchCard>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // ==================== BEAT 3: CLEAN PACKED CABIN - 10 SEATS -> "LOSING MONEY" STAMP ====================
  const planeDrawP = drawProgress(frame, cues.beat3Start, 26);
  const vanishProg = interpolate(
    frame,
    [cues.beat3Start + 20, Math.max(cues.beat3Start + 44, cues.losingMoneyStampFrame - 4)],
    [0, 10],
    {...CLAMP, easing: Easing.inOut(Easing.cubic)}
  );
  const stampLossP = drawProgress(frame, cues.losingMoneyStampFrame, 11);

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
      <div style={{position: 'relative', width: 1460}}>
        <CleanCabinGrid180
          vanishedCount={Math.round(vanishProg)}
          vanishProgress={vanishProg}
          drawProgress={planeDrawP}
          boilSeed={boilSeed}
        />
      </div>

      <div style={{height: 112, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        {stampLossP > 0.001 ? (
          <div style={{transform: 'rotate(-3deg)'}}>
            <SketchCard
              id="hook-losing-money"
              width={660}
              height={120}
              progress={stampLossP}
              boilSeed={boilSeed}
              strokeColor={colors.red}
              strokeWidth={8}
              borderRadius={16}
              backgroundColor="#FEF2F2"
              fillDirection="ltr"
              responsive
              style={{padding: '16px 56px'}}
            >
              <span
                style={{
                  fontFamily: fonts.number,
                  fontSize: 66,
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  color: colors.red,
                  whiteSpace: 'nowrap',
                }}
              >
                LOSING MONEY
              </span>
            </SketchCard>
          </div>
        ) : null}
      </div>
    </div>
  );
};
