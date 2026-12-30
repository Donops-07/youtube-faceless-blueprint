import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  POOL_CONTRIBUTION_CENTS,
  SPOTIFY_CUT_CENTS,
  SUBSCRIPTION_CENTS,
  formatCents,
} from '../data';
import {CLAMP, INK_SHADOW, INK_SHADOW_SM, SPOTIFY_THEME, TABULAR_NUMS} from '../theme';
import {RoughPaperCard, RoughSvgCurve, RoughSvgLine, RoughSvgRect} from './RoughSketch';
import {SpotifyLogo} from './SpotifyLogo';

interface TipJarIllusionProps {
  readonly userCentricOffset: number;
  readonly redXOffset: number;
}

const MasonTipJar: React.FC<{
  readonly artist: string;
  readonly amountCents: number;
  readonly wash: string;
  readonly accent: string;
  readonly seed: number;
  readonly coinCount: number;
  readonly label: string;
}> = ({artist, amountCents, wash, accent, seed, coinCount, label}) => {
  const coins = Array.from({length: coinCount});
  return (
    <div style={{position: 'relative', width: 224, height: 290, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <svg width={224} height={224} viewBox="0 0 224 224" aria-hidden="true">
        {/* Jar metal lid */}
        <RoughSvgRect
          x={58}
          y={18}
          width={108}
          height={22}
          seed={seed + 1}
          stroke={SPOTIFY_THEME.colors.ink}
          strokeWidth={3}
          fill={SPOTIFY_THEME.colors.paperTint}
          fillStyle="solid"
        />
        {/* Jar neck */}
        <RoughSvgRect
          x={68}
          y={40}
          width={88}
          height={16}
          seed={seed + 2}
          stroke={SPOTIFY_THEME.colors.ink}
          strokeWidth={2.5}
          fill={wash}
          fillStyle="solid"
        />
        {/* Jar glass body */}
        <RoughSvgRect
          x={32}
          y={56}
          width={160}
          height={156}
          seed={seed}
          stroke={SPOTIFY_THEME.colors.ink}
          strokeWidth={3.5}
          fill={SPOTIFY_THEME.colors.paperCard}
          fillStyle="solid"
        />
        {/* Marker liquid wash inside lower half */}
        <RoughSvgRect
          x={40}
          y={114}
          width={144}
          height={90}
          seed={seed + 3}
          stroke={accent}
          strokeWidth={1.8}
          fill={wash}
          fillStyle="solid"
        />
        {/* Stacked hand-drawn coins inside jar */}
        {coins.map((_, idx) => {
          const row = Math.floor(idx / 3);
          const col = idx % 3;
          const cx = 74 + col * 38 + (row % 2 === 1 ? 6 : -4);
          const cy = 190 - row * 19;
          return (
            <ellipse
              key={idx}
              cx={cx}
              cy={cy}
              rx={16}
              ry={8}
              fill={SPOTIFY_THEME.colors.yellowMarker}
              stroke={SPOTIFY_THEME.colors.ink}
              strokeWidth={2.2}
            />
          );
        })}
        {/* Jar reflection slash */}
        <RoughSvgLine x1={52} y1={72} x2={52} y2={150} seed={seed + 8} stroke="rgba(24,24,27,0.18)" strokeWidth={4} />
      </svg>

      {/* Price badge pinned across jar */}
      <div
        style={{
          position: 'absolute',
          top: 66,
          padding: '4px 16px',
          borderRadius: 8,
          backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
          border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
          boxShadow: INK_SHADOW_SM,
          fontFamily: SPOTIFY_THEME.fonts.mono,
          fontSize: 32,
          fontWeight: 700,
          color: SPOTIFY_THEME.colors.ink,
          ...TABULAR_NUMS,
        }}
      >
        {formatCents(amountCents)}
      </div>

      {/* Label beneath jar */}
      <div style={{textAlign: 'center', marginTop: 2}}>
        <div style={{fontFamily: SPOTIFY_THEME.fonts.display, fontSize: 32, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, lineHeight: 1.05}}>
          {artist}
        </div>
        <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 22, fontWeight: 700, color: accent}}>
          {label}
        </div>
      </div>
    </div>
  );
};

