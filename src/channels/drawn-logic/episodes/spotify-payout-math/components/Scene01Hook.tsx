import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  DIVERTED_FROM_YOU_CENTS,
  EMINEM_PAYOUT_CENTS,
  SHAKIRA_PAYOUT_CENTS,
  SPOTIFY_CUT_CENTS,
  SUBSCRIPTION_CENTS,
  YOUR_ARTISTS_TOTAL_CENTS,
  formatCents,
} from '../data';
import {CLAMP, INK_SHADOW, INK_SHADOW_SM, SPOTIFY_THEME, TABULAR_NUMS} from '../theme';
import {BankAccountPhone} from './BankAccountPhone';
import {RoughMarkerHighlight, RoughPaperCard, RoughSvgCurve, RoughSvgLine} from './RoughSketch';

interface Scene01HookProps {
  readonly chargeOffset: number;
  readonly circleOffset: number;
  readonly expectationOffset: number;
  readonly artistsOffset: number;
  readonly listenOffset: number;
  readonly itDoesNotOffset: number;
  readonly superstarOffset: number;
  readonly zeroPlaysOffset: number;
  readonly hereIsProofOffset: number;
}

export const Scene01Hook: React.FC<Scene01HookProps> = ({
  chargeOffset,
  circleOffset,
  expectationOffset,
  artistsOffset,
  listenOffset,
  itDoesNotOffset,
  superstarOffset,
  zeroPlaysOffset,
  hereIsProofOffset,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Phone entrance & Beat 1 -> Beat 2 slide
  const phoneEnter = spring({frame, fps, config: {damping: 16, stiffness: 120}});
  const phoneSlide =
    frame >= expectationOffset
      ? spring({frame: frame - expectationOffset, fps, config: {damping: 16, stiffness: 115}})
      : 0;

  const phoneLeft = interpolate(phoneSlide, [0, 1], [730, 104], CLAMP);
  const phoneScale = interpolate(phoneSlide, [0, 1], [1.08, 0.95], CLAMP);
  const phoneTranslateY = interpolate(phoneEnter, [0, 1], [54, 0], CLAMP);

  // 4-frame subtle stage shake on "It does not"
  const shakeDelta = frame - itDoesNotOffset;
  let shakeX = 0;
  let shakeY = 0;
  if (shakeDelta >= 0 && shakeDelta < 4) {
    shakeX = [6, -5, 4, -2][shakeDelta] ?? 0;
    shakeY = [3, -4, 2, -1][shakeDelta] ?? 0;
  }

  // Beat 2 progressive springs
  const headlineEnter =
    frame >= expectationOffset
      ? spring({frame: frame - expectationOffset, fps, config: {damping: 15, stiffness: 135}})
      : 0;
  const chipEnter =
    frame >= expectationOffset + 6
      ? spring({frame: frame - (expectationOffset + 6), fps, config: {damping: 14, stiffness: 150}})
      : 0;
  const greenArrowDraw = interpolate(
    frame,
    [expectationOffset + 10, expectationOffset + 28],
    [0, 1],
    {...CLAMP, easing: Easing.out(Easing.cubic)}
  );
  const eminemEnter =
    frame >= artistsOffset
      ? spring({frame: frame - artistsOffset, fps, config: {damping: 13, stiffness: 160}})
      : 0;
  const shakiraEnter =
    frame >= listenOffset
      ? spring({frame: frame - listenOffset, fps, config: {damping: 13, stiffness: 160}})
      : 0;

  // Beat 3 betrayal springs
  const isBetrayal = frame >= itDoesNotOffset;
  const redXSlam = isBetrayal
    ? spring({frame: frame - itDoesNotOffset, fps, config: {damping: 11, stiffness: 220}})
    : 0;
  const notWorksEnter =
    frame >= itDoesNotOffset + 3
      ? spring({frame: frame - (itDoesNotOffset + 3), fps, config: {damping: 13, stiffness: 180}})
      : 0;

  const showSuperstar = frame >= superstarOffset;
  const redArrowDraw = interpolate(frame, [superstarOffset, superstarOffset + 18], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const superstarEnter = showSuperstar
    ? spring({frame: frame - superstarOffset, fps, config: {damping: 14, stiffness: 150}})
    : 0;
  const tinyChipEnter = showSuperstar
    ? spring({frame: frame - superstarOffset, fps, config: {damping: 14, stiffness: 165}})
    : 0;
  const stolenTagEnter =
    frame >= superstarOffset + 6
      ? spring({frame: frame - (superstarOffset + 6), fps, config: {damping: 13, stiffness: 170}})
      : 0;

  const showZeroPlays = frame >= zeroPlaysOffset;
  const zeroStampSlam = showZeroPlays
    ? spring({frame: frame - zeroPlaysOffset, fps, config: {damping: 11, stiffness: 230}})
    : 0;

  const showProof = frame >= hereIsProofOffset;
  const proofEnter = showProof
    ? spring({frame: frame - hereIsProofOffset, fps, config: {damping: 14, stiffness: 160}})
    : 0;

  const expectedDim = isBetrayal
    ? interpolate(frame, [itDoesNotOffset, itDoesNotOffset + 10], [1, 0.3], CLAMP)
    : 1;

  return (
    <AbsoluteFill
      style={{
        transform: shakeX !== 0 || shakeY !== 0 ? `translate(${shakeX}px, ${shakeY}px)` : undefined,
      }}
    >
      {/* === PROGRESSIVE SVG ARROWS & RED X OVERLAY === */}
      {frame >= expectationOffset ? (
        <svg
          width={1920}
          height={1080}
          viewBox="0 0 1920 1080"
          aria-hidden="true"
          style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3}}
        >
          <defs>
            <clipPath id="hook-green-clip">
              <rect
                x={710}
                y={320}
                width={Math.max(0, 326 * greenArrowDraw)}
                height={260}
              />
            </clipPath>
            <clipPath id="hook-red-clip">
              <rect
                x={710}
                y={520}
                width={Math.max(0, 332 * redArrowDraw)}
                height={260}
              />
            </clipPath>
            <marker
              id="hook-green-arrow"
              viewBox="0 0 36 36"
              refX={24}
              refY={18}
              markerWidth={36}
              markerHeight={36}
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path d="M6 6 L28 18 L6 30 L12 18 Z" fill={SPOTIFY_THEME.colors.forestGreen} />
            </marker>
            <marker
              id="hook-red-arrow"
              viewBox="0 0 44 44"
              refX={30}
              refY={22}
              markerWidth={44}
              markerHeight={44}
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path d="M6 6 L34 22 L6 38 L14 22 Z" fill={SPOTIFY_THEME.colors.crimson} />
            </marker>
          </defs>

          {/* Expected Forest Green dotted arrow */}
          {greenArrowDraw > 0.01 ? (
            <g clipPath="url(#hook-green-clip)" opacity={expectedDim}>
              <RoughSvgCurve
                points={[
                  [734, 502],
                  [876, 424],
                  [1014, 396],
                ]}
                seed={240}
                stroke={SPOTIFY_THEME.colors.forestGreen}
                strokeWidth={7}
                strokeDasharray="14 10"
                markerEnd="url(#hook-green-arrow)"
              />
            </g>
          ) : null}

          {/* Thick Crimson Hijack Arrow */}
          {showSuperstar && redArrowDraw > 0.01 ? (
            <g clipPath="url(#hook-red-clip)">
              <RoughSvgCurve
                points={[
                  [734, 536],
                  [848, 694],
                  [1012, 706],
                ]}
                seed={280}
                stroke={SPOTIFY_THEME.colors.crimson}
                strokeWidth={11}
                markerEnd="url(#hook-red-arrow)"
              />
            </g>
          ) : null}

          {/* Slammed Crimson Rough.js X over expected green path */}
          {isBetrayal ? (
            <g
              transform={`translate(876 426) scale(${interpolate(redXSlam, [0, 1], [1.45, 1], CLAMP)}) translate(-876 -426)`}
              opacity={interpolate(redXSlam, [0, 0.35], [0, 1], CLAMP)}
            >
              <RoughSvgLine
                x1={812}
                y1={362}
                x2={940}
                y2={490}
                seed={291}
                stroke={SPOTIFY_THEME.colors.crimson}
                strokeWidth={14}
                roughness={1.5}
              />
              <RoughSvgLine
                x1={940}
                y1={362}
                x2={812}
                y2={490}
                seed={292}
                stroke={SPOTIFY_THEME.colors.crimson}
                strokeWidth={14}
                roughness={1.5}
              />
            </g>
          ) : null}
        </svg>
      ) : null}

      {/* === BANK ACCOUNT -> SPOTIFY PHONE (CENTERED IN BEAT 1, SLIDES LEFT IN BEAT 2) === */}
      <div
        style={{
          position: 'absolute',
          left: phoneLeft,
          top: 148,
          transform: `translateY(${phoneTranslateY}px) scale(${phoneScale})`,
          transformOrigin: 'center center',
          zIndex: 4,
        }}
      >
        <BankAccountPhone
          chargeOffset={chargeOffset}
          circleOffset={circleOffset}
          nowPlayingOffset={artistsOffset}
          shakiraSwitchOffset={listenOffset}
        />
      </div>

      {/* === BEAT 2 & BEAT 3 (RIGHT SIDE 100% EMPTY DURING BEAT 1) === */}
      {frame >= expectationOffset ? (
        <>
          {/* Headline */}
          <div
            style={{
              position: 'absolute',
              left: 616,
              top: 122,
              width: 1200,
              opacity: interpolate(headlineEnter, [0, 0.5], [0, 1], CLAMP),
              transform: `translateY(${interpolate(headlineEnter, [0, 1], [24, 0], CLAMP)}px)`,
              zIndex: 2,
            }}
          >
            <div
              style={{
                display: 'inline-block',
                padding: '6px 22px',
                borderRadius: 999,
                backgroundColor: isBetrayal
                  ? SPOTIFY_THEME.colors.crimsonWash
                  : SPOTIFY_THEME.colors.yellowMarker,
                border: `2.5px solid ${isBetrayal ? SPOTIFY_THEME.colors.crimson : SPOTIFY_THEME.colors.ink}`,
                boxShadow: INK_SHADOW_SM,
                fontFamily: SPOTIFY_THEME.fonts.mono,
                fontSize: 28,
                fontWeight: 700,
                color: isBetrayal ? SPOTIFY_THEME.colors.crimson : SPOTIFY_THEME.colors.ink,
                letterSpacing: '0.04em',
                marginBottom: 18,
              }}
            >
              {isBetrayal ? "SPOTIFY'S REAL MATH" : `MONTHLY AUTOPAY • ${formatCents(SUBSCRIPTION_CENTS)}`}
            </div>
            <h1
              style={{
                fontFamily: SPOTIFY_THEME.fonts.display,
                fontSize: 64,
                fontWeight: 700,
                color: SPOTIFY_THEME.colors.ink,
                margin: 0,
                lineHeight: 1.06,
                whiteSpace: 'nowrap',
              }}
            >
              {isBetrayal ? (
                <>
                  Where your{' '}
                  <RoughMarkerHighlight color={SPOTIFY_THEME.colors.crimsonWash} seed={128}>
                    <span style={{color: SPOTIFY_THEME.colors.crimson}}>
                      {formatCents(SUBSCRIPTION_CENTS)}
                    </span>
                  </RoughMarkerHighlight>{' '}
                  actually goes:
                </>
              ) : (
                <>
                  Where you think{' '}
                  <RoughMarkerHighlight color={SPOTIFY_THEME.colors.yellowMarker} seed={119}>
                    {formatCents(SUBSCRIPTION_CENTS)}
                  </RoughMarkerHighlight>{' '}
                  goes:
                </>
              )}
            </h1>
          </div>

          {/* Source $11.99 Chip */}
          <div
            style={{
              position: 'absolute',
              left: 576,
              top: 472,
              width: 154,
              height: 70,
              borderRadius: 12,
              backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
              border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
              boxShadow: INK_SHADOW_SM,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: SPOTIFY_THEME.fonts.mono,
              fontSize: 32,
              fontWeight: 700,
              color: SPOTIFY_THEME.colors.ink,
              transform: `scale(${interpolate(chipEnter, [0, 1], [0.75, 1], CLAMP)})`,
              opacity: interpolate(chipEnter, [0, 0.5], [0, 1], CLAMP),
              zIndex: 5,
              ...TABULAR_NUMS,
            }}
          >
            {formatCents(SUBSCRIPTION_CENTS)}
          </div>

          {/* Caveat annotation above green expected arrow */}
          {frame >= expectationOffset + 12 ? (
            <div
              style={{
                position: 'absolute',
                left: 742,
                top: 306,
                fontFamily: SPOTIFY_THEME.fonts.hand,
                fontSize: 32,
                fontWeight: 700,
                color: SPOTIFY_THEME.colors.forestGreen,
                transform: 'rotate(-3deg)',
                opacity: expectedDim * interpolate(greenArrowDraw, [0, 0.5], [0, 1], CLAMP),
                whiteSpace: 'nowrap',
                zIndex: 2,
              }}
            >
              what you expect
            </div>
          ) : null}

          {/* Eminem Card (pops ONLY on artistsOffset) */}
          {frame >= artistsOffset ? (
            <div
              style={{
                position: 'absolute',
                left: 1032,
                top: 320,
                transform: `translateY(${interpolate(eminemEnter, [0, 1], [24, 0], CLAMP)}px) scale(${interpolate(eminemEnter, [0, 1], [0.88, 1], CLAMP)})`,
                opacity: interpolate(eminemEnter, [0, 0.45], [0, 1], CLAMP),
                zIndex: 4,
              }}
            >
              <RoughPaperCard
                width={376}
                height={164}
                seed={201}
                fill={SPOTIFY_THEME.colors.slateBlueWash}
                stroke={SPOTIFY_THEME.colors.slateBlue}
                padding="20px 22px"
              >
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                    <svg width={44} height={44} viewBox="0 0 60 60" aria-hidden="true">
                      <circle cx={30} cy={30} r={27} fill={SPOTIFY_THEME.colors.paperCard} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
                      <path d="M16 34 V28 A14 14 0 0 1 44 28 V34" fill="none" stroke={SPOTIFY_THEME.colors.ink} strokeWidth={4} strokeLinecap="round" />
                      <rect x={12} y={30} width={9} height={16} rx={4} fill={SPOTIFY_THEME.colors.slateBlue} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2} />
                      <rect x={39} y={30} width={9} height={16} rx={4} fill={SPOTIFY_THEME.colors.slateBlue} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2} />
                    </svg>
                    <div
                      style={{
                        fontFamily: SPOTIFY_THEME.fonts.display,
                        fontSize: 36,
                        fontWeight: 700,
                        color: SPOTIFY_THEME.colors.ink,
                      }}
                    >
                      Eminem
                    </div>
                  </div>
                  {showSuperstar ? (
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: 8,
                        backgroundColor: SPOTIFY_THEME.colors.paperCard,
                        border: `2px solid ${SPOTIFY_THEME.colors.slateBlue}`,
                        fontFamily: SPOTIFY_THEME.fonts.mono,
                        fontSize: 24,
                        fontWeight: 700,
                        color: SPOTIFY_THEME.colors.slateBlue,
                        transform: `scale(${interpolate(tinyChipEnter, [0, 1], [0.6, 1], CLAMP)})`,
                        ...TABULAR_NUMS,
                      }}
                    >
                      {formatCents(EMINEM_PAYOUT_CENTS)}
                    </span>
                  ) : null}
                </div>
                <div
                  style={{
                    fontFamily: SPOTIFY_THEME.fonts.sans,
                    fontSize: 24,
                    fontWeight: 600,
                    color: SPOTIFY_THEME.colors.inkSecondary,
                    marginTop: 18,
                  }}
                >
                  Lose Yourself
                </div>
                <div
                  style={{
                    fontFamily: SPOTIFY_THEME.fonts.mono,
                    fontSize: 20,
                    fontWeight: 700,
                    color: SPOTIFY_THEME.colors.slateBlue,
                    marginTop: 4,
                  }}
                >
                  Morning commute
                </div>
              </RoughPaperCard>
            </div>
          ) : null}

          {/* Shakira Card (pops ONLY on listenOffset) */}
          {frame >= listenOffset ? (
            <div
              style={{
                position: 'absolute',
                left: 1436,
                top: 320,
                transform: `translateY(${interpolate(shakiraEnter, [0, 1], [24, 0], CLAMP)}px) scale(${interpolate(shakiraEnter, [0, 1], [0.88, 1], CLAMP)})`,
                opacity: interpolate(shakiraEnter, [0, 0.45], [0, 1], CLAMP),
                zIndex: 4,
              }}
            >
              <RoughPaperCard
                width={376}
                height={164}
                seed={202}
                fill={SPOTIFY_THEME.colors.spotifyGreenWash}
                stroke={SPOTIFY_THEME.colors.forestGreen}
                padding="20px 22px"
              >
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                    <svg width={44} height={44} viewBox="0 0 60 60" aria-hidden="true">
                      <rect x={14} y={8} width={32} height={44} rx={6} fill={SPOTIFY_THEME.colors.paperCard} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
                      <circle cx={30} cy={19} r={4.5} fill={SPOTIFY_THEME.colors.forestGreen} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={1.8} />
                      <circle cx={30} cy={36} r={10} fill={SPOTIFY_THEME.colors.yellowMarker} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
                      <circle cx={30} cy={36} r={3.5} fill={SPOTIFY_THEME.colors.ink} />
                    </svg>
                    <div
                      style={{
                        fontFamily: SPOTIFY_THEME.fonts.display,
                        fontSize: 36,
                        fontWeight: 700,
                        color: SPOTIFY_THEME.colors.ink,
                      }}
                    >
                      Shakira
                    </div>
                  </div>
                  {showSuperstar ? (
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: 8,
                        backgroundColor: SPOTIFY_THEME.colors.paperCard,
                        border: `2px solid ${SPOTIFY_THEME.colors.forestGreen}`,
                        fontFamily: SPOTIFY_THEME.fonts.mono,
                        fontSize: 24,
                        fontWeight: 700,
                        color: SPOTIFY_THEME.colors.forestGreen,
                        transform: `scale(${interpolate(tinyChipEnter, [0, 1], [0.6, 1], CLAMP)})`,
                        ...TABULAR_NUMS,
                      }}
                    >
                      {formatCents(SHAKIRA_PAYOUT_CENTS)}
                    </span>
                  ) : null}
                </div>
                <div
                  style={{
                    fontFamily: SPOTIFY_THEME.fonts.sans,
                    fontSize: 24,
                    fontWeight: 600,
                    color: SPOTIFY_THEME.colors.inkSecondary,
                    marginTop: 18,
                  }}
                >
                  Hips Don&rsquo;t Lie
                </div>
                <div
                  style={{
                    fontFamily: SPOTIFY_THEME.fonts.mono,
                    fontSize: 20,
                    fontWeight: 700,
                    color: SPOTIFY_THEME.colors.forestGreen,
                    marginTop: 4,
                  }}
                >
                  Cleaning house
                </div>
              </RoughPaperCard>
            </div>
          ) : null}

          {/* "NOT HOW IT WORKS" stamp pill on "It does not" */}
          {isBetrayal ? (
            <div
              style={{
                position: 'absolute',
                left: 748,
                top: 498,
                padding: '7px 16px',
                borderRadius: 10,
                backgroundColor: SPOTIFY_THEME.colors.crimson,
                border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
                boxShadow: INK_SHADOW_SM,
                fontFamily: SPOTIFY_THEME.fonts.mono,
                fontSize: 21,
                fontWeight: 700,
                color: '#FFFFFF',
                whiteSpace: 'nowrap',
                transform: `rotate(-3deg) scale(${interpolate(notWorksEnter, [0, 1], [1.28, 1], CLAMP)})`,
                opacity: interpolate(notWorksEnter, [0, 0.4], [0, 1], CLAMP),
                zIndex: 6,
              }}
            >
              NOT HOW IT WORKS
            </div>
          ) : null}

          {/* Tiny $0.50 total chip sliding below Eminem + Shakira */}
          {showSuperstar ? (
            <div
              style={{
                position: 'absolute',
                left: 1188,
                top: 500,
                padding: '7px 20px',
                borderRadius: 999,
                backgroundColor: SPOTIFY_THEME.colors.slateBlueWash,
                border: `2.5px solid ${SPOTIFY_THEME.colors.slateBlue}`,
                boxShadow: INK_SHADOW_SM,
                fontFamily: SPOTIFY_THEME.fonts.mono,
                fontSize: 23,
                fontWeight: 700,
                color: SPOTIFY_THEME.colors.slateBlue,
                whiteSpace: 'nowrap',
                transform: `translateY(${interpolate(tinyChipEnter, [0, 1], [-14, 0], CLAMP)}px)`,
                opacity: interpolate(tinyChipEnter, [0, 0.5], [0, 1], CLAMP),
                zIndex: 5,
                ...TABULAR_NUMS,
              }}
            >
              ONLY {formatCents(YOUR_ARTISTS_TOTAL_CENTS)} TOTAL ({formatCents(EMINEM_PAYOUT_CENTS)} + {formatCents(SHAKIRA_PAYOUT_CENTS)})
            </div>
          ) : null}

          {/* Hijacked $7.89 red tag + Caveat annotation */}
          {frame >= superstarOffset + 6 ? (
            <>
              <div
                style={{
                  position: 'absolute',
                  left: 822,
                  top: 610,
                  padding: '6px 16px',
                  borderRadius: 12,
                  backgroundColor: SPOTIFY_THEME.colors.crimsonWash,
                  border: `3px solid ${SPOTIFY_THEME.colors.crimson}`,
                  boxShadow: INK_SHADOW_SM,
                  fontFamily: SPOTIFY_THEME.fonts.mono,
                  fontSize: 38,
                  fontWeight: 700,
                  color: SPOTIFY_THEME.colors.crimson,
                  transform: `scale(${interpolate(stolenTagEnter, [0, 1], [0.65, 1], CLAMP)})`,
                  opacity: interpolate(stolenTagEnter, [0, 0.4], [0, 1], CLAMP),
                  zIndex: 6,
                  ...TABULAR_NUMS,
                }}
              >
                {formatCents(DIVERTED_FROM_YOU_CENTS)}
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: 742,
                  top: 736,
                  fontFamily: SPOTIFY_THEME.fonts.hand,
                  fontSize: 32,
                  fontWeight: 700,
                  color: SPOTIFY_THEME.colors.crimson,
                  transform: 'rotate(-2deg)',
                  whiteSpace: 'nowrap',
                  opacity: interpolate(stolenTagEnter, [0, 0.6], [0, 1], CLAMP),
                  zIndex: 5,
                }}
              >
                94% of your pool!
              </div>
            </>
          ) : null}

          {/* Sketched Crowned Superstar Card */}
          {showSuperstar ? (
            <div
              style={{
                position: 'absolute',
                left: 1032,
                top: 584,
                transform: `translateX(${interpolate(superstarEnter, [0, 1], [44, 0], CLAMP)}px) scale(${interpolate(superstarEnter, [0, 1], [0.92, 1], CLAMP)})`,
                opacity: interpolate(superstarEnter, [0, 0.45], [0, 1], CLAMP),
                zIndex: 4,
              }}
            >
              <RoughPaperCard
                width={780}
                height={246}
                seed={260}
                fill={SPOTIFY_THEME.colors.paperCard}
                stroke={SPOTIFY_THEME.colors.crimson}
                strokeWidth={3.5}
                padding="24px 28px"
              >
                <div style={{display: 'flex', alignItems: 'center', height: '100%', gap: 24}}>
                  {/* Golden Crown SVG */}
                  <div
                    style={{
                      width: 112,
                      height: 112,
                      borderRadius: 24,
                      backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
                      border: `3px solid ${SPOTIFY_THEME.colors.ink}`,
                      boxShadow: INK_SHADOW_SM,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <svg width={76} height={76} viewBox="0 0 80 80" aria-hidden="true">
                      <path
                        d="M12 58 L16 26 L30 42 L40 18 L50 42 L64 26 L68 58 Z"
                        fill="#FBBF24"
                        stroke={SPOTIFY_THEME.colors.ink}
                        strokeWidth={4}
                        strokeLinejoin="round"
                      />
                      <rect x={12} y={56} width={56} height={10} rx={3} fill={SPOTIFY_THEME.colors.amber} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={3.5} />
                      <circle cx={16} cy={22} r={4.5} fill={SPOTIFY_THEME.colors.crimson} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2} />
                      <circle cx={40} cy={14} r={5} fill={SPOTIFY_THEME.colors.crimson} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2} />
                      <circle cx={64} cy={22} r={4.5} fill={SPOTIFY_THEME.colors.crimson} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2} />
                    </svg>
                  </div>

                  {/* Superstar copy */}
                  <div style={{flex: 1, minWidth: 0}}>
                    <div
                      style={{
                        display: 'inline-block',
                        padding: '3px 14px',
                        borderRadius: 999,
                        backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
                        border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
                        fontFamily: SPOTIFY_THEME.fonts.mono,
                        fontSize: 18,
                        fontWeight: 700,
                        color: SPOTIFY_THEME.colors.ink,
                        letterSpacing: '0.05em',
                        marginBottom: 8,
                      }}
                    >
                      MEGA SUPERSTAR
                    </div>
                    <div
                      style={{
                        fontFamily: SPOTIFY_THEME.fonts.display,
                        fontSize: 44,
                        fontWeight: 700,
                        color: SPOTIFY_THEME.colors.ink,
                        lineHeight: 1.06,
                      }}
                    >
                      Pop Superstar
                    </div>
                    <div
                      style={{
                        fontFamily: SPOTIFY_THEME.fonts.mono,
                        fontSize: 29,
                        fontWeight: 700,
                        color: SPOTIFY_THEME.colors.crimson,
                        marginTop: 8,
                        lineHeight: 1.15,
                        ...TABULAR_NUMS,
                      }}
                    >
                      Takes {formatCents(DIVERTED_FROM_YOU_CENTS)}
                    </div>
                    <div
                      style={{
                        fontFamily: SPOTIFY_THEME.fonts.sans,
                        fontSize: 22,
                        fontWeight: 600,
                        color: SPOTIFY_THEME.colors.inkSecondary,
                        marginTop: 2,
                        ...TABULAR_NUMS,
                      }}
                    >
                      from your {formatCents(SUBSCRIPTION_CENTS)} bill
                    </div>
                  </div>

                  {/* 0 PLAYS Rubber Stamp */}
                  {showZeroPlays ? (
                    <div
                      style={{
                        flexShrink: 0,
                        padding: '12px 18px',
                        borderRadius: 12,
                        backgroundColor: SPOTIFY_THEME.colors.crimsonWash,
                        border: `4px solid ${SPOTIFY_THEME.colors.crimson}`,
                        boxShadow: '3px 3px 0 #18181B',
                        textAlign: 'center',
                        transform: `rotate(-8deg) scale(${interpolate(zeroStampSlam, [0, 1], [1.4, 1], CLAMP)})`,
                        opacity: interpolate(zeroStampSlam, [0, 0.35], [0, 1], CLAMP),
                      }}
                    >
                      <div
                        style={{
                          fontFamily: SPOTIFY_THEME.fonts.mono,
                          fontSize: 32,
                          fontWeight: 700,
                          color: SPOTIFY_THEME.colors.crimson,
                          lineHeight: 1.05,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        0 PLAYS
                      </div>
                      <div
                        style={{
                          fontFamily: SPOTIFY_THEME.fonts.mono,
                          fontSize: 13,
                          fontWeight: 700,
                          color: SPOTIFY_THEME.colors.crimson,
                          letterSpacing: '0.04em',
                          marginTop: 4,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        NEVER PLAYED ONCE
                      </div>
                    </div>
                  ) : null}
                </div>
              </RoughPaperCard>
            </div>
          ) : null}

          {/* Bottom Proof Callout + Exact Equation */}
          {showProof ? (
            <div
              style={{
                position: 'absolute',
                left: 1032,
                top: 862,
                width: 780,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 18,
                transform: `translateY(${interpolate(proofEnter, [0, 1], [18, 0], CLAMP)}px)`,
                opacity: interpolate(proofEnter, [0, 0.5], [0, 1], CLAMP),
                zIndex: 5,
              }}
            >
              <div
                style={{
                  padding: '12px 26px',
                  borderRadius: 12,
                  backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
                  border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
                  boxShadow: INK_SHADOW,
                  fontFamily: SPOTIFY_THEME.fonts.display,
                  fontSize: 28,
                  fontWeight: 700,
                  color: SPOTIFY_THEME.colors.ink,
                  whiteSpace: 'nowrap',
                }}
              >
                HERE IS THE PROOF →
              </div>
              <div
                style={{
                  padding: '10px 18px',
                  borderRadius: 10,
                  backgroundColor: SPOTIFY_THEME.colors.paperCard,
                  border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
                  fontFamily: SPOTIFY_THEME.fonts.mono,
                  fontSize: 23,
                  fontWeight: 700,
                  color: SPOTIFY_THEME.colors.inkSecondary,
                  whiteSpace: 'nowrap',
                  ...TABULAR_NUMS,
                }}
              >
                {formatCents(SPOTIFY_CUT_CENTS)} + {formatCents(YOUR_ARTISTS_TOTAL_CENTS)} + {formatCents(DIVERTED_FROM_YOU_CENTS)} = {formatCents(SUBSCRIPTION_CENTS)}
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </AbsoluteFill>
  );
};
