import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  COMBINED_POOL_CENTS,
  DIVERTED_FROM_YOU_CENTS,
  DIVERTED_PCT_OF_YOUR_POOL,
  EMINEM_PAYOUT_CENTS,
  EMINEM_STREAMS,
  MARCUS_SHARE_PCT,
  MARCUS_STREAMS,
  POOL_CONTRIBUTION_CENTS,
  SHAKIRA_PAYOUT_CENTS,
  SHAKIRA_STREAMS,
  SPOTIFY_CUT_CENTS,
  SUBSCRIPTION_CENTS,
  SUPERSTAR_PAYOUT_CENTS,
  TOTAL_STREAMS,
  YOUR_ARTISTS_TOTAL_CENTS,
  YOUR_SHARE_PCT,
  YOUR_TOTAL_STREAMS,
  formatCents,
} from '../data';
import {CLAMP, INK_SHADOW, INK_SHADOW_SM, SPOTIFY_THEME, TABULAR_NUMS} from '../theme';
import {RoughPaperCard, RoughSharpieCircle, RoughSvgCurve, RoughSvgLine} from './RoughSketch';
import {SpotifyLogo} from './SpotifyLogo';

interface SplitBucketProps {
  readonly mode: 'split-bucket';
  readonly thirtyPctOffset: number;
  readonly seventyPctOffset: number;
  readonly bypassOffset: number;
  readonly bucketFillOffset: number;
}

interface YouVsMarcusProps {
  readonly mode: 'you-vs-marcus';
  readonly potRevealOffset: number;
  readonly youStreamsOffset: number;
  readonly marcusStreamsOffset: number;
  readonly streamCountOffset: number;
  readonly shareBarOffset: number;
  readonly drainOffset: number;
  readonly superstarDrainOffset: number;
}

interface HijackProps {
  readonly mode: 'hijack';
  readonly marcusDeltaOffset: number;
  readonly redArcOffset: number;
  readonly ninetyFourOffset: number;
}

export type ProRataBucketFlowProps = SplitBucketProps | YouVsMarcusProps | HijackProps;

function cubicBezier(
  t: number,
  p0: readonly [number, number],
  p1: readonly [number, number],
  p2: readonly [number, number],
  p3: readonly [number, number]
): readonly [number, number] {
  const u = 1 - t;
  const x = u ** 3 * p0[0] + 3 * u ** 2 * t * p1[0] + 3 * u * t ** 2 * p2[0] + t ** 3 * p3[0];
  const y = u ** 3 * p0[1] + 3 * u ** 2 * t * p1[1] + 3 * u * t ** 2 * p2[1] + t ** 3 * p3[1];
  return [x, y];
}

export const ProRataBucketFlow: React.FC<ProRataBucketFlowProps> = (props) => {
  if (props.mode === 'split-bucket') {
    return <SplitBucketPhase {...props} />;
  }
  return <ComparisonAndHijackPhase {...props} />;
};

