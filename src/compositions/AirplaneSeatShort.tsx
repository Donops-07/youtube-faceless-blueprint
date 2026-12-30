import React, {useMemo} from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {CabinPassengerSimulation} from '../components/CabinPassengerSimulation';
import {ErrorBoundary} from '../components/ErrorBoundary';
import {CleanCabinGrid180} from '../components/SketchHook';
import {PaperBackground} from '../components/sketch/PaperBackground';
import {SfxCue} from '../components/sketch/SfxCue';
import {SketchAnnotation} from '../components/sketch/SketchAnnotation';
import {CLAMP, DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {DRAWN_LOGIC_BRAND} from '../config/drawnLogicBrand';
import {
  SHORT_AUDIO_SLICES,
  SHORT_CAPTION_CHUNKS,
  SHORT_CUES,
  SHORT_SAFE_ZONE,
  SHORT_SHOWDOWN_MATH,
} from '../data/airplaneShortTimeline';
import {formatCents} from '../data/flightMath';
import {getBoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughRectPaths} from '../lib/roughPaths';

export interface AirplaneSeatShortProps {
  readonly showSafeZones?: boolean;
}

const TapeStrip: React.FC<{readonly rotate?: number}> = ({rotate = -2}) => (
  <div
    style={{
      position: 'absolute',
      top: -16,
      left: '50%',
      width: 146,
      height: 30,
      backgroundColor: 'rgba(245, 232, 188, 0.90)',
      border: '2px solid rgba(31, 35, 40, 0.22)',
      borderRadius: 3,
      transform: `translateX(-50%) rotate(${rotate}deg)`,
      pointerEvents: 'none',
    }}
  />
);

function sliceEnvelope(localFrame: number, totalFrames: number, fadeFrames: number): number {
  const fadeIn = interpolate(localFrame, [0, fadeFrames], [0, 1], CLAMP);
  const fadeOut = interpolate(
    localFrame,
    [Math.max(0, totalFrames - fadeFrames), totalFrames],
    [1, 0],
    CLAMP
  );
  return fadeIn * fadeOut;
}

const SafeZoneOverlay: React.FC = () => {
  const {left, right, top, bottom, width, height, captionTop, captionHeight} = SHORT_SAFE_ZONE;
  const labelStyle: React.CSSProperties = {
    fontFamily: '"Liberation Mono", monospace',
    fontSize: 22,
    fontWeight: 700,
    color: '#991B1B',
    letterSpacing: '0.04em',
  };

  return (
    <div style={{position: 'absolute', inset: 0, zIndex: 100, pointerEvents: 'none'}}>
      {/* Top unsafe dead zone */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: top,
          backgroundColor: 'rgba(220, 38, 38, 0.14)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={labelStyle}>TOP {top}px UNSAFE</span>
      </div>

      {/* Bottom unsafe dead zone */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: bottom,
          backgroundColor: 'rgba(220, 38, 38, 0.14)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={labelStyle}>BOTTOM {bottom}px — TITLE &amp; LINKED VIDEO</span>
      </div>

      {/* Left unsafe margin */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top,
          width: left,
          height,
          backgroundColor: 'rgba(220, 38, 38, 0.14)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{...labelStyle, writingMode: 'vertical-rl', transform: 'rotate(180deg)'}}>
          LEFT {left}px
        </span>
      </div>

      {/* Right unsafe margin (Like/Comment/Share rail) */}
      <div
        style={{
          position: 'absolute',
          right: 0,
          top,
          width: right,
          height,
          backgroundColor: 'rgba(220, 38, 38, 0.14)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{...labelStyle, writingMode: 'vertical-rl'}}>
          RIGHT {right}px — UI RAIL
        </span>
      </div>

      {/* Active safe area border */}
      <div
        style={{
          position: 'absolute',
          left,
          top,
          width,
          height,
          border: '3px dashed #16A34A',
          boxSizing: 'border-box',
        }}
      />

      {/* Caption safe band */}
      <div
        style={{
          position: 'absolute',
          left,
          top: captionTop,
          width,
          height: captionHeight,
          border: '2px dashed #F59E0B',
          boxSizing: 'border-box',
        }}
      />
    </div>
  );
};

const AirplaneSeatShortScene: React.FC<AirplaneSeatShortProps> = ({showSafeZones = false}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const boilSeed = getBoilSeed(frame);

  const mythCardVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRectPaths({
          id: 'short-myth-card',
          x: 6,
          y: 6,
          width: 818,
          height: 558,
          stroke: colors.ink,
          strokeWidth: 4.5,
          roughness: 1.0,
          seed,
        })
      ),
    [colors.ink]
  );

  const activeChunk = SHORT_CAPTION_CHUNKS.find(
    (c) => frame >= c.startFrame && frame < c.endFrame
  );

  const {slice1, slice2, fadeFrames} = SHORT_AUDIO_SLICES;

  const renderScene = () => {
    // 1. HOOK BEAT 1 (f0..257): Animated 14A/14B cabin + giant stacked price tags + SAME LEGROOM pill
    if (frame < SHORT_CUES.beat2Start) {
      const enter = spring({
        frame: Math.max(0, frame - SHORT_CUES.beat1Start),
        fps,
        config: {damping: 15, stiffness: 155, mass: 0.85},
      });
      const pop14B = spring({
        frame: Math.max(0, frame - SHORT_CUES.seat14BPricePop),
        fps,
        config: {damping: 12, stiffness: 210, mass: 0.72},
      });
      const pop14A = spring({
        frame: Math.max(0, frame - SHORT_CUES.seat14APricePop),
        fps,
        config: {damping: 12, stiffness: 210, mass: 0.72},
      });
      const tagPop = spring({
        frame: Math.max(0, frame - SHORT_CUES.sameTagFrame),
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
            gap: 20,
            opacity: Math.min(1, enter * 1.6),
            transform: `scale(${(0.96 + 0.04 * Math.min(1.02, enter)).toFixed(3)})`,
          }}
        >
          {/* Giant mobile-legible price tags aligned directly over 14A & 14B */}
          <div style={{position: 'relative', width: 870, height: 174}}>
            {frame >= SHORT_CUES.seat14APricePop ? (
              <div
                style={{
                  position: 'absolute',
                  left: 309,
                  top: 8,
                  width: 248,
                  transform: `rotate(-2.5deg) scale(${(0.72 + 0.28 * Math.min(1.08, pop14A)).toFixed(3)})`,
                  opacity: Math.min(1, pop14A * 2),
                }}
              >
                <div
                  style={{
                    backgroundColor: '#E0F2FE',
                    border: `5px solid ${colors.skyPen}`,
                    borderRadius: 18,
                    padding: '10px 14px',
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      fontFamily: fonts.number,
                      fontSize: 26,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      color: colors.skyPen,
                      lineHeight: 1.05,
                    }}
                  >
                    SEAT 14A
                  </div>
                  <div
                    style={{
                      fontFamily: fonts.number,
                      fontSize: 72,
                      fontWeight: 700,
                      color: colors.skyPen,
                      lineHeight: 1.02,
                      ...TABULAR_NUMS,
                    }}
                  >
                    $140
                  </div>
                </div>
                <div
                  style={{
                    width: 0,
                    height: 0,
                    margin: '-1px auto 0',
                    borderLeft: '16px solid transparent',
                    borderRight: '16px solid transparent',
                    borderTop: `18px solid ${colors.skyPen}`,
                  }}
                />
              </div>
            ) : null}

            {frame >= SHORT_CUES.seat14BPricePop ? (
              <div
                style={{
                  position: 'absolute',
                  left: 582,
                  top: 8,
                  width: 248,
                  transform: `rotate(2.5deg) scale(${(0.72 + 0.28 * Math.min(1.08, pop14B)).toFixed(3)})`,
                  opacity: Math.min(1, pop14B * 2),
                }}
              >
                <div
                  style={{
                    backgroundColor: '#FEF2F2',
                    border: `5px solid ${colors.red}`,
                    borderRadius: 18,
                    padding: '10px 14px',
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      fontFamily: fonts.number,
                      fontSize: 26,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      color: colors.red,
                      lineHeight: 1.05,
                    }}
                  >
                    SEAT 14B
                  </div>
                  <div
                    style={{
                      fontFamily: fonts.number,
                      fontSize: 72,
                      fontWeight: 700,
                      color: colors.red,
                      lineHeight: 1.02,
                      ...TABULAR_NUMS,
                    }}
                  >
                    $680
                  </div>
                </div>
                <div
                  style={{
                    width: 0,
                    height: 0,
                    margin: '-1px auto 0',
                    borderLeft: '16px solid transparent',
                    borderRight: '16px solid transparent',
                    borderTop: `18px solid ${colors.red}`,
                  }}
                />
              </div>
            ) : null}
          </div>

          {/* Portrait-framed animated interior cabin */}
          <div style={{width: 870, height: 545}}>
            <CabinPassengerSimulation
              variant="portrait"
              frame={frame}
              fps={fps}
              boilSeed={boilSeed}
              seat14BPriceFrame={SHORT_CUES.seat14BPricePop}
              seat14APriceFrame={SHORT_CUES.seat14APricePop}
            />
          </div>

          {/* Single clean pill once spoken */}
          <div
            style={{
              height: 92,
              marginTop: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {frame >= SHORT_CUES.sameTagFrame ? (
              <div
                style={{
                  backgroundColor: colors.cardBg,
                  border: `4px solid ${colors.ink}`,
                  borderRadius: 999,
                  padding: '12px 30px',
                  fontFamily: fonts.number,
                  fontSize: 44,
                  fontWeight: 700,
                  letterSpacing: '0.02em',
                  color: colors.ink,
                  whiteSpace: 'nowrap',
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

    // 2. HOOK BEAT 2 (f258..335): Tilted myth card + opaque cream THEY'RE NOT stamp
    if (frame < SHORT_CUES.beat3Start) {
      const wipe = interpolate(frame, [SHORT_CUES.beat2Start, SHORT_CUES.beat2Start + 7], [0, 1], {
        ...CLAMP,
        easing: Easing.out(Easing.cubic),
      });
      const strikeProg = interpolate(
        frame,
        [SHORT_CUES.theyreNotStampFrame - 6, SHORT_CUES.theyreNotStampFrame + 8],
        [0, 1],
        {...CLAMP, easing: Easing.out(Easing.cubic)}
      );
      const doodleOpacity = interpolate(
        frame,
        [SHORT_CUES.theyreNotStampFrame - 4, SHORT_CUES.theyreNotStampFrame + 2],
        [1, 0],
        CLAMP
      );
      const stampProg = spring({
        frame: Math.max(0, frame - SHORT_CUES.theyreNotStampFrame),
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
              width: 830,
              height: 570,
              backgroundColor: colors.cardBg,
              borderRadius: 16,
              transform: `translateY(${((1 - wipe) * 32).toFixed(1)}px) rotate(-1.6deg)`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 30,
              padding: '46px 46px',
              boxSizing: 'border-box',
            }}
          >
            <TapeStrip rotate={2.2} />
            <svg
              width={830}
              height={570}
              viewBox="0 0 830 570"
              style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
              aria-hidden="true"
            >
              {mv.strokePaths.map((p) => (
                <path
                  key={p.key}
                  d={p.d}
                  fill="none"
                  stroke={p.stroke}
                  strokeWidth={p.strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </svg>

            {/* Dice + $? tag focal doodle (fades to 0 cleanly before stamp slams) */}
            <svg
              width={320}
              height={186}
              viewBox="0 0 280 164"
              style={{opacity: doodleOpacity}}
              aria-hidden="true"
            >
              <g transform="translate(38, 28) rotate(-12)">
                <rect
                  x={0}
                  y={0}
                  width={96}
                  height={96}
                  rx={16}
                  fill="#FEF3C7"
                  stroke={colors.ink}
                  strokeWidth={4.5}
                />
                <circle cx={26} cy={26} r={8} fill={colors.ink} />
                <circle cx={70} cy={70} r={8} fill={colors.ink} />
                <circle cx={48} cy={48} r={8} fill={colors.ink} />
              </g>
              <g transform="translate(140, 32) rotate(14)">
                <path
                  d="M0 26 L32 0 L118 0 L118 84 L32 84 Z"
                  fill="#FEE2E2"
                  stroke={colors.ink}
                  strokeWidth={4.5}
                  strokeLinejoin="round"
                />
                <circle cx={30} cy={42} r={8} fill={colors.cardBg} stroke={colors.ink} strokeWidth={3.2} />
                <text
                  x={74}
                  y={59}
                  textAnchor="middle"
                  fontFamily={fonts.number}
                  fontSize={48}
                  fontWeight={700}
                  fill={colors.red}
                >
                  $?
                </text>
              </g>
            </svg>

            <div
              style={{
                fontFamily: fonts.headline,
                fontSize: 76,
                fontWeight: 700,
                color: colors.ink,
                textAlign: 'center',
                lineHeight: 1.06,
              }}
            >
              The Airline Is Cheating You
            </div>

            {strikeProg > 0.01 ? (
              <svg
                width={830}
                height={570}
                viewBox="0 0 830 570"
                style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
                aria-hidden="true"
              >
                <SketchAnnotation
                  id="short-myth-x"
                  variant="strike-x"
                  x={105}
                  y={60}
                  width={620}
                  height={440}
                  color={colors.red}
                  progress={strikeProg}
                  boilSeed={boilSeed}
                  strokeWidth={12}
                />
              </svg>
            ) : null}

            {frame >= SHORT_CUES.theyreNotStampFrame ? (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '44%',
                  zIndex: 2,
                  transform: `translate(-50%, -50%) rotate(-7deg) scale(${(1.52 - 0.52 * Math.min(1.06, stampProg)).toFixed(3)})`,
                  opacity: Math.min(1, stampProg * 2),
                  backgroundColor: '#FFFBF5',
                  border: `8px solid ${colors.red}`,
                  borderRadius: 18,
                  padding: '16px 48px',
                  whiteSpace: 'nowrap',
                }}
              >
                <span
                  style={{
                    fontFamily: fonts.number,
                    fontSize: 74,
                    fontWeight: 700,
                    letterSpacing: '0.05em',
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

    // 3. HOOK BEAT 3 (f336..455): Full unclipped 180-seat jet losing 10 seats + LOSING MONEY stamp
    if (frame < SHORT_CUES.dividerStart) {
      const wipe3 = interpolate(frame, [SHORT_CUES.beat3Start, SHORT_CUES.beat3Start + 7], [0, 1], {
        ...CLAMP,
        easing: Easing.out(Easing.cubic),
      });
      const vanishCount = Math.round(
        interpolate(
          frame,
          [SHORT_CUES.beat3Start + 8, SHORT_CUES.losingMoneyStampFrame - 4],
          [0, 10],
          {...CLAMP, easing: Easing.inOut(Easing.cubic)}
        )
      );
      const stampLoss = spring({
        frame: Math.max(0, frame - SHORT_CUES.losingMoneyStampFrame),
        fps,
        config: {damping: 11, stiffness: 220, mass: 0.72},
      });
      const joltDecay =
        frame >= SHORT_CUES.losingMoneyStampFrame && frame < SHORT_CUES.losingMoneyStampFrame + 12
          ? 1 - (frame - SHORT_CUES.losingMoneyStampFrame) / 12
          : 0;
      const joltX =
        joltDecay > 0 ? Math.sin((frame - SHORT_CUES.losingMoneyStampFrame) * 2.5) * 6 * joltDecay : 0;

      return (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 36,
            opacity: wipe3,
          }}
        >
          <div
            style={{
              fontFamily: fonts.headline,
              fontSize: 64,
              fontWeight: 700,
              color: colors.ink,
              textAlign: 'center',
              lineHeight: 1.08,
            }}
          >
            Remove <span style={{color: colors.red}}>10</span> Expensive Seats
          </div>

          <div
            style={{
              width: 864,
              transform: `translate(${joltX.toFixed(1)}px, ${((1 - wipe3) * 26).toFixed(1)}px)`,
            }}
          >
            <CleanCabinGrid180 vanishedCount={vanishCount} boilSeed={boilSeed} />
          </div>

          <div style={{height: 124, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            {frame >= SHORT_CUES.losingMoneyStampFrame ? (
              <div
                style={{
                  transform: `rotate(-3deg) scale(${(1.48 - 0.48 * Math.min(1.06, stampLoss)).toFixed(3)})`,
                  opacity: Math.min(1, stampLoss * 2),
                  backgroundColor: '#FEF2F2',
                  border: `8px solid ${colors.red}`,
                  borderRadius: 18,
                  padding: '16px 46px',
                  whiteSpace: 'nowrap',
                }}
              >
                <span
                  style={{
                    fontFamily: fonts.number,
                    fontSize: 74,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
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
    }

    // 4. DIVIDER (f456..467, 12 frames): Crisp paper wipe + bold 45 vs. 10 ink stamp flash
    if (frame < SHORT_CUES.showdownStart) {
      const wipeX = interpolate(frame, [SHORT_CUES.dividerStart, SHORT_CUES.dividerStart + 5], [100, 0], {
        ...CLAMP,
        easing: Easing.out(Easing.cubic),
      });
      const divStamp = spring({
        frame: Math.max(0, frame - SHORT_CUES.dividerStampFrame),
        fps,
        config: {damping: 11, stiffness: 280, mass: 0.65},
      });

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
              backgroundColor: colors.cardBg,
              border: `8px solid ${colors.ink}`,
              borderRadius: 22,
              padding: '32px 58px',
              transform: `translateX(${wipeX.toFixed(1)}px) rotate(-2.5deg) scale(${(1.25 - 0.25 * Math.min(1.05, divStamp)).toFixed(3)})`,
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                fontFamily: fonts.number,
                fontSize: 96,
                fontWeight: 700,
                letterSpacing: '0.02em',
                ...TABULAR_NUMS,
              }}
            >
              <span style={{color: colors.green}}>45</span>
              <span style={{color: colors.inkMuted}}> vs. </span>
              <span style={{color: colors.red}}>10</span>
            </span>
          </div>
        </div>
      );
    }

    // 5. 45 vs. 10 SHOWDOWN (f468..966)
    if (frame < SHORT_CUES.roleSummaryStart) {
      const wipeShow = interpolate(
        frame,
        [SHORT_CUES.showdownStart, SHORT_CUES.showdownStart + 7],
        [0, 1],
        {...CLAMP, easing: Easing.out(Easing.cubic)}
      );
      const earlyFilledCount = Math.round(
        interpolate(
          frame,
          [SHORT_CUES.earlyBlockFillStart, SHORT_CUES.earlyBlockFillStart + 94],
          [0, SHORT_SHOWDOWN_MATH.earlySeats],
          {...CLAMP, easing: Easing.out(Easing.quad)}
        )
      );
      const earlyRevPulse = spring({
        frame: Math.max(0, frame - SHORT_CUES.earlyRevenueCue),
        fps,
        config: {damping: 12, stiffness: 200, mass: 0.7},
      });
      const urgentEnter = spring({
        frame: Math.max(0, frame - SHORT_CUES.urgentBlockStart),
        fps,
        config: {damping: 14, stiffness: 185, mass: 0.78},
      });
      const urgentFilledCount = Math.round(
        interpolate(
          frame,
          [SHORT_CUES.urgentBlockStart + 3, SHORT_CUES.urgentBlockStart + 86],
          [0, SHORT_SHOWDOWN_MATH.urgentSeats],
          {...CLAMP, easing: Easing.out(Easing.quad)}
        )
      );
      const urgentRevPulse = spring({
        frame: Math.max(0, frame - SHORT_CUES.urgentRevenueCue),
        fps,
        config: {damping: 11, stiffness: 215, mass: 0.7},
      });
      const punchPop = spring({
        frame: Math.max(0, frame - SHORT_CUES.punchBadgeFrame),
        fps,
        config: {damping: 11, stiffness: 230, mass: 0.7},
      });

      const earlyRevText = formatCents(SHORT_SHOWDOWN_MATH.earlyRevenueCents, {showDecimals: false});
      const urgentRevText = formatCents(SHORT_SHOWDOWN_MATH.urgentRevenueCents, {showDecimals: false});
      const deltaText = formatCents(SHORT_SHOWDOWN_MATH.revenueDeltaCents, {
        showDecimals: false,
        showSign: true,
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
            gap: 26,
            opacity: wipeShow,
          }}
        >
          <div
            style={{
              fontFamily: fonts.headline,
              fontSize: 78,
              fontWeight: 700,
              color: colors.ink,
              textAlign: 'center',
              lineHeight: 1.05,
              ...TABULAR_NUMS,
            }}
          >
            <span style={{color: colors.green}}>45</span> vs.{' '}
            <span style={{color: colors.red}}>10</span>
          </div>

          {/* Top block: 45 Early Seats × $140 -> $6,300 */}
          <div
            style={{
              width: 854,
              backgroundColor: colors.cardBg,
              border: `4px solid ${colors.ink}`,
              borderRadius: 18,
              padding: '22px 26px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
              transform: `translateY(${((1 - wipeShow) * 20).toFixed(1)}px)`,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <span
                style={{
                  fontFamily: fonts.number,
                  fontSize: 44,
                  fontWeight: 700,
                  color: colors.ink,
                  whiteSpace: 'nowrap',
                  ...TABULAR_NUMS,
                }}
              >
                {SHORT_SHOWDOWN_MATH.earlySeats} Early × $140
              </span>
              <span
                style={{
                  fontFamily: fonts.number,
                  fontSize: 64,
                  fontWeight: 700,
                  color: colors.green,
                  whiteSpace: 'nowrap',
                  display: 'inline-block',
                  transform:
                    frame >= SHORT_CUES.earlyRevenueCue
                      ? `scale(${(1 + 0.1 * Math.sin(Math.min(1, earlyRevPulse) * Math.PI)).toFixed(3)})`
                      : 'scale(1)',
                  ...TABULAR_NUMS,
                }}
              >
                {earlyRevText}
              </span>
            </div>

            <svg
              width={738}
              height={138}
              viewBox="0 0 738 138"
              style={{alignSelf: 'center', display: 'block'}}
              aria-label="45 early-bird seats grid"
            >
              {Array.from({length: SHORT_SHOWDOWN_MATH.earlySeats}, (_, idx) => {
                const col = idx % 15;
                const row = Math.floor(idx / 15);
                const x = col * 50;
                const y = row * 50;
                const filled = idx < earlyFilledCount;
                return (
                  <rect
                    key={idx}
                    x={x}
                    y={y}
                    width={38}
                    height={38}
                    rx={7}
                    fill={filled ? '#16A34A' : 'none'}
                    stroke={filled ? colors.ink : 'rgba(31, 35, 40, 0.24)'}
                    strokeWidth={filled ? 2.2 : 1.8}
                    strokeDasharray={filled ? undefined : '4 3'}
                  />
                );
              })}
            </svg>
          </div>

          {/* Bottom block (larger bold visual weight): 10 Last-Minute Seats × $680 -> $6,800 */}
          <div
            style={{
              width: 854,
              backgroundColor: '#FFFBEB',
              border: `6px solid ${colors.red}`,
              borderRadius: 20,
              padding: '24px 26px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: 20,
              opacity: frame >= SHORT_CUES.urgentBlockStart ? Math.min(1, urgentEnter * 1.8) : 0.22,
              transform:
                frame >= SHORT_CUES.urgentBlockStart
                  ? `translateY(${((1 - Math.min(1, urgentEnter)) * 22).toFixed(1)}px) scale(${(0.96 + 0.04 * Math.min(1.03, urgentEnter)).toFixed(3)})`
                  : 'translateY(16px) scale(0.96)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <span
                style={{
                  fontFamily: fonts.number,
                  fontSize: 46,
                  fontWeight: 700,
                  color: colors.red,
                  whiteSpace: 'nowrap',
                  ...TABULAR_NUMS,
                }}
              >
                {SHORT_SHOWDOWN_MATH.urgentSeats} Urgent × $680
              </span>
              <span
                style={{
                  fontFamily: fonts.number,
                  fontSize: 76,
                  fontWeight: 700,
                  color: colors.red,
                  whiteSpace: 'nowrap',
                  display: 'inline-block',
                  transform:
                    frame >= SHORT_CUES.urgentRevenueCue
                      ? `scale(${(1 + 0.12 * Math.sin(Math.min(1, urgentRevPulse) * Math.PI)).toFixed(3)})`
                      : 'scale(1)',
                  ...TABULAR_NUMS,
                }}
              >
                {urgentRevText}
              </span>
            </div>

            <svg
              width={766}
              height={68}
              viewBox="0 0 766 68"
              style={{alignSelf: 'center', display: 'block'}}
              aria-label="10 last-minute seats strip"
            >
              {Array.from({length: SHORT_SHOWDOWN_MATH.urgentSeats}, (_, idx) => {
                const x = idx * 78;
                const filled = idx < urgentFilledCount;
                return (
                  <rect
                    key={idx}
                    x={x}
                    y={2}
                    width={64}
                    height={64}
                    rx={12}
                    fill={filled ? colors.amber : 'none'}
                    stroke={filled ? colors.red : 'rgba(220, 38, 38, 0.28)'}
                    strokeWidth={filled ? 4 : 2.5}
                    strokeDasharray={filled ? undefined : '5 4'}
                  />
                );
              })}
            </svg>
          </div>

          {/* Punch badge on cue: +$500 · 35 FEWER PEOPLE */}
          <div style={{height: 98, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            {frame >= SHORT_CUES.punchBadgeFrame ? (
              <div
                style={{
                  backgroundColor: '#18181B',
                  border: `5px solid ${colors.amber}`,
                  borderRadius: 16,
                  padding: '16px 32px',
                  whiteSpace: 'nowrap',
                  transform: `rotate(-1.5deg) scale(${(1.32 - 0.32 * Math.min(1.06, punchPop)).toFixed(3)})`,
                  opacity: Math.min(1, punchPop * 2),
                }}
              >
                <span
                  style={{
                    fontFamily: fonts.number,
                    fontSize: 48,
                    fontWeight: 700,
                    letterSpacing: '0.02em',
                    ...TABULAR_NUMS,
                  }}
                >
                  <span style={{color: colors.amber}}>{deltaText}</span>
                  <span style={{color: '#FFFFFF'}}>
                    {' '}
                    · {SHORT_SHOWDOWN_MATH.seatDifference} FEWER PEOPLE
                  </span>
                </span>
              </div>
            ) : null}
          </div>
        </div>
      );
    }

    // 6. ROLE SUMMARY (f967..1333): Two clean stacked sketch cards
    if (frame < SHORT_CUES.endPointerStart) {
      const wipeRole = interpolate(
        frame,
        [SHORT_CUES.roleSummaryStart, SHORT_CUES.roleSummaryStart + 7],
        [0, 1],
        {...CLAMP, easing: Easing.out(Easing.cubic)}
      );
      const card1Pop = spring({
        frame: Math.max(0, frame - (SHORT_CUES.roleSummaryStart + 2)),
        fps,
        config: {damping: 14, stiffness: 185, mass: 0.78},
      });
      const card2Pop = spring({
        frame: Math.max(0, frame - SHORT_CUES.role14BCardEnter),
        fps,
        config: {damping: 14, stiffness: 185, mass: 0.78},
      });
      const is14AActive =
        frame >= SHORT_CUES.role14AActiveFrame && frame < SHORT_CUES.role14BActiveFrame;
      const is14BActive = frame >= SHORT_CUES.role14BActiveFrame;

      return (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 34,
            opacity: wipeRole,
          }}
        >
          <div
            style={{
              fontFamily: fonts.headline,
              fontSize: 74,
              fontWeight: 700,
              color: colors.ink,
              textAlign: 'center',
              lineHeight: 1.06,
            }}
          >
            Two Different Jobs
          </div>

          {/* Card 1: 14A EARLY ($140) */}
          <div
            style={{
              width: 840,
              backgroundColor: is14AActive ? '#E0F2FE' : colors.cardBg,
              border: `${is14AActive ? 6 : 4}px solid ${is14AActive ? colors.skyPen : colors.ink}`,
              borderRadius: 20,
              padding: '34px 36px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              opacity: is14BActive ? 0.74 : Math.min(1, card1Pop * 1.6),
              transform: `translateY(${((1 - Math.min(1, card1Pop)) * 22).toFixed(1)}px) scale(${is14AActive ? 1.02 : 1})`,
            }}
          >
            <div
              style={{
                fontFamily: fonts.number,
                fontSize: 48,
                fontWeight: 700,
                color: colors.skyPen,
                letterSpacing: '0.02em',
                ...TABULAR_NUMS,
              }}
            >
              14A · EARLY ($140)
            </div>
            <div
              style={{
                fontFamily: fonts.headline,
                fontSize: 46,
                fontWeight: 700,
                color: colors.ink,
                lineHeight: 1.22,
              }}
            >
              Locks in the base so the plane can fly
            </div>
          </div>

          {/* Card 2: 14B URGENT ($680) */}
          <div
            style={{
              width: 840,
              backgroundColor: is14BActive ? '#FEF2F2' : colors.cardBg,
              border: `${is14BActive ? 6 : 4}px solid ${is14BActive ? colors.red : colors.ink}`,
              borderRadius: 20,
              padding: '34px 36px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              opacity:
                frame >= SHORT_CUES.role14BCardEnter
                  ? is14AActive
                    ? 0.74
                    : Math.min(1, card2Pop * 1.6)
                  : 0.25,
              transform:
                frame >= SHORT_CUES.role14BCardEnter
                  ? `translateY(${((1 - Math.min(1, card2Pop)) * 22).toFixed(1)}px) scale(${is14BActive ? 1.02 : 1})`
                  : 'translateY(18px)',
            }}
          >
            <div
              style={{
                fontFamily: fonts.number,
                fontSize: 48,
                fontWeight: 700,
                color: colors.red,
                letterSpacing: '0.02em',
                ...TABULAR_NUMS,
              }}
            >
              14B · URGENT ($680)
            </div>
            <div
              style={{
                fontFamily: fonts.headline,
                fontSize: 46,
                fontWeight: 700,
                color: colors.ink,
                lineHeight: 1.22,
              }}
            >
              Covers empty-seat risk → profit
            </div>
          </div>
        </div>
      );
    }

    // 7. END POINTER (f1334..1409): Middle-lower safe zone card (bottom 360px clear)
    const endEnter = spring({
      frame: Math.max(0, frame - SHORT_CUES.endPointerStart),
      fps,
      config: {damping: 14, stiffness: 180, mass: 0.78},
    });
    const arrowBob = Math.sin((frame - SHORT_CUES.endPointerStart) * 0.28) * 6;

    return (
      <div
        style={{
          position: 'absolute',
          left: 0,
          width: 870,
          top: 565, // 165 stage top + 565 = y: 730 on 1920 canvas
          height: 750, // bottom reaches ~y: 1480 (80px above 1560 dead zone)
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: Math.min(1, endEnter * 1.6),
          transform: `translateY(${((1 - Math.min(1, endEnter)) * 28).toFixed(1)}px)`,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 840,
            backgroundColor: colors.cardBg,
            border: `5px solid ${colors.ink}`,
            borderRadius: 22,
            padding: '44px 36px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 28,
          }}
        >
          <TapeStrip rotate={-1.8} />

          {/* Small Drawn Logic brand badge */}
          <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
            <Img
              src={staticFile(DRAWN_LOGIC_BRAND.logoFile)}
              style={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                border: `3px solid ${colors.ink}`,
                objectFit: 'cover',
                backgroundColor: '#FFFFFF',
              }}
            />
            <span
              style={{
                fontFamily: fonts.number,
                fontSize: 44,
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: colors.ink,
              }}
            >
              DRAWN LOGIC
            </span>
          </div>

          <div
            style={{
              fontFamily: fonts.headline,
              fontSize: 74,
              fontWeight: 700,
              color: colors.ink,
              textAlign: 'center',
              lineHeight: 1.06,
              ...TABULAR_NUMS,
            }}
          >
            WANT THE FULL <span style={{color: colors.red}}>$32,400</span> MATH?
          </div>

          <div
            style={{
              backgroundColor: '#18181B',
              borderRadius: 16,
              padding: '18px 34px',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              whiteSpace: 'nowrap',
            }}
          >
            <span
              style={{
                fontFamily: fonts.number,
                fontSize: 46,
                fontWeight: 700,
                color: '#FFFFFF',
              }}
            >
              Tap the linked video below
            </span>
            <span
              style={{
                fontFamily: fonts.number,
                fontSize: 48,
                fontWeight: 700,
                color: colors.amber,
                display: 'inline-block',
                transform: `translateY(${arrowBob.toFixed(1)}px)`,
              }}
            >
              ↓
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <AbsoluteFill>
      <main
        aria-label="Drawn Logic Short: Why Seat 14B Costs $680 and Seat 14A Costs $140"
        style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden'}}
      >
        {/* Bare warm sketchbook paper — zero top chrome, 50%+ open paper */}
        <PaperBackground portrait boilSeed={boilSeed} />

        {/* Active visual stage inside YouTube Shorts safe box */}
        <div
          style={{
            position: 'absolute',
            left: SHORT_SAFE_ZONE.left,
            top: 165,
            width: SHORT_SAFE_ZONE.width,
            height: 1145,
          }}
        >
          {renderScene()}
        </div>

        {/* Kinetic burned-in captions (y: 1330..1490, strictly above 360px bottom dead zone) */}
        {activeChunk ? (
          <div
            style={{
              position: 'absolute',
              left: SHORT_SAFE_ZONE.left,
              top: SHORT_SAFE_ZONE.captionTop,
              width: SHORT_SAFE_ZONE.width,
              height: SHORT_SAFE_ZONE.captionHeight,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                backgroundColor: '#18181B',
                borderRadius: 18,
                padding: '14px 28px',
                maxWidth: 860,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '4px 14px',
              }}
            >
              {activeChunk.words.map((w, idx) => {
                const isActive = frame >= w.startFrame && frame < w.endFrame;
                return (
                  <span
                    key={`${activeChunk.startFrame}-${idx}-${w.text}`}
                    style={{
                      fontFamily: fonts.number,
                      fontSize: 54,
                      fontWeight: 700,
                      lineHeight: 1.12,
                      color: isActive ? colors.amber : '#FFFFFF',
                      ...TABULAR_NUMS,
                    }}
                  >
                    {w.text}
                  </span>
                );
              })}
            </div>
          </div>
        ) : null}

        {showSafeZones ? <SafeZoneOverlay /> : null}

        {/* Exact two-slice voiceover assembly with 6-frame volume fade ramps (zero afade) */}
        <Sequence from={slice1.shortStartFrame} durationInFrames={slice1.durationInFrames} layout="none">
          <Audio
            src={staticFile('voiceover.wav')}
            startFrom={slice1.srcStartFrame}
            endAt={slice1.srcEndFrame}
            volume={(f) => sliceEnvelope(f, slice1.durationInFrames, fadeFrames)}
          />
        </Sequence>

        <Sequence from={slice2.shortStartFrame} durationInFrames={slice2.durationInFrames} layout="none">
          <Audio
            src={staticFile('voiceover.wav')}
            startFrom={slice2.srcStartFrame}
            endAt={slice2.srcEndFrame}
            volume={(f) => sliceEnvelope(f, slice2.durationInFrames, fadeFrames)}
          />
        </Sequence>

        {/* Subtly ducked sketchbook groove with smooth tail fade-out */}
        <Audio
          src={staticFile('drawn-logic/audio/bg_sketch_groove.wav')}
          loop
          volume={(f) => {
            const fadeIn = interpolate(f, [0, 10], [0, 1], CLAMP);
            const fadeOut = interpolate(
              f,
              [durationInFrames - 45, durationInFrames],
              [1, 0],
              CLAMP
            );
            const inBreak =
              (f >= SHORT_CUES.dividerStart && f < SHORT_CUES.showdownStart) ||
              f >= SHORT_CUES.endPointerStart;
            const base = inBreak ? 0.16 : 0.11;
            return base * fadeIn * fadeOut;
          }}
        />

        {/* Tactile SFX cues */}
        <SfxCue file="sfx_pop.wav" from={SHORT_CUES.seat14BPricePop} volume={0.35} />
        <SfxCue file="sfx_pop.wav" from={SHORT_CUES.seat14APricePop} volume={0.35} />
        <SfxCue file="sfx_marker_swipe.wav" from={SHORT_CUES.sameTagFrame} volume={0.28} />
        <SfxCue file="sfx_paper_whoosh.wav" from={SHORT_CUES.beat2Start} volume={0.35} />
        <SfxCue file="sfx_stamp.wav" from={SHORT_CUES.theyreNotStampFrame} volume={0.48} />
        <SfxCue file="sfx_paper_whoosh.wav" from={SHORT_CUES.beat3Start} volume={0.35} />
        <SfxCue file="sfx_alert_red.wav" from={SHORT_CUES.losingMoneyStampFrame} volume={0.45} />
        {/* Divider splice SFX */}
        <SfxCue file="sfx_paper_whoosh.wav" from={SHORT_CUES.dividerStart} volume={0.42} />
        <SfxCue file="sfx_stamp.wav" from={SHORT_CUES.dividerStampFrame} volume={0.5} />
        {/* Slice 2 cues */}
        <SfxCue file="sfx_paper_whoosh.wav" from={SHORT_CUES.showdownStart} volume={0.32} />
        <SfxCue file="sfx_chime.wav" from={SHORT_CUES.earlyRevenueCue} volume={0.3} />
        <SfxCue file="sfx_pop.wav" from={SHORT_CUES.urgentBlockStart} volume={0.35} />
        <SfxCue file="sfx_chime.wav" from={SHORT_CUES.urgentRevenueCue} volume={0.36} />
        <SfxCue file="sfx_stamp.wav" from={SHORT_CUES.punchBadgeFrame} volume={0.5} />
        <SfxCue file="sfx_paper_whoosh.wav" from={SHORT_CUES.roleSummaryStart} volume={0.34} />
        <SfxCue file="sfx_pop.wav" from={SHORT_CUES.role14BCardEnter} volume={0.3} />
        <SfxCue file="sfx_paper_whoosh.wav" from={SHORT_CUES.endPointerStart} volume={0.36} />
        <SfxCue file="sfx_chime.wav" from={SHORT_CUES.endPointerStart + 8} volume={0.42} />
      </main>
    </AbsoluteFill>
  );
};

export const AirplaneSeatShort: React.FC<AirplaneSeatShortProps> = (props) => (
  <ErrorBoundary>
    <AirplaneSeatShortScene {...props} />
  </ErrorBoundary>
);
