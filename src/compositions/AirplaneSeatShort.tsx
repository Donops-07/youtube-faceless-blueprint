import React, {useId, useMemo} from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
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
import {SketchCard} from '../components/sketch/SketchCard';
import {DrawCircle, DrawPath, DrawRect, DrawSvgText} from '../components/sketch/SketchDrawSvg';
import {SketchPathGroup} from '../components/sketch/SketchPathGroup';
import {SketchText} from '../components/sketch/SketchText';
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
import {drawProgress, getFillSweepClipPath, stageProgress} from '../lib/drawEngine';
import {getBoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughRectPaths} from '../lib/roughPaths';

export interface AirplaneSeatShortProps {
  readonly showSafeZones?: boolean;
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
        top: -16,
        left: '50%',
        width: 146,
        height: 30,
        backgroundColor: 'rgba(245, 232, 188, 0.90)',
        border: '2px solid rgba(31, 35, 40, 0.22)',
        borderRadius: 3,
        transform: `translateX(-50%) rotate(${rotate}deg)`,
        pointerEvents: 'none',
        zIndex: 4,
        ...(clip ? {clipPath: clip} : {}),
      }}
    />
  );
};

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
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const earlyGridClipId = `short-early-grid-${uid}`;
  const urgentGridClipId = `short-urgent-grid-${uid}`;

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
    // 1. HOOK BEAT 1 (f0..257): Animated 14A/14B cabin + drawn price tags + SAME LEGROOM pill
    if (frame < SHORT_CUES.beat2Start) {
      const tag14AP = drawProgress(frame, SHORT_CUES.seat14APricePop, 13);
      const tag14BP = drawProgress(frame, SHORT_CUES.seat14BPricePop, 13);
      const samePillP = drawProgress(frame, SHORT_CUES.sameTagFrame, 14);
      const bubbleD =
        'M 20 4 L 228 4 Q 244 4 244 20 L 244 114 Q 244 130 228 130 L 142 130 L 124 152 L 106 130 L 20 130 Q 4 130 4 114 L 4 20 Q 4 4 20 4 Z';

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
          }}
        >
          {/* Giant mobile-legible drawn SVG speech-tag bubbles aligned over 14A & 14B */}
          <div style={{position: 'relative', width: 870, height: 174}}>
            {tag14AP > 0.001 ? (
              <div
                style={{
                  position: 'absolute',
                  left: 309,
                  top: 8,
                  width: 248,
                  height: 158,
                  transform: 'rotate(-2.5deg)',
                }}
              >
                <svg
                  width={248}
                  height={158}
                  viewBox="0 0 248 158"
                  style={{display: 'block', overflow: 'visible'}}
                  aria-label="Seat 14A $140"
                >
                  <DrawPath
                    d={bubbleD}
                    fill="#E0F2FE"
                    stroke={colors.skyPen}
                    strokeWidth={5}
                    strokeLinejoin="round"
                    bbox={{x: 2, y: 2, w: 244, h: 152}}
                    fillDirection="diag"
                    progress={tag14AP}
                    outlineEnd={0.6}
                    fillStart={0.34}
                  />
                  <DrawSvgText
                    x={124}
                    y={44}
                    clipX={16}
                    clipY={12}
                    clipWidth={216}
                    clipHeight={42}
                    progress={stageProgress(tag14AP, 0.36, 0.86)}
                    textAnchor="middle"
                    fontFamily={fonts.number}
                    fontSize={26}
                    fontWeight={700}
                    letterSpacing="0.06em"
                    fill={colors.skyPen}
                  >
                    SEAT 14A
                  </DrawSvgText>
                  <DrawSvgText
                    x={124}
                    y={110}
                    clipX={16}
                    clipY={44}
                    clipWidth={216}
                    clipHeight={82}
                    progress={stageProgress(tag14AP, 0.46, 1.0)}
                    textAnchor="middle"
                    fontFamily={fonts.number}
                    fontSize={72}
                    fontWeight={700}
                    fill={colors.skyPen}
                    style={TABULAR_NUMS}
                  >
                    $140
                  </DrawSvgText>
                </svg>
              </div>
            ) : null}

            {tag14BP > 0.001 ? (
              <div
                style={{
                  position: 'absolute',
                  left: 582,
                  top: 8,
                  width: 248,
                  height: 158,
                  transform: 'rotate(2.5deg)',
                }}
              >
                <svg
                  width={248}
                  height={158}
                  viewBox="0 0 248 158"
                  style={{display: 'block', overflow: 'visible'}}
                  aria-label="Seat 14B $680"
                >
                  <DrawPath
                    d={bubbleD}
                    fill="#FEF2F2"
                    stroke={colors.red}
                    strokeWidth={5}
                    strokeLinejoin="round"
                    bbox={{x: 2, y: 2, w: 244, h: 152}}
                    fillDirection="diag"
                    progress={tag14BP}
                    outlineEnd={0.6}
                    fillStart={0.34}
                  />
                  <DrawSvgText
                    x={124}
                    y={44}
                    clipX={16}
                    clipY={12}
                    clipWidth={216}
                    clipHeight={42}
                    progress={stageProgress(tag14BP, 0.36, 0.86)}
                    textAnchor="middle"
                    fontFamily={fonts.number}
                    fontSize={26}
                    fontWeight={700}
                    letterSpacing="0.06em"
                    fill={colors.red}
                  >
                    SEAT 14B
                  </DrawSvgText>
                  <DrawSvgText
                    x={124}
                    y={110}
                    clipX={16}
                    clipY={44}
                    clipWidth={216}
                    clipHeight={82}
                    progress={stageProgress(tag14BP, 0.46, 1.0)}
                    textAnchor="middle"
                    fontFamily={fonts.number}
                    fontSize={72}
                    fontWeight={700}
                    fill={colors.red}
                    style={TABULAR_NUMS}
                  >
                    $680
                  </DrawSvgText>
                </svg>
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
              drawDurationFrames={24}
            />
          </div>

          {/* Single clean drawn pill once spoken */}
          <div
            style={{
              height: 92,
              marginTop: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {samePillP > 0.001 ? (
              <SketchCard
                id="short-same-legroom-pill"
                width={700}
                height={80}
                borderRadius={40}
                backgroundColor={colors.cardBg}
                strokeColor={colors.ink}
                strokeWidth={4}
                roughness={0.95}
                progress={samePillP}
                boilSeed={boilSeed}
                style={{width: 700, height: 80}}
                contentStyle={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 28px',
                  boxSizing: 'border-box',
                }}
              >
                <span
                  style={{
                    fontFamily: fonts.number,
                    fontSize: 44,
                    fontWeight: 700,
                    letterSpacing: '0.02em',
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

    // 2. HOOK BEAT 2 (f258..335): Drawn tilted myth card + opaque cream THEY'RE NOT stamp
    if (frame < SHORT_CUES.beat3Start) {
      const cardP = drawProgress(frame, SHORT_CUES.beat2Start, 16);
      const bgClip = getFillSweepClipPath(stageProgress(cardP, 0.24, 0.72), 'diag');
      const doodleP = drawProgress(frame, SHORT_CUES.beat2Start + 8, 18);
      const headlineP = drawProgress(frame, SHORT_CUES.beat2Start + 16, 18);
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
      const stampDrawP = drawProgress(frame, SHORT_CUES.theyreNotStampFrame, 10);
      const mv = mythCardVariants[boilSeed];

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
              width: 830,
              height: 570,
              borderRadius: 16,
              transform: 'rotate(-1.6deg)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 30,
              padding: '46px 46px',
              boxSizing: 'border-box',
            }}
          >
            {/* Swept cream paper backing */}
            {stageProgress(cardP, 0.24, 0.72) > 0.001 ? (
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 6,
                  backgroundColor: colors.cardBg,
                  borderRadius: 12,
                  pointerEvents: 'none',
                  ...(bgClip ? {clipPath: bgClip} : {}),
                }}
              />
            ) : null}

            <TapeStrip rotate={2.2} progress={stageProgress(cardP, 0.45, 0.85)} />

            <svg
              width={830}
              height={570}
              viewBox="0 0 830 570"
              style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
              aria-hidden="true"
            >
              <SketchPathGroup
                strokePaths={mv.strokePaths}
                progress={stageProgress(cardP, 0, 0.62)}
              />
            </svg>

            {/* Dice + $? tag focal doodle drawn stroke-by-stroke (clears before THEY'RE NOT card) */}
            {doodleP > 0.001 ? (
              <svg
                width={320}
                height={186}
                viewBox="0 0 280 164"
                style={{position: 'relative', zIndex: 1, opacity: doodleOpacity}}
                aria-hidden="true"
              >
                <g transform="translate(38, 28) rotate(-12)">
                  <DrawRect
                    x={0}
                    y={0}
                    width={96}
                    height={96}
                    rx={16}
                    fill="#FEF3C7"
                    stroke={colors.ink}
                    strokeWidth={4.5}
                    progress={stageProgress(doodleP, 0, 0.78)}
                  />
                  <DrawCircle cx={26} cy={26} r={8} fill={colors.ink} progress={stageProgress(doodleP, 0.52, 0.85)} />
                  <DrawCircle cx={70} cy={70} r={8} fill={colors.ink} progress={stageProgress(doodleP, 0.62, 0.92)} />
                  <DrawCircle cx={48} cy={48} r={8} fill={colors.ink} progress={stageProgress(doodleP, 0.7, 1.0)} />
                </g>
                <g transform="translate(140, 32) rotate(14)">
                  <DrawPath
                    d="M0 26 L32 0 L118 0 L118 84 L32 84 Z"
                    fill="#FEE2E2"
                    stroke={colors.ink}
                    strokeWidth={4.5}
                    strokeLinejoin="round"
                    bbox={{x: -2, y: -2, w: 122, h: 88}}
                    fillDirection="ltr"
                    progress={stageProgress(doodleP, 0.16, 0.9)}
                  />
                  <DrawCircle
                    cx={30}
                    cy={42}
                    r={8}
                    fill={colors.cardBg}
                    stroke={colors.ink}
                    strokeWidth={3.2}
                    progress={stageProgress(doodleP, 0.5, 0.9)}
                  />
                  <DrawSvgText
                    x={74}
                    y={59}
                    clipX={36}
                    clipY={12}
                    clipWidth={78}
                    clipHeight={62}
                    progress={stageProgress(doodleP, 0.58, 1.0)}
                    textAnchor="middle"
                    fontFamily={fonts.number}
                    fontSize={48}
                    fontWeight={700}
                    fill={colors.red}
                  >
                    $?
                  </DrawSvgText>
                </g>
              </svg>
            ) : null}

            <SketchText
              progress={headlineP}
              style={{
                position: 'relative',
                zIndex: 1,
                fontFamily: fonts.headline,
                fontSize: 76,
                fontWeight: 700,
                color: colors.ink,
                textAlign: 'center',
                lineHeight: 1.06,
              }}
            >
              The Airline Is Cheating You
            </SketchText>

            {strikeProg > 0.01 ? (
              <svg
                width={830}
                height={570}
                viewBox="0 0 830 570"
                style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2}}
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

            {stampDrawP > 0.001 ? (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '44%',
                  zIndex: 3,
                  transform: 'translate(-50%, -50%) rotate(-7deg)',
                }}
              >
                <SketchCard
                  id="short-theyre-not-stamp"
                  width={590}
                  height={128}
                  borderRadius={18}
                  backgroundColor="#FFFBF5"
                  strokeColor={colors.red}
                  strokeWidth={7.5}
                  roughness={1.0}
                  progress={stampDrawP}
                  boilSeed={boilSeed}
                  style={{width: 590, height: 128}}
                  contentStyle={{
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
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
                </SketchCard>
              </div>
            ) : null}
          </div>
        </div>
      );
    }

    // 3. HOOK BEAT 3 (f336..455): Full unclipped 180-seat jet drawn + 10 sequential cross-outs + LOSING MONEY
    if (frame < SHORT_CUES.dividerStart) {
      const headP = drawProgress(frame, SHORT_CUES.beat3Start, 14);
      const planeDrawP = drawProgress(frame, SHORT_CUES.beat3Start, 24);
      const vanishProgress = interpolate(
        frame,
        [SHORT_CUES.beat3Start + 18, SHORT_CUES.losingMoneyStampFrame - 4],
        [0, 10],
        {...CLAMP, easing: Easing.inOut(Easing.cubic)}
      );
      const stampLossP = drawProgress(frame, SHORT_CUES.losingMoneyStampFrame, 11);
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
          }}
        >
          <SketchText
            progress={headP}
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
          </SketchText>

          <div
            style={{
              width: 864,
              transform: `translateX(${joltX.toFixed(1)}px)`,
            }}
          >
            <CleanCabinGrid180
              vanishedCount={Math.floor(vanishProgress)}
              vanishProgress={vanishProgress}
              drawProgress={planeDrawP}
              boilSeed={boilSeed}
            />
          </div>

          <div style={{height: 128, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            {stampLossP > 0.001 ? (
              <div style={{transform: 'rotate(-3deg)'}}>
                <SketchCard
                  id="short-losing-money-stamp"
                  width={650}
                  height={124}
                  borderRadius={18}
                  backgroundColor="#FEF2F2"
                  strokeColor={colors.red}
                  strokeWidth={7.5}
                  roughness={1.0}
                  progress={stampLossP}
                  boilSeed={boilSeed}
                  style={{width: 650, height: 124}}
                  contentStyle={{
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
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
                </SketchCard>
              </div>
            ) : null}
          </div>
        </div>
      );
    }

    // 4. DIVIDER (f456..467, 12 frames): Fast 7-frame drawn 45 vs. 10 card
    if (frame < SHORT_CUES.showdownStart) {
      const divDrawP = drawProgress(frame, SHORT_CUES.dividerStart, 7);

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
          <div style={{transform: 'rotate(-2.5deg)'}}>
            <SketchCard
              id="short-divider-card"
              width={560}
              height={178}
              borderRadius={22}
              backgroundColor={colors.cardBg}
              strokeColor={colors.ink}
              strokeWidth={7.5}
              roughness={1.05}
              progress={divDrawP}
              boilSeed={boilSeed}
              style={{width: 560, height: 178}}
              contentStyle={{
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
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
            </SketchCard>
          </div>
        </div>
      );
    }

    // 5. 45 vs. 10 SHOWDOWN (f468..966)
    if (frame < SHORT_CUES.roleSummaryStart) {
      const headP = drawProgress(frame, SHORT_CUES.showdownStart, 10);
      const earlyCardP = drawProgress(frame, SHORT_CUES.showdownStart, 16);
      const earlyFilledFloat = interpolate(
        frame,
        [SHORT_CUES.earlyBlockFillStart, SHORT_CUES.earlyBlockFillStart + 94],
        [0, SHORT_SHOWDOWN_MATH.earlySeats],
        {...CLAMP, easing: Easing.out(Easing.quad)}
      );
      const earlyRevPulse = interpolate(
        frame,
        [SHORT_CUES.earlyRevenueCue, SHORT_CUES.earlyRevenueCue + 14],
        [0, 1],
        CLAMP
      );

      const urgentCardP = drawProgress(frame, SHORT_CUES.urgentBlockStart, 15);
      const urgentFilledFloat = interpolate(
        frame,
        [SHORT_CUES.urgentBlockStart + 3, SHORT_CUES.urgentBlockStart + 86],
        [0, SHORT_SHOWDOWN_MATH.urgentSeats],
        {...CLAMP, easing: Easing.out(Easing.quad)}
      );
      const urgentRevPulse = interpolate(
        frame,
        [SHORT_CUES.urgentRevenueCue, SHORT_CUES.urgentRevenueCue + 14],
        [0, 1],
        CLAMP
      );
      const punchDrawP = drawProgress(frame, SHORT_CUES.punchBadgeFrame, 13);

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
          }}
        >
          <SketchText
            progress={headP}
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
          </SketchText>

          {/* Top block: 45 Early Seats × $140 -> $6,300 */}
          <SketchCard
            id="short-early-card"
            width={854}
            height={286}
            borderRadius={18}
            backgroundColor={colors.cardBg}
            strokeColor={colors.ink}
            strokeWidth={4}
            roughness={1.0}
            progress={earlyCardP}
            boilSeed={boilSeed}
            style={{width: 854, minHeight: 286}}
            contentStyle={{
              padding: '22px 26px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            {(contentP) => (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <SketchText
                    as="span"
                    progress={contentP}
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
                  </SketchText>
                  <SketchText
                    as="span"
                    progress={stageProgress(contentP, 0.25, 1.0)}
                    style={{
                      fontFamily: fonts.number,
                      fontSize: 64,
                      fontWeight: 700,
                      color: colors.green,
                      whiteSpace: 'nowrap',
                      display: 'inline-block',
                      transform:
                        frame >= SHORT_CUES.earlyRevenueCue
                          ? `scale(${(1 + 0.08 * Math.sin(earlyRevPulse * Math.PI)).toFixed(3)})`
                          : 'scale(1)',
                      ...TABULAR_NUMS,
                    }}
                  >
                    {earlyRevText}
                  </SketchText>
                </div>

                <svg
                  width={738}
                  height={138}
                  viewBox="0 0 738 138"
                  style={{alignSelf: 'center', display: 'block'}}
                  aria-label="45 early-bird seats grid"
                >
                  {contentP > 0.001 && contentP < 0.999 ? (
                    <defs>
                      <clipPath id={earlyGridClipId}>
                        <rect x={-4} y={-4} width={746 * contentP} height={146} />
                      </clipPath>
                    </defs>
                  ) : null}
                  {contentP > 0.001 ? (
                    <g {...(contentP < 0.999 ? {clipPath: `url(#${earlyGridClipId})`} : {})}>
                      {Array.from({length: SHORT_SHOWDOWN_MATH.earlySeats}, (_, idx) => {
                        const col = idx % 15;
                        const row = Math.floor(idx / 15);
                        const x = col * 50;
                        const y = row * 50;
                        const fillFrac = Math.max(0, Math.min(1, earlyFilledFloat - idx));
                        return (
                          <g key={idx}>
                            <rect
                              x={x}
                              y={y}
                              width={38}
                              height={38}
                              rx={7}
                              fill="none"
                              stroke={fillFrac > 0.02 ? colors.ink : 'rgba(31, 35, 40, 0.24)'}
                              strokeWidth={fillFrac > 0.02 ? 2.2 : 1.8}
                              {...(fillFrac > 0.02 ? {} : {strokeDasharray: '4 3'})}
                            />
                            {fillFrac > 0.001 ? (
                              <rect
                                x={x + 1}
                                y={y + 1}
                                width={Math.max(0, 36 * fillFrac)}
                                height={36}
                                rx={6}
                                fill="#16A34A"
                              />
                            ) : null}
                          </g>
                        );
                      })}
                    </g>
                  ) : null}
                </svg>
              </>
            )}
          </SketchCard>

          {/* Bottom block: hidden until urgentBlockStart, then drawn on with amber sweeps */}
          <div style={{width: 854, minHeight: 226}}>
            {urgentCardP > 0.001 ? (
              <SketchCard
                id="short-urgent-card"
                width={854}
                height={226}
                borderRadius={20}
                backgroundColor="#FFFBEB"
                strokeColor={colors.red}
                strokeWidth={5.5}
                roughness={1.0}
                progress={urgentCardP}
                boilSeed={boilSeed}
                style={{width: 854, minHeight: 226}}
                contentStyle={{
                  padding: '24px 26px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 20,
                }}
              >
                {(contentP) => (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <SketchText
                        as="span"
                        progress={contentP}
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
                      </SketchText>
                      <SketchText
                        as="span"
                        progress={stageProgress(contentP, 0.25, 1.0)}
                        style={{
                          fontFamily: fonts.number,
                          fontSize: 76,
                          fontWeight: 700,
                          color: colors.red,
                          whiteSpace: 'nowrap',
                          display: 'inline-block',
                          transform:
                            frame >= SHORT_CUES.urgentRevenueCue
                              ? `scale(${(1 + 0.09 * Math.sin(urgentRevPulse * Math.PI)).toFixed(3)})`
                              : 'scale(1)',
                          ...TABULAR_NUMS,
                        }}
                      >
                        {urgentRevText}
                      </SketchText>
                    </div>

                    <svg
                      width={766}
                      height={68}
                      viewBox="0 0 766 68"
                      style={{alignSelf: 'center', display: 'block'}}
                      aria-label="10 last-minute seats strip"
                    >
                      {contentP > 0.001 && contentP < 0.999 ? (
                        <defs>
                          <clipPath id={urgentGridClipId}>
                            <rect x={-4} y={-4} width={774 * contentP} height={76} />
                          </clipPath>
                        </defs>
                      ) : null}
                      {contentP > 0.001 ? (
                        <g {...(contentP < 0.999 ? {clipPath: `url(#${urgentGridClipId})`} : {})}>
                          {Array.from({length: SHORT_SHOWDOWN_MATH.urgentSeats}, (_, idx) => {
                            const x = idx * 78;
                            const fillFrac = Math.max(0, Math.min(1, urgentFilledFloat - idx));
                            return (
                              <g key={idx}>
                                <rect
                                  x={x}
                                  y={2}
                                  width={64}
                                  height={64}
                                  rx={12}
                                  fill="none"
                                  stroke={fillFrac > 0.02 ? colors.red : 'rgba(220, 38, 38, 0.28)'}
                                  strokeWidth={fillFrac > 0.02 ? 4 : 2.5}
                                  {...(fillFrac > 0.02 ? {} : {strokeDasharray: '5 4'})}
                                />
                                {fillFrac > 0.001 ? (
                                  <rect
                                    x={x + 2}
                                    y={4}
                                    width={Math.max(0, 60 * fillFrac)}
                                    height={60}
                                    rx={10}
                                    fill={colors.amber}
                                  />
                                ) : null}
                              </g>
                            );
                          })}
                        </g>
                      ) : null}
                    </svg>
                  </>
                )}
              </SketchCard>
            ) : null}
          </div>

          {/* Punch badge drawn on cue: +$500 · 35 FEWER PEOPLE */}
          <div style={{height: 102, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            {punchDrawP > 0.001 ? (
              <div style={{transform: 'rotate(-1.5deg)'}}>
                <SketchCard
                  id="short-punch-badge"
                  width={760}
                  height={94}
                  borderRadius={16}
                  backgroundColor="#18181B"
                  strokeColor={colors.amber}
                  strokeWidth={5}
                  roughness={0.95}
                  progress={punchDrawP}
                  boilSeed={boilSeed}
                  style={{width: 760, height: 94}}
                  contentStyle={{
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    whiteSpace: 'nowrap',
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
                </SketchCard>
              </div>
            ) : null}
          </div>
        </div>
      );
    }

    // 6. ROLE SUMMARY (f967..1333): Two clean stacked drawn sketch cards
    if (frame < SHORT_CUES.endPointerStart) {
      const headP = drawProgress(frame, SHORT_CUES.roleSummaryStart, 13);
      const card1P = drawProgress(frame, SHORT_CUES.roleSummaryStart + 2, 18);
      const card2P = drawProgress(frame, SHORT_CUES.role14BCardEnter, 18);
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
          }}
        >
          <SketchText
            progress={headP}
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
          </SketchText>

          {/* Card 1: 14A EARLY ($140) */}
          <SketchCard
            id="short-role-14a-card"
            width={840}
            height={216}
            borderRadius={20}
            backgroundColor={is14AActive ? '#E0F2FE' : colors.cardBg}
            strokeColor={is14AActive ? colors.skyPen : colors.ink}
            strokeWidth={is14AActive ? 6 : 4}
            roughness={1.0}
            progress={card1P}
            boilSeed={boilSeed}
            style={{
              width: 840,
              minHeight: 216,
              opacity: is14BActive ? 0.74 : 1,
            }}
            contentStyle={{
              padding: '34px 36px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            {(contentP) => (
              <>
                <SketchText
                  progress={contentP}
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
                </SketchText>
                <SketchText
                  progress={stageProgress(contentP, 0.25, 1.0)}
                  style={{
                    fontFamily: fonts.headline,
                    fontSize: 46,
                    fontWeight: 700,
                    color: colors.ink,
                    lineHeight: 1.22,
                  }}
                >
                  Locks in the base so the plane can fly
                </SketchText>
              </>
            )}
          </SketchCard>

          {/* Card 2: 14B URGENT ($680) — hidden until cue, then drawn */}
          <div style={{width: 840, minHeight: 216}}>
            {card2P > 0.001 ? (
              <SketchCard
                id="short-role-14b-card"
                width={840}
                height={216}
                borderRadius={20}
                backgroundColor={is14BActive ? '#FEF2F2' : colors.cardBg}
                strokeColor={is14BActive ? colors.red : colors.ink}
                strokeWidth={is14BActive ? 6 : 4}
                roughness={1.0}
                progress={card2P}
                boilSeed={boilSeed}
                style={{
                  width: 840,
                  minHeight: 216,
                  opacity: is14AActive ? 0.74 : 1,
                }}
                contentStyle={{
                  padding: '34px 36px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                {(contentP) => (
                  <>
                    <SketchText
                      progress={contentP}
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
                    </SketchText>
                    <SketchText
                      progress={stageProgress(contentP, 0.25, 1.0)}
                      style={{
                        fontFamily: fonts.headline,
                        fontSize: 46,
                        fontWeight: 700,
                        color: colors.ink,
                        lineHeight: 1.22,
                      }}
                    >
                      Covers empty-seat risk → profit
                    </SketchText>
                  </>
                )}
              </SketchCard>
            ) : null}
          </div>
        </div>
      );
    }

    // 7. END POINTER (f1334..1409): Middle-lower safe zone card (bottom 360px clear)
    const endCardP = drawProgress(frame, SHORT_CUES.endPointerStart, 16);
    const questionP = drawProgress(frame, SHORT_CUES.endPointerStart + 10, 16);
    const ctaPillP = drawProgress(frame, SHORT_CUES.endPointerStart + 18, 14);
    const ctaClip = getFillSweepClipPath(ctaPillP, 'ltr');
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
        }}
      >
        <SketchCard
          id="short-end-pointer-card"
          width={840}
          height={452}
          borderRadius={22}
          backgroundColor={colors.cardBg}
          strokeColor={colors.ink}
          strokeWidth={5}
          roughness={1.0}
          showTape
          tapeRotate={-1.8}
          progress={endCardP}
          boilSeed={boilSeed}
          style={{width: 840, minHeight: 452}}
          contentStyle={{
            padding: '44px 36px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 28,
          }}
        >
          {(contentP) => {
            const logoClip = getFillSweepClipPath(stageProgress(contentP, 0, 0.72), 'ltr');
            return (
              <>
                {/* Small Drawn Logic brand badge */}
                <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
                  {stageProgress(contentP, 0, 0.72) > 0.001 ? (
                    <Img
                      src={staticFile(DRAWN_LOGIC_BRAND.logoFile)}
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: '50%',
                        border: `3px solid ${colors.ink}`,
                        objectFit: 'cover',
                        backgroundColor: '#FFFFFF',
                        ...(logoClip ? {clipPath: logoClip} : {}),
                      }}
                    />
                  ) : null}
                  <SketchText
                    as="span"
                    progress={stageProgress(contentP, 0.25, 1.0)}
                    style={{
                      fontFamily: fonts.number,
                      fontSize: 44,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      color: colors.ink,
                    }}
                  >
                    DRAWN LOGIC
                  </SketchText>
                </div>

                <SketchText
                  progress={questionP}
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
                </SketchText>

                {ctaPillP > 0.001 ? (
                  <div
                    style={{
                      backgroundColor: '#18181B',
                      borderRadius: 16,
                      padding: '18px 34px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      whiteSpace: 'nowrap',
                      ...(ctaClip ? {clipPath: ctaClip} : {}),
                    }}
                  >
                    <SketchText
                      as="span"
                      progress={stageProgress(ctaPillP, 0.28, 1.0)}
                      style={{
                        fontFamily: fonts.number,
                        fontSize: 46,
                        fontWeight: 700,
                        color: '#FFFFFF',
                      }}
                    >
                      Tap the linked video below
                    </SketchText>
                    <span
                      style={{
                        fontFamily: fonts.number,
                        fontSize: 48,
                        fontWeight: 700,
                        color: colors.amber,
                        display: 'inline-block',
                        transform: `translateY(${arrowBob.toFixed(1)}px)`,
                        visibility: ctaPillP > 0.72 ? 'visible' : 'hidden',
                      }}
                    >
                      ↓
                    </span>
                  </div>
                ) : null}
              </>
            );
          }}
        </SketchCard>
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