const SplitBucketPhase: React.FC<SplitBucketProps> = ({
  thirtyPctOffset,
  seventyPctOffset,
  bypassOffset,
  bucketFillOffset,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const headerEnter = spring({frame, fps, config: {damping: 15, stiffness: 130}});
  const cutEnter =
    frame >= thirtyPctOffset
      ? spring({frame: frame - thirtyPctOffset, fps, config: {damping: 14, stiffness: 145}})
      : 0;
  const poolEnter =
    frame >= seventyPctOffset
      ? spring({frame: frame - seventyPctOffset, fps, config: {damping: 14, stiffness: 145}})
      : 0;
  const bypassReveal =
    frame >= bypassOffset
      ? spring({frame: frame - bypassOffset, fps, config: {damping: 14, stiffness: 150}})
      : 0;
  const bucketFill = interpolate(
    frame,
    [bucketFillOffset, bucketFillOffset + 90],
    [0.24, 0.72],
    CLAMP
  );

  const flowDash = -frame * 2.4;
  const coinT = (frame % 44) / 44;
  const spotifyPct = (SPOTIFY_CUT_CENTS / SUBSCRIPTION_CENTS) * 100;

  // Tapered bucket liquid top Y (inside 630x340 bucket SVG: top rim y=54, bottom y=318)
  const liquidTopY = interpolate(bucketFill, [0, 1], [308, 92], CLAMP);

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '74px 86px 46px',
        gap: 18,
      }}
    >
      <div style={{textAlign: 'center', opacity: interpolate(headerEnter, [0, 0.4], [0, 1], CLAMP)}}>
        <div
          style={{
            display: 'inline-block',
            padding: '5px 22px',
            borderRadius: 999,
            backgroundColor: SPOTIFY_THEME.colors.spotifyGreenWash,
            border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
            boxShadow: INK_SHADOW_SM,
            fontFamily: SPOTIFY_THEME.fonts.mono,
            fontSize: 28,
            fontWeight: 700,
            color: SPOTIFY_THEME.colors.forestGreen,
            marginBottom: 8,
          }}
        >
          HOW SPOTIFY ACTUALLY WORKS
        </div>
        <h2 style={{fontFamily: SPOTIFY_THEME.fonts.display, fontSize: 66, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, margin: 0, lineHeight: 1.04}}>
          The 70/30 Split &amp; Shared Bucket
        </h2>
      </div>

      {/* Proportional $11.99 Split Bar Ribbon */}
      <div style={{width: 1680}}>
        <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, ...TABULAR_NUMS}}>
          <span style={{color: SPOTIFY_THEME.colors.forestGreen}}>30% Spotify Cut = {formatCents(SPOTIFY_CUT_CENTS)}</span>
          <span style={{color: SPOTIFY_THEME.colors.amber}}>70% Royalty Pool = {formatCents(POOL_CONTRIBUTION_CENTS)}</span>
        </div>
        <div
          style={{
            width: '100%',
            height: 36,
            borderRadius: 10,
            overflow: 'hidden',
            display: 'flex',
            border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
            boxShadow: INK_SHADOW_SM,
            backgroundColor: SPOTIFY_THEME.colors.paperCard,
          }}
        >
          <div style={{width: `${spotifyPct}%`, height: '100%', backgroundColor: SPOTIFY_THEME.colors.spotifyGreenWash, borderRight: `3px solid ${SPOTIFY_THEME.colors.ink}`}} />
          <div style={{flex: 1, height: '100%', backgroundColor: SPOTIFY_THEME.colors.yellowMarker}} />
        </div>
      </div>

      {/* Main Flow Board */}
      <RoughPaperCard width={1680} height={560} seed={501} padding={0}>
        <svg
          width={1680}
          height={560}
          viewBox="0 0 1680 560"
          aria-hidden="true"
          style={{position: 'absolute', inset: 0}}
        >
          {/* 30% Pipe -> Spotify */}
          <RoughSvgCurve
            points={[[336, 250], [468, 172], [608, 126]]}
            seed={510}
            stroke={SPOTIFY_THEME.colors.forestGreen}
            strokeWidth={7}
            strokeDasharray="16 10"
            strokeDashoffset={flowDash}
            opacity={frame >= thirtyPctOffset ? 1 : 0.28}
          />
          {/* 70% Pipe -> Giant Bucket */}
          <RoughSvgCurve
            points={[[336, 308], [648, 326], [1002, 340]]}
            seed={511}
            stroke={SPOTIFY_THEME.colors.amber}
            strokeWidth={10}
            strokeDasharray="18 10"
            strokeDashoffset={flowDash * 1.15}
            opacity={frame >= seventyPctOffset ? 1 : 0.28}
          />

          {/* Crossed-out direct arrow toward Eminem/Shakira */}
          {frame >= bypassOffset ? (
            <g opacity={interpolate(bypassReveal, [0, 1], [0, 1], CLAMP)}>
              <RoughSvgCurve
                points={[[555, 330], [568, 424], [636, 456]]}
                seed={512}
                stroke={SPOTIFY_THEME.colors.crimson}
                strokeWidth={5}
                strokeDasharray="10 8"
              />
              <RoughSvgLine x1={538} y1={386} x2={588} y2={436} seed={513} stroke={SPOTIFY_THEME.colors.crimson} strokeWidth={8} />
              <RoughSvgLine x1={588} y1={386} x2={538} y2={436} seed={514} stroke={SPOTIFY_THEME.colors.crimson} strokeWidth={8} />
            </g>
          ) : null}

          {/* Other Listeners Dropping Coins into Trapezoid Bucket */}
          {frame >= bucketFillOffset ? (
            <>
              <RoughSvgLine x1={1156} y1={90} x2={1156} y2={228} seed={515} stroke={SPOTIFY_THEME.colors.slateBlue} strokeWidth={4.5} strokeDasharray="12 9" />
              <RoughSvgLine x1={1298} y1={90} x2={1298} y2={228} seed={516} stroke={SPOTIFY_THEME.colors.slateBlue} strokeWidth={4.5} strokeDasharray="12 9" />
              <RoughSvgLine x1={1440} y1={90} x2={1440} y2={228} seed={517} stroke={SPOTIFY_THEME.colors.slateBlue} strokeWidth={4.5} strokeDasharray="12 9" />
              <circle cx={1156} cy={interpolate(coinT, [0, 1], [94, 248], CLAMP)} r={11} fill={SPOTIFY_THEME.colors.yellowMarker} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
              <circle cx={1298} cy={interpolate((coinT + 0.33) % 1, [0, 1], [94, 248], CLAMP)} r={11} fill={SPOTIFY_THEME.colors.yellowMarker} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
              <circle cx={1440} cy={interpolate((coinT + 0.66) % 1, [0, 1], [94, 248], CLAMP)} r={11} fill={SPOTIFY_THEME.colors.yellowMarker} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
            </>
          ) : null}

          {/* Traveling $8.39 coin */}
          {frame >= seventyPctOffset ? (
            <circle
              cx={interpolate(coinT, [0, 1], [344, 996], CLAMP)}
              cy={interpolate(coinT, [0, 0.5, 1], [308, 322, 340], CLAMP)}
              r={14}
              fill={SPOTIFY_THEME.colors.yellowMarker}
              stroke={SPOTIFY_THEME.colors.ink}
              strokeWidth={3}
            />
          ) : null}
        </svg>

        {/* Left: $11.99 Card */}
        <div style={{position: 'absolute', left: 54, top: 182}}>
          <RoughPaperCard width={280} height={192} seed={520} fill={SPOTIFY_THEME.colors.yellowMarker} padding="24px 18px">
            <div style={{textAlign: 'center'}}>
              <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.ink}}>
                YOUR CHARGE
              </div>
              <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 60, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, marginTop: 10, ...TABULAR_NUMS}}>
                {formatCents(SUBSCRIPTION_CENTS)}
              </div>
            </div>
          </RoughPaperCard>
        </div>

        {/* Top-Mid: Spotify Cut 30% / $3.60 */}
        <div
          style={{
            position: 'absolute',
            left: 500,
            top: 46,
            opacity: frame >= thirtyPctOffset ? interpolate(cutEnter, [0, 1], [0.35, 1], CLAMP) : 0.3,
            transform: `scale(${frame >= thirtyPctOffset ? interpolate(cutEnter, [0, 1], [0.92, 1], CLAMP) : 0.94})`,
          }}
        >
          <RoughPaperCard width={452} height={140} seed={521} fill={SPOTIFY_THEME.colors.spotifyGreenWash} padding="18px 24px">
            <div style={{display: 'flex', alignItems: 'center', gap: 18, height: '100%'}}>
              <SpotifyLogo size={66} animateEntrance={false} />
              <div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.forestGreen, whiteSpace: 'nowrap'}}>
                  ~30% SPOTIFY CUT
                </div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 48, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, ...TABULAR_NUMS}}>
                  {formatCents(SPOTIFY_CUT_CENTS)}
                </div>
              </div>
            </div>
          </RoughPaperCard>
        </div>

        {/* Mid badge: 70% / $8.39 */}
        <div
          style={{
            position: 'absolute',
            left: 554,
            top: 222,
            padding: '10px 24px',
            borderRadius: 12,
            backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
            border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
            boxShadow: INK_SHADOW_SM,
            fontFamily: SPOTIFY_THEME.fonts.mono,
            fontSize: 32,
            fontWeight: 700,
            color: SPOTIFY_THEME.colors.ink,
            opacity: frame >= seventyPctOffset ? interpolate(poolEnter, [0, 1], [0, 1], CLAMP) : 0,
            ...TABULAR_NUMS,
          }}
        >
          70% = {formatCents(POOL_CONTRIBUTION_CENTS)}
        </div>

        {/* Blocked Eminem/Shakira card */}
        {frame >= bypassOffset ? (
          <div style={{position: 'absolute', left: 640, top: 406, opacity: interpolate(bypassReveal, [0, 1], [0, 1], CLAMP)}}>
            <RoughPaperCard
              width={308}
              height={118}
              seed={522}
              fill={SPOTIFY_THEME.colors.crimsonWash}
              stroke={SPOTIFY_THEME.colors.crimson}
              padding="14px 20px"
            >
              <div style={{textAlign: 'center'}}>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, fontWeight: 800, color: SPOTIFY_THEME.colors.ink}}>
                  Eminem &amp; Shakira
                </div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.crimson, marginTop: 4}}>
                  NOT DIRECT!
                </div>
              </div>
            </RoughPaperCard>
          </div>
        ) : null}

        {/* Listener Input Pills Above Bucket */}
        <div
          style={{
            position: 'absolute',
            left: 990,
            top: 32,
            width: 636,
            display: 'flex',
            justifyContent: 'space-between',
            gap: 8,
            opacity: frame >= bucketFillOffset ? 1 : 0.3,
          }}
        >
          {['You +$8.39', '#2 +$8.39', 'Millions +$8.39'].map((lbl) => (
            <div
              key={lbl}
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                backgroundColor: SPOTIFY_THEME.colors.slateBlueWash,
                border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
                fontFamily: SPOTIFY_THEME.fonts.mono,
                fontSize: 21,
                fontWeight: 700,
                color: SPOTIFY_THEME.colors.ink,
                whiteSpace: 'nowrap',
              }}
            >
              {lbl}
            </div>
          ))}
        </div>

        {/* Tapered Hand-Sketched Trapezoid Shared Royalty Bucket */}
        <div style={{position: 'absolute', left: 994, top: 186, width: 632, height: 342}}>
          <svg width={632} height={342} viewBox="0 0 632 342" aria-hidden="true">
            <defs>
              <clipPath id="trapezoid-bucket-clip">
                <polygon points="34,54 598,54 532,318 100,318" />
              </clipPath>
            </defs>
            {/* Wire handle arching behind rim */}
            <path d="M 38 64 C 120 -18 512 -18 594 64" fill="none" stroke={SPOTIFY_THEME.colors.ink} strokeWidth={5} strokeLinecap="round" />
            {/* Cream bucket body fill */}
            <polygon points="34,54 598,54 532,318 100,318" fill={SPOTIFY_THEME.colors.paperCard} />
            {/* Animated Yellow Marker Liquid Fill clipped inside trapezoid */}
            <g clipPath="url(#trapezoid-bucket-clip)">
              <rect x={0} y={liquidTopY} width={632} height={350 - liquidTopY} fill={SPOTIFY_THEME.colors.yellowMarker} />
              <line x1={0} y1={liquidTopY} x2={632} y2={liquidTopY} stroke={SPOTIFY_THEME.colors.amber} strokeWidth={5} />
              {/* Stacked gold coins sitting inside liquid */}
              {[180, 250, 320, 390, 450].map((cx, idx) => (
                <ellipse key={idx} cx={cx} cy={292 - (idx % 2) * 14} rx={24} ry={10} fill="#FBBF24" stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
              ))}
            </g>
            {/* Crisp hand-inked outer bucket walls */}
            <RoughSvgLine x1={34} y1={54} x2={100} y2={318} seed={541} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={4.5} />
            <RoughSvgLine x1={598} y1={54} x2={532} y2={318} seed={542} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={4.5} />
            <RoughSvgLine x1={100} y1={318} x2={532} y2={318} seed={543} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={4.5} />
            {/* Elliptical bucket rim */}
            <ellipse cx={316} cy={54} rx={284} ry={22} fill={SPOTIFY_THEME.colors.paperTint} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={4} />
          </svg>

          {/* Bucket Label Overlay */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 112,
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.amber, letterSpacing: '0.06em'}}>
              GIANT SHARED
            </div>
            <div style={{fontFamily: SPOTIFY_THEME.fonts.display, fontSize: 56, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, marginTop: 4, lineHeight: 1.02}}>
              ROYALTY BUCKET
            </div>
            <div style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 26, fontWeight: 700, color: SPOTIFY_THEME.colors.inkSecondary, marginTop: 10}}>
              Everyone&rsquo;s 70% pooled together
            </div>
          </div>
        </div>
      </RoughPaperCard>
    </AbsoluteFill>
  );
};