export const TipJarIllusion: React.FC<TipJarIllusionProps> = ({
  userCentricOffset,
  redXOffset,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const headerEnter = spring({frame, fps, config: {damping: 15, stiffness: 130}});
  const labelEnter =
    frame >= userCentricOffset
      ? spring({frame: frame - userCentricOffset, fps, config: {damping: 14, stiffness: 145}})
      : 0;
  const xSlam =
    frame >= redXOffset
      ? spring({frame: frame - redXOffset, fps, config: {damping: 11, stiffness: 200}})
      : 0;

  const coinT = (frame % 48) / 48;
  const halfPoolCents = Math.round(POOL_CONTRIBUTION_CENTS / 2); // 420 ($4.20)
  const otherHalfCents = POOL_CONTRIBUTION_CENTS - halfPoolCents; // 419 ($4.19)
  const dropCount = Math.min(9, 4 + Math.floor(interpolate(frame, [0, 180], [0, 5], CLAMP)));

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '74px 86px 48px',
        gap: 20,
      }}
    >
      <div
        style={{
          textAlign: 'center',
          opacity: interpolate(headerEnter, [0, 0.4], [0, 1], CLAMP),
          transform: `translateY(${interpolate(headerEnter, [0, 1], [20, 0], CLAMP)}px)`,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '5px 22px',
            borderRadius: 999,
            backgroundColor: SPOTIFY_THEME.colors.slateBlueWash,
            border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
            boxShadow: INK_SHADOW_SM,
            fontFamily: SPOTIFY_THEME.fonts.mono,
            fontSize: 28,
            fontWeight: 700,
            color: SPOTIFY_THEME.colors.slateBlue,
            marginBottom: 8,
          }}
        >
          WHAT MOST PEOPLE PICTURE
        </div>
        <h2
          style={{
            fontFamily: SPOTIFY_THEME.fonts.display,
            fontSize: 68,
            fontWeight: 700,
            color: SPOTIFY_THEME.colors.ink,
            margin: 0,
            lineHeight: 1.04,
          }}
        >
          The &ldquo;Tip Jar&rdquo; Illusion
        </h2>
      </div>

      {/* Equation Ribbon */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 16,
          padding: '10px 30px',
          borderRadius: 14,
          backgroundColor: SPOTIFY_THEME.colors.paperCard,
          border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
          boxShadow: INK_SHADOW_SM,
          fontFamily: SPOTIFY_THEME.fonts.mono,
          fontSize: 30,
          fontWeight: 700,
          color: SPOTIFY_THEME.colors.ink,
          ...TABULAR_NUMS,
        }}
      >
        <span>{formatCents(SUBSCRIPTION_CENTS)}</span>
        <span style={{color: SPOTIFY_THEME.colors.inkMuted}}>−</span>
        <span style={{color: SPOTIFY_THEME.colors.forestGreen}}>{formatCents(SPOTIFY_CUT_CENTS)} (30%)</span>
        <span style={{color: SPOTIFY_THEME.colors.inkMuted}}>=</span>
        <span style={{backgroundColor: SPOTIFY_THEME.colors.yellowMarker, padding: '2px 12px', borderRadius: 6, border: `2px solid ${SPOTIFY_THEME.colors.ink}`}}>
          {formatCents(POOL_CONTRIBUTION_CENTS)}
        </span>
        <span style={{color: SPOTIFY_THEME.colors.inkMuted}}>÷ 2 =</span>
        <span style={{color: SPOTIFY_THEME.colors.slateBlue}}>
          {formatCents(halfPoolCents)} / {formatCents(otherHalfCents)}
        </span>
      </div>

      {/* Hand-drawn Paper Diagram Board */}
      <RoughPaperCard
        width={1620}
        height={530}
        seed={302}
        stroke={frame >= redXOffset ? SPOTIFY_THEME.colors.crimson : SPOTIFY_THEME.colors.ink}
        padding={0}
      >
        <svg
          width={1620}
          height={530}
          viewBox="0 0 1620 530"
          aria-hidden="true"
          style={{position: 'absolute', inset: 0}}
        >
          {/* Pipe -> Spotify Cut */}
          <RoughSvgCurve
            points={[[352, 232], [462, 160], [568, 128]]}
            seed={310}
            stroke={SPOTIFY_THEME.colors.forestGreen}
            strokeWidth={6}
            strokeDasharray="14 10"
            strokeDashoffset={-frame * 2.2}
          />
          {/* Pipe -> Mason Jars (routed cleanly outside text labels) */}
          <RoughSvgCurve
            points={[[352, 286], [680, 282], [1028, 224]]}
            seed={311}
            stroke={SPOTIFY_THEME.colors.slateBlue}
            strokeWidth={7}
            strokeDasharray="16 10"
            strokeDashoffset={-frame * 2.6}
          />
          <RoughSvgCurve
            points={[[352, 314], [740, 456], [1310, 422]]}
            seed={312}
            stroke={SPOTIFY_THEME.colors.forestGreen}
            strokeWidth={7}
            strokeDasharray="16 10"
            strokeDashoffset={-frame * 2.6}
          />

          {frame < redXOffset ? (
            <>
              <circle
                cx={interpolate(coinT, [0, 1], [356, 1020], CLAMP)}
                cy={interpolate(coinT, [0, 0.5, 1], [286, 276, 226], CLAMP)}
                r={12}
                fill={SPOTIFY_THEME.colors.yellowMarker}
                stroke={SPOTIFY_THEME.colors.ink}
                strokeWidth={2.5}
              />
              <circle
                cx={interpolate((coinT + 0.5) % 1, [0, 1], [356, 1300], CLAMP)}
                cy={interpolate((coinT + 0.5) % 1, [0, 0.2, 0.41, 0.7, 1], [314, 404, 456, 452, 422], CLAMP)}
                r={12}
                fill={SPOTIFY_THEME.colors.yellowMarker}
                stroke={SPOTIFY_THEME.colors.ink}
                strokeWidth={2.5}
              />
            </>
          ) : null}
        </svg>

        {/* Left: YOU PAY $11.99 */}
        <div style={{position: 'absolute', left: 56, top: 154}}>
          <RoughPaperCard
            width={292}
            height={224}
            seed={321}
            fill={SPOTIFY_THEME.colors.yellowMarker}
            padding="26px 20px"
          >
            <div style={{textAlign: 'center'}}>
              <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.ink}}>
                YOU PAY
              </div>
              <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 64, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, marginTop: 10, ...TABULAR_NUMS}}>
                {formatCents(SUBSCRIPTION_CENTS)}
              </div>
              <div style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, fontWeight: 600, color: SPOTIFY_THEME.colors.inkSecondary, marginTop: 6}}>
                Every month
              </div>
            </div>
          </RoughPaperCard>
        </div>

        {/* Top-Mid: Spotify Cut */}
        <div style={{position: 'absolute', left: 566, top: 56}}>
          <RoughPaperCard
            width={344}
            height={132}
            seed={322}
            fill={SPOTIFY_THEME.colors.spotifyGreenWash}
            padding="18px 24px"
          >
            <div style={{display: 'flex', alignItems: 'center', gap: 18, height: '100%'}}>
              <SpotifyLogo size={58} animateEntrance={false} />
              <div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, fontWeight: 800, color: SPOTIFY_THEME.colors.ink}}>
                  Spotify Cut
                </div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 38, fontWeight: 700, color: SPOTIFY_THEME.colors.forestGreen, ...TABULAR_NUMS}}>
                  {formatCents(SPOTIFY_CUT_CENTS)}
                </div>
              </div>
            </div>
          </RoughPaperCard>
        </div>

        {/* Handwritten arrow note in clean open center */}
        <div
          style={{
            position: 'absolute',
            left: 424,
            top: 208,
            fontFamily: SPOTIFY_THEME.fonts.hand,
            fontSize: 36,
            fontWeight: 700,
            color: SPOTIFY_THEME.colors.inkSecondary,
            transform: 'rotate(-1deg)',
            whiteSpace: 'nowrap',
          }}
        >
          split straight to YOUR jars →
        </div>

        {/* Right: Mason Tip Jar #1 & #2 */}
        <div style={{position: 'absolute', left: 1028, top: 96}}>
          <MasonTipJar
            artist="Eminem"
            amountCents={halfPoolCents}
            wash={SPOTIFY_THEME.colors.slateBlueWash}
            accent={SPOTIFY_THEME.colors.slateBlue}
            seed={340}
            coinCount={dropCount}
            label="50% OF YOUR $8.39"
          />
        </div>
        <div style={{position: 'absolute', left: 1316, top: 96}}>
          <MasonTipJar
            artist="Shakira"
            amountCents={otherHalfCents}
            wash={SPOTIFY_THEME.colors.spotifyGreenWash}
            accent={SPOTIFY_THEME.colors.forestGreen}
            seed={360}
            coinCount={dropCount}
            label="50% OF YOUR $8.39"
          />
        </div>

        {/* User-Centric Name Badge */}
        {frame >= userCentricOffset ? (
          <div
            style={{
              position: 'absolute',
              left: 440,
              bottom: 30,
              padding: '10px 26px',
              borderRadius: 10,
              backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
              border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
              boxShadow: INK_SHADOW_SM,
              fontFamily: SPOTIFY_THEME.fonts.mono,
              fontSize: 28,
              fontWeight: 700,
              color: SPOTIFY_THEME.colors.ink,
              opacity: interpolate(labelEnter, [0, 1], [0, 1], CLAMP),
            }}
          >
            &ldquo;USER-CENTRIC PAYOUTS&rdquo; — FAIR &amp; DIRECT
          </div>
        ) : null}

        {/* SLAMMING ROUGH.JS CRIMSON MARKER X */}
        {frame >= redXOffset ? (
          <AbsoluteFill
            style={{
              backgroundColor: 'rgba(245, 242, 235, 0.86)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 20,
              borderRadius: 8,
            }}
          >
            <svg
              width={250}
              height={250}
              viewBox="0 0 220 220"
              aria-hidden="true"
              style={{
                transform: `scale(${interpolate(xSlam, [0, 1], [1.65, 1], CLAMP)}) rotate(${interpolate(
                  xSlam,
                  [0, 1],
                  [-12, -2],
                  CLAMP
                )}deg)`,
              }}
            >
              <circle
                cx={110}
                cy={110}
                r={94}
                fill={SPOTIFY_THEME.colors.crimsonWash}
                stroke={SPOTIFY_THEME.colors.crimson}
                strokeWidth={10}
              />
              <RoughSvgLine x1={62} y1={62} x2={158} y2={158} seed={399} stroke={SPOTIFY_THEME.colors.crimson} strokeWidth={20} roughness={1.8} />
              <RoughSvgLine x1={158} y1={62} x2={62} y2={158} seed={400} stroke={SPOTIFY_THEME.colors.crimson} strokeWidth={20} roughness={1.8} />
            </svg>
            <div
              style={{
                padding: '16px 42px',
                borderRadius: 12,
                backgroundColor: SPOTIFY_THEME.colors.crimson,
                border: `3px solid ${SPOTIFY_THEME.colors.ink}`,
                boxShadow: INK_SHADOW,
                fontFamily: SPOTIFY_THEME.fonts.display,
                fontSize: 48,
                fontWeight: 700,
                letterSpacing: '0.04em',
                color: '#FFFFFF',
                transform: `scale(${interpolate(xSlam, [0, 1], [1.22, 1], CLAMP)}) rotate(-1.5deg)`,
              }}
            >
              NOT HOW SPOTIFY WORKS
            </div>
          </AbsoluteFill>
        ) : null}
      </RoughPaperCard>
    </AbsoluteFill>
  );
};