const ComparisonAndHijackPhase: React.FC<YouVsMarcusProps | HijackProps> = (props) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const isHijack = props.mode === 'hijack';
  const showStreams = isHijack || frame >= props.streamCountOffset;
  const showShareBar = isHijack || frame >= props.shareBarOffset;
  const showLeftDrain = isHijack || frame >= props.drainOffset;
  const showRightDrain = isHijack || frame >= props.superstarDrainOffset;
  const youActive = isHijack || frame >= props.youStreamsOffset;
  const marcusActive = isHijack || frame >= props.marcusStreamsOffset;
  const potReady = isHijack || frame >= props.potRevealOffset;

  // Animated counting numbers for Scene 4
  const youStreamsShown = isHijack
    ? YOUR_TOTAL_STREAMS
    : Math.round(interpolate(frame, [props.youStreamsOffset, props.youStreamsOffset + 32], [0, YOUR_TOTAL_STREAMS], CLAMP));
  const marcusStreamsShown = isHijack
    ? MARCUS_STREAMS
    : Math.round(interpolate(frame, [props.marcusStreamsOffset, props.marcusStreamsOffset + 42], [0, MARCUS_STREAMS], CLAMP));
  const potCentsShown = isHijack
    ? COMBINED_POOL_CENTS
    : Math.round(interpolate(frame, [props.potRevealOffset, props.potRevealOffset + 30], [0, COMBINED_POOL_CENTS], CLAMP));
  const leftPayoutShown = isHijack
    ? YOUR_ARTISTS_TOTAL_CENTS
    : Math.round(interpolate(frame, [props.drainOffset, props.drainOffset + 26], [0, YOUR_ARTISTS_TOTAL_CENTS], CLAMP));
  const rightPayoutShown = isHijack
    ? SUPERSTAR_PAYOUT_CENTS
    : Math.round(interpolate(frame, [props.superstarDrainOffset, props.superstarDrainOffset + 34], [0, SUPERSTAR_PAYOUT_CENTS], CLAMP));

  // Scene 5 zoom + arc + coin particles
  const zoomScale = isHijack ? interpolate(frame, [0, 75], [1, 1.03], CLAMP) : 1;
  const redArcProgress = isHijack
    ? interpolate(frame, [props.redArcOffset, props.redArcOffset + 36], [0, 1], CLAMP)
    : 0;
  const deltaReveal = isHijack
    ? spring({frame: Math.max(0, frame - props.marcusDeltaOffset), fps, config: {damping: 14, stiffness: 145}})
    : 0;
  const ninetyFourReveal = isHijack
    ? spring({frame: Math.max(0, frame - props.ninetyFourOffset), fps, config: {damping: 12, stiffness: 160}})
    : 0;

  // Determine live step-by-step equation text for Scene 4
  let eqLabel = '$8.39 (You)  +  $8.39 (Marcus)  =  $16.78 SHARED POT';
  if (!isHijack) {
    if (frame >= props.superstarDrainOffset) {
      eqLabel = '97% × $16.78 = $16.28  →  Taylor Swift Rights Holders';
    } else if (frame >= props.drainOffset) {
      eqLabel = '3% × $16.78 = $0.50  ($0.25 Eminem + $0.25 Shakira)';
    } else if (frame >= props.shareBarOffset) {
      eqLabel = 'YOUR SHARE: 30 ÷ 1,000 = 3%   |   MARCUS: 970 ÷ 1,000 = 97%';
    } else if (frame >= props.streamCountOffset) {
      eqLabel = '30 streams  +  970 streams  =  1,000 TOTAL STREAMS';
    }
  }

  // Animated flowing coin progress in Scene 4
  const coinCycle = (frame % 36) / 36;

  // Red arc Bezier control points
  const arcP0: readonly [number, number] = [320, 558];
  const arcP1: readonly [number, number] = [600, 646];
  const arcP2: readonly [number, number] = [1140, 646];
  const arcP3: readonly [number, number] = [1406, 562];

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '72px 72px 46px',
        transform: `scale(${zoomScale})`,
      }}
    >
      {/* Header */}
      <div style={{textAlign: 'center', marginBottom: 18}}>
        <div
          style={{
            display: 'inline-block',
            padding: '5px 22px',
            borderRadius: 999,
            backgroundColor: isHijack ? SPOTIFY_THEME.colors.crimsonWash : SPOTIFY_THEME.colors.yellowMarker,
            border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
            boxShadow: INK_SHADOW_SM,
            fontFamily: SPOTIFY_THEME.fonts.mono,
            fontSize: 28,
            fontWeight: 700,
            color: isHijack ? SPOTIFY_THEME.colors.crimson : SPOTIFY_THEME.colors.ink,
            marginBottom: 8,
          }}
        >
          {isHijack ? 'FOLLOW THE MISSING CASH' : '2-LISTENER REAL-WORLD PROOF'}
        </div>
        <h2 style={{fontFamily: SPOTIFY_THEME.fonts.display, fontSize: 64, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, margin: 0, lineHeight: 1.04}}>
          {isHijack ? `How ${formatCents(DIVERTED_FROM_YOU_CENTS)} Crossed the Floor` : 'You vs. Your Neighbor Marcus'}
        </h2>
      </div>

      {/* Three-Column Arena + Coin Particles + Red Arc */}
      <div style={{position: 'relative', width: 1740, height: 552, display: 'flex', alignItems: 'stretch', justifyContent: 'space-between', gap: 36}}>
        {/* Scene 4 Drain Coin Flow Particles */}
        {!isHijack && (showLeftDrain || showRightDrain) ? (
          <svg
            width={1740}
            height={552}
            viewBox="0 0 1740 552"
            aria-hidden="true"
            style={{position: 'absolute', inset: 0, zIndex: 10, pointerEvents: 'none', overflow: 'visible'}}
          >
            {showLeftDrain ? (
              <circle
                cx={interpolate(coinCycle, [0, 1], [620, 558], CLAMP)}
                cy={420}
                r={11}
                fill={SPOTIFY_THEME.colors.slateBlue}
                stroke={SPOTIFY_THEME.colors.ink}
                strokeWidth={2.5}
              />
            ) : null}
            {showRightDrain
              ? [0, 0.33, 0.66].map((phase, idx) => {
                  const t = (coinCycle + phase) % 1;
                  return (
                    <circle
                      key={idx}
                      cx={interpolate(t, [0, 1], [1120, 1184], CLAMP)}
                      cy={405 + (idx - 1) * 18}
                      r={11}
                      fill={SPOTIFY_THEME.colors.yellowMarker}
                      stroke={SPOTIFY_THEME.colors.ink}
                      strokeWidth={2.5}
                    />
                  );
                })
              : null}
          </svg>
        ) : null}

        {/* LEFT CARD: YOU */}
        <div style={{opacity: youActive ? 1 : 0.5}}>
          <RoughPaperCard
            width={560}
            height={552}
            seed={701}
            stroke={isHijack ? SPOTIFY_THEME.colors.crimson : SPOTIFY_THEME.colors.slateBlue}
            padding="26px 28px"
          >
            <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%'}}>
              <div>
                <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                  <span style={{fontFamily: SPOTIFY_THEME.fonts.display, fontSize: 40, fontWeight: 700, color: SPOTIFY_THEME.colors.slateBlue}}>
                    YOU
                  </span>
                  <span style={{padding: '5px 14px', borderRadius: 8, backgroundColor: SPOTIFY_THEME.colors.slateBlueWash, border: `2px solid ${SPOTIFY_THEME.colors.ink}`, fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.slateBlue}}>
                    Normal Month
                  </span>
                </div>

                <div style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 14}}>
                  <svg width={48} height={48} viewBox="0 0 64 64" aria-hidden="true">
                    <path d="M16 34 V28 A16 16 0 0 1 48 28 V34" fill="none" stroke={SPOTIFY_THEME.colors.ink} strokeWidth={5} strokeLinecap="round" />
                    <rect x={11} y={32} width={10} height={18} rx={4} fill={SPOTIFY_THEME.colors.slateBlue} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
                    <rect x={43} y={32} width={10} height={18} rx={4} fill={SPOTIFY_THEME.colors.slateBlue} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
                  </svg>
                  <svg width={48} height={48} viewBox="0 0 64 64" aria-hidden="true">
                    <rect x={12} y={14} width={40} height={32} rx={7} fill={SPOTIFY_THEME.colors.slateBlueWash} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={3.5} />
                    <rect x={18} y={20} width={28} height={12} rx={3} fill={SPOTIFY_THEME.colors.paperCard} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2} />
                    <circle cx={21} cy={50} r={5} fill={SPOTIFY_THEME.colors.ink} />
                    <circle cx={43} cy={50} r={5} fill={SPOTIFY_THEME.colors.ink} />
                  </svg>
                  <span style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, fontWeight: 600, color: SPOTIFY_THEME.colors.inkSecondary}}>
                    Commute &amp; chores
                  </span>
                </div>

                <div style={{marginTop: 16, padding: '14px 18px', borderRadius: 12, backgroundColor: SPOTIFY_THEME.colors.paperTint, border: `2px solid ${SPOTIFY_THEME.colors.ink}`}}>
                  <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 32, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, ...TABULAR_NUMS}}>
                    {youStreamsShown} streams ({YOUR_SHARE_PCT}%)
                  </div>
                  <div style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, fontWeight: 600, color: SPOTIFY_THEME.colors.inkMuted, marginTop: 2}}>
                    Eminem {EMINEM_STREAMS} • Shakira {SHAKIRA_STREAMS}
                  </div>
                </div>
              </div>

              {/* In Scene 5 Hijack: YOUR $8.39 WALLET SPLIT BAR (6% vs 94% DIVERTED!) */}
              {isHijack ? (
                <div style={{padding: '12px 16px', borderRadius: 12, backgroundColor: SPOTIFY_THEME.colors.paperCard, border: `2px solid ${SPOTIFY_THEME.colors.crimson}`}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 24, fontWeight: 700, marginBottom: 6}}>
                    <span style={{color: SPOTIFY_THEME.colors.slateBlue}}>6% ({formatCents(YOUR_ARTISTS_TOTAL_CENTS)})</span>
                    <span style={{color: SPOTIFY_THEME.colors.crimson}}>94% DIVERTED ({formatCents(DIVERTED_FROM_YOU_CENTS)})</span>
                  </div>
                  <div style={{width: '100%', height: 32, borderRadius: 8, overflow: 'hidden', display: 'flex', border: `2px solid ${SPOTIFY_THEME.colors.ink}`}}>
                    <div style={{width: '6%', height: '100%', backgroundColor: SPOTIFY_THEME.colors.slateBlue, borderRight: `2px solid ${SPOTIFY_THEME.colors.ink}`}} />
                    <div
                      style={{
                        flex: 1,
                        height: '100%',
                        backgroundColor: SPOTIFY_THEME.colors.crimson,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: SPOTIFY_THEME.fonts.mono,
                        fontSize: 20,
                        fontWeight: 700,
                        color: '#FFFFFF',
                        letterSpacing: '0.05em',
                      }}
                    >
                      YOUR $8.39 → TAKEN
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <span style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, fontWeight: 600, color: SPOTIFY_THEME.colors.inkMuted}}>Put into bucket</span>
                  <span style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 36, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, backgroundColor: SPOTIFY_THEME.colors.yellowMarker, padding: '2px 10px', borderRadius: 6, border: `2px solid ${SPOTIFY_THEME.colors.ink}`, ...TABULAR_NUMS}}>
                    {formatCents(POOL_CONTRIBUTION_CENTS)}
                  </span>
                </div>
              )}

              <div style={{padding: '14px 18px', borderRadius: 12, backgroundColor: SPOTIFY_THEME.colors.slateBlueWash, border: `2.5px solid ${SPOTIFY_THEME.colors.slateBlue}`, opacity: showLeftDrain ? 1 : 0.3}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <span style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, fontWeight: 800, color: SPOTIFY_THEME.colors.ink}}>Your artists got</span>
                  <span style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 42, fontWeight: 700, color: SPOTIFY_THEME.colors.slateBlue, ...TABULAR_NUMS}}>
                    {formatCents(leftPayoutShown)}
                  </span>
                </div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 26, fontWeight: 700, color: SPOTIFY_THEME.colors.inkSecondary, marginTop: 2, whiteSpace: 'nowrap'}}>
                  {formatCents(EMINEM_PAYOUT_CENTS)} Em • {formatCents(SHAKIRA_PAYOUT_CENTS)} Shakira
                </div>
              </div>
            </div>
          </RoughPaperCard>
        </div>

        {/* CENTER COLUMN: 10×10 100-Dot Streamshare Grid (S4) OR Subtraction Proof Box (S5) */}
        <RoughPaperCard
          width={500}
          height={552}
          seed={702}
          stroke={isHijack ? SPOTIFY_THEME.colors.crimson : SPOTIFY_THEME.colors.amber}
          fill={SPOTIFY_THEME.colors.paperCard}
          padding="24px 26px"
        >
          {isHijack ? (
            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', height: '100%'}}>
              <div style={{textAlign: 'center', width: '100%'}}>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.crimson, letterSpacing: '0.05em'}}>
                  THE SUBTRACTION PROOF
                </div>
                <div style={{marginTop: 18, padding: '18px 22px', borderRadius: 14, backgroundColor: SPOTIFY_THEME.colors.paperTint, border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`, fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 30, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, ...TABULAR_NUMS}}>
                  <div style={{display: 'flex', justifyContent: 'space-between'}}>
                    <span style={{color: SPOTIFY_THEME.colors.inkSecondary}}>Swift payout</span>
                    <span>{formatCents(SUPERSTAR_PAYOUT_CENTS)}</span>
                  </div>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 10, paddingBottom: 12, borderBottom: `3px solid ${SPOTIFY_THEME.colors.ink}`}}>
                    <span style={{color: SPOTIFY_THEME.colors.inkSecondary}}>− Marcus paid</span>
                    <span>{formatCents(POOL_CONTRIBUTION_CENTS)}</span>
                  </div>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 12, color: SPOTIFY_THEME.colors.crimson, fontSize: 36}}>
                    <span>= MISSING</span>
                    <span>{formatCents(DIVERTED_FROM_YOU_CENTS)}</span>
                  </div>
                </div>
              </div>

              {/* Exact fraction pill */}
              <div style={{padding: '10px 22px', borderRadius: 10, backgroundColor: SPOTIFY_THEME.colors.yellowMarker, border: `2px solid ${SPOTIFY_THEME.colors.ink}`, fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, ...TABULAR_NUMS}}>
                {formatCents(DIVERTED_FROM_YOU_CENTS)} ÷ {formatCents(POOL_CONTRIBUTION_CENTS)} = {DIVERTED_PCT_OF_YOUR_POOL}%
              </div>

              <div
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  borderRadius: 14,
                  backgroundColor: SPOTIFY_THEME.colors.crimson,
                  border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
                  boxShadow: INK_SHADOW_SM,
                  textAlign: 'center',
                  opacity: interpolate(ninetyFourReveal, [0, 1], [0, 1], CLAMP),
                  transform: `scale(${interpolate(ninetyFourReveal, [0, 1], [0.88, 1], CLAMP)})`,
                }}
              >
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 38, fontWeight: 700, color: '#FFFFFF', ...TABULAR_NUMS}}>
                  {DIVERTED_PCT_OF_YOUR_POOL}% DIVERTED
                </div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, color: '#FEE2E2', marginTop: 2}}>
                  straight out of your pool
                </div>
              </div>
            </div>
          ) : (
            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', height: '100%'}}>
              <div style={{textAlign: 'center'}}>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 26, fontWeight: 700, color: SPOTIFY_THEME.colors.amber, letterSpacing: '0.05em'}}>
                  SHARED BUCKET
                </div>
                <div style={{display: 'inline-block', marginTop: 6, padding: '4px 18px', borderRadius: 10, backgroundColor: SPOTIFY_THEME.colors.yellowMarker, border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`, fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 54, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, ...TABULAR_NUMS}}>
                  {potReady ? formatCents(potCentsShown) : formatCents(0)}
                </div>
              </div>

              {/* 10×10 = 100-DOT STREAMSHARE VISUAL GRID (3 Blue vs 97 Amber!) */}
              <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: showStreams ? 1 : 0.25}}>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 24, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, marginBottom: 8, ...TABULAR_NUMS}}>
                  100 DOTS = {TOTAL_STREAMS.toLocaleString('en-US')} STREAMS
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(10, 19px)',
                    gap: 5,
                    padding: 10,
                    borderRadius: 12,
                    backgroundColor: SPOTIFY_THEME.colors.paperTint,
                    border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
                  }}
                >
                  {Array.from({length: 100}).map((_, idx) => {
                    const isYours = idx < YOUR_SHARE_PCT;
                    const reveal = showShareBar || idx < 3;
                    return (
                      <div
                        key={idx}
                        style={{
                          width: 19,
                          height: 19,
                          borderRadius: '50%',
                          backgroundColor: isYours
                            ? SPOTIFY_THEME.colors.slateBlue
                            : reveal
                              ? '#FBBF24'
                              : '#D6D3CD',
                          border: `1.5px solid ${SPOTIFY_THEME.colors.ink}`,
                        }}
                      />
                    );
                  })}
                </div>
                <div style={{display: 'flex', justifyContent: 'space-around', alignItems: 'center', gap: 16, width: '100%', marginTop: 8, fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 24, fontWeight: 700, whiteSpace: 'nowrap', ...TABULAR_NUMS}}>
                  <span style={{color: SPOTIFY_THEME.colors.slateBlue}}>● {YOUR_SHARE_PCT} (3%)</span>
                  <span style={{color: SPOTIFY_THEME.colors.amber}}>● {MARCUS_SHARE_PCT} (97%)</span>
                </div>
              </div>

              <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 26, color: SPOTIFY_THEME.colors.forestGreen, fontWeight: 700}}>
                1 DOT = 10 STREAMS
              </div>
            </div>
          )}
        </RoughPaperCard>

        {/* RIGHT CARD: MARCUS */}
        <div style={{opacity: marcusActive ? 1 : 0.5}}>
          <RoughPaperCard
            width={560}
            height={552}
            seed={703}
            stroke={isHijack ? SPOTIFY_THEME.colors.amber : SPOTIFY_THEME.colors.forestGreen}
            padding="26px 28px"
          >
            <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%'}}>
              <div>
                <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                  <span style={{fontFamily: SPOTIFY_THEME.fonts.display, fontSize: 40, fontWeight: 700, color: SPOTIFY_THEME.colors.forestGreen}}>
                    MARCUS
                  </span>
                  <span style={{padding: '5px 14px', borderRadius: 8, backgroundColor: SPOTIFY_THEME.colors.yellowMarker, border: `2px solid ${SPOTIFY_THEME.colors.ink}`, fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.ink}}>
                    Heavy Streamer
                  </span>
                </div>

                <div style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: 14}}>
                  <svg width={48} height={48} viewBox="0 0 64 64" aria-hidden="true">
                    <rect x={8} y={20} width={8} height={24} rx={3} fill={SPOTIFY_THEME.colors.yellowMarker} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
                    <rect x={17} y={16} width={7} height={32} rx={3} fill={SPOTIFY_THEME.colors.amber} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
                    <line x1={24} y1={32} x2={40} y2={32} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={6} />
                    <rect x={40} y={16} width={7} height={32} rx={3} fill={SPOTIFY_THEME.colors.amber} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
                    <rect x={48} y={20} width={8} height={24} rx={3} fill={SPOTIFY_THEME.colors.yellowMarker} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
                  </svg>
                  <svg width={48} height={48} viewBox="0 0 64 64" aria-hidden="true">
                    <rect x={10} y={14} width={44} height={30} rx={4} fill={SPOTIFY_THEME.colors.spotifyGreenWash} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={3.5} />
                    <line x1={22} y1={50} x2={42} y2={50} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={5} strokeLinecap="round" />
                    <line x1={32} y1={44} x2={32} y2={50} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={5} />
                  </svg>
                  <svg width={54} height={48} viewBox="0 0 64 64" aria-hidden="true">
                    <text x={4} y={44} fill={SPOTIFY_THEME.colors.ink} fontSize={32} fontWeight={800} fontFamily="sans-serif">Zzz</text>
                  </svg>
                  <svg width={44} height={44} viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M17 2l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4m14-1v2a4 4 0 0 1-4 4H3" fill="none" stroke={SPOTIFY_THEME.colors.forestGreen} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>

                <div style={{marginTop: 16, padding: '14px 18px', borderRadius: 12, backgroundColor: SPOTIFY_THEME.colors.paperTint, border: `2px solid ${SPOTIFY_THEME.colors.ink}`}}>
                  <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 32, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, ...TABULAR_NUMS}}>
                    {marcusStreamsShown} streams ({MARCUS_SHARE_PCT}%)
                  </div>
                  <div style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, fontWeight: 600, color: SPOTIFY_THEME.colors.inkMuted, marginTop: 2}}>
                    All Taylor Swift • nonstop repeat
                  </div>
                </div>
              </div>

              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                <span style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, fontWeight: 600, color: SPOTIFY_THEME.colors.inkMuted}}>Put into bucket</span>
                <span style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 36, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, backgroundColor: SPOTIFY_THEME.colors.yellowMarker, padding: '2px 10px', borderRadius: 6, border: `2px solid ${SPOTIFY_THEME.colors.ink}`, ...TABULAR_NUMS}}>
                  {formatCents(POOL_CONTRIBUTION_CENTS)}
                </span>
              </div>

              <div style={{padding: '14px 18px', borderRadius: 12, backgroundColor: isHijack ? SPOTIFY_THEME.colors.yellowMarker : SPOTIFY_THEME.colors.spotifyGreenWash, border: `2.5px solid ${isHijack ? SPOTIFY_THEME.colors.amber : SPOTIFY_THEME.colors.forestGreen}`, opacity: showRightDrain ? 1 : 0.3}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <span style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, fontWeight: 800, color: SPOTIFY_THEME.colors.ink}}>Taylor Swift got</span>
                  <span style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 42, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, ...TABULAR_NUMS}}>
                    {formatCents(rightPayoutShown)}
                  </span>
                </div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 26, color: isHijack ? SPOTIFY_THEME.colors.crimson : SPOTIFY_THEME.colors.forestGreen, fontWeight: 700, marginTop: 2, opacity: isHijack ? interpolate(deltaReveal, [0, 1], [0.45, 1], CLAMP) : 1}}>
                  {isHijack ? `+${formatCents(DIVERTED_FROM_YOU_CENTS)} ABOVE HIS ${formatCents(POOL_CONTRIBUTION_CENTS)}` : 'Rights holders payout'}
                </div>
              </div>
            </div>
          </RoughPaperCard>
        </div>

        {/* Scene 5 Red Transfer Arc + 3 Flowing $ Cash Discs */}
        {isHijack && redArcProgress > 0.01 ? (
          <svg
            width={1740}
            height={552}
            viewBox="0 0 1740 552"
            aria-hidden="true"
            style={{position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible'}}
          >
            <defs>
              <linearGradient
                id="hijack-crimson-arc"
                gradientUnits="userSpaceOnUse"
                x1={320}
                y1={558}
                x2={1406}
                y2={562}
              >
                <stop offset="0%" stopColor={SPOTIFY_THEME.colors.crimson} />
                <stop offset="100%" stopColor="#B91C1C" />
              </linearGradient>
              <marker
                id="hijack-arrow-crimson"
                markerUnits="userSpaceOnUse"
                viewBox="0 0 42 42"
                refX={28}
                refY={21}
                markerWidth={42}
                markerHeight={42}
                orient="auto"
              >
                <path d="M 4 5 L 38 21 L 4 37 z" fill={SPOTIFY_THEME.colors.crimson} />
              </marker>
            </defs>

            <path
              d="M 320 558 C 600 646 1140 646 1406 562"
              fill="none"
              stroke="url(#hijack-crimson-arc)"
              strokeWidth={11}
              strokeLinecap="round"
              strokeDasharray={1180}
              strokeDashoffset={1180 * (1 - redArcProgress)}
              markerEnd={redArcProgress > 0.85 ? 'url(#hijack-arrow-crimson)' : undefined}
            />

            {/* 3 Animated Crimson/White $ Cash Packets riding along the curve */}
            {redArcProgress > 0.7
              ? [0, 0.33, 0.66].map((phase, idx) => {
                  const t = ((frame % 54) / 54 + phase) % 1;
                  const [cx, cy] = cubicBezier(t, arcP0, arcP1, arcP2, arcP3);
                  return (
                    <g key={idx} transform={`translate(${cx}, ${cy})`}>
                      <circle r={17} fill={SPOTIFY_THEME.colors.paperCard} stroke={SPOTIFY_THEME.colors.crimson} strokeWidth={4} />
                      <text y={7} textAnchor="middle" fill={SPOTIFY_THEME.colors.crimson} fontSize={22} fontWeight={800} fontFamily="monospace">
                        $
                      </text>
                    </g>
                  );
                })
              : null}
          </svg>
        ) : null}
      </div>

      {/* Bottom Ribbon: Live Equation Chalkboard (S4) OR $7.89 Hijack Callout Pill (S5) */}
      <div style={{height: 98, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: isHijack ? 92 : 24}}>
        {isHijack ? (
          redArcProgress > 0.3 ? (
            <div
              style={{
                padding: '12px 38px',
                borderRadius: 999,
                backgroundColor: SPOTIFY_THEME.colors.paperCard,
                border: `3px solid ${SPOTIFY_THEME.colors.crimson}`,
                boxShadow: INK_SHADOW,
                display: 'flex',
                alignItems: 'center',
                gap: 20,
              }}
            >
              <span style={{position: 'relative', display: 'inline-block', fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 44, fontWeight: 700, color: SPOTIFY_THEME.colors.crimson, padding: '2px 14px', ...TABULAR_NUMS}}>
                {formatCents(DIVERTED_FROM_YOU_CENTS)}
                <RoughSharpieCircle
                  width={176}
                  height={72}
                  seed={7892}
                  color={SPOTIFY_THEME.colors.crimson}
                  strokeWidth={3.5}
                  progress={interpolate(redArcProgress, [0.4, 1], [0, 1], CLAMP)}
                  style={{left: -4, top: -6}}
                />
              </span>
              <span style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 32, fontWeight: 800, color: SPOTIFY_THEME.colors.ink}}>
                straight from YOUR wallet → artist you never played once
              </span>
            </div>
          ) : null
        ) : (
          <div
            style={{
              padding: '14px 40px',
              borderRadius: 16,
              backgroundColor: SPOTIFY_THEME.colors.paperCard,
              border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
              boxShadow: INK_SHADOW,
              display: 'flex',
              alignItems: 'center',
              gap: 18,
            }}
          >
            <span style={{padding: '4px 14px', borderRadius: 8, backgroundColor: SPOTIFY_THEME.colors.yellowMarker, border: `2px solid ${SPOTIFY_THEME.colors.ink}`, fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 24, fontWeight: 700, color: SPOTIFY_THEME.colors.ink}}>
              MATH
            </span>
            <span style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 32, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, ...TABULAR_NUMS}}>
              {eqLabel}
            </span>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
