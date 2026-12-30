import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  FRIEND_PAYOUT_CENTS,
  FRIEND_TRACK_STREAMS,
  MIN_MONETIZED_STREAMS,
  formatCents,
} from '../data';
import {CLAMP, INK_SHADOW_SM, SPOTIFY_THEME, TABULAR_NUMS} from '../theme';
import {RoughPaperCard, RoughSharpieCircle, RoughSvgCurve, RoughSvgLine, RoughSvgRect} from './RoughSketch';

interface ThousandStreamWallProps {
  readonly wallOffset: number;
  readonly friendOffset: number;
  readonly labelsOffset: number;
}

export const ThousandStreamWall: React.FC<ThousandStreamWallProps> = ({
  wallOffset,
  friendOffset,
  labelsOffset,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const headerEnter = spring({frame, fps, config: {damping: 15, stiffness: 130}});
  const wallEnter =
    frame >= wallOffset
      ? spring({frame: frame - wallOffset, fps, config: {damping: 13, stiffness: 150}})
      : 0;
  const friendEnter =
    frame >= friendOffset
      ? spring({frame: frame - friendOffset, fps, config: {damping: 15, stiffness: 140}})
      : 0;
  const labelsEnter =
    frame >= labelsOffset
      ? spring({frame: frame - labelsOffset, fps, config: {damping: 14, stiffness: 135}})
      : 0;

  const coinT = (frame % 42) / 42;
  const zeroCircleP = interpolate(frame, [friendOffset + 6, friendOffset + 26], [0, 1], CLAMP);

  // Y-axis chart coords: y=410 is 0 plays, y=210 is 1,000 plays (200px tall scale)
  // So 50 plays = 10px stub (min 18px visual height for legibility)
  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '76px 92px 50px',
        gap: 24,
      }}
    >
      {/* Header */}
      <div style={{textAlign: 'center', opacity: interpolate(headerEnter, [0, 0.4], [0, 1], CLAMP)}}>
        <div
          style={{
            display: 'inline-block',
            padding: '5px 22px',
            borderRadius: 999,
            backgroundColor: SPOTIFY_THEME.colors.crimsonWash,
            border: `2.5px solid ${SPOTIFY_THEME.colors.crimson}`,
            boxShadow: INK_SHADOW_SM,
            fontFamily: SPOTIFY_THEME.fonts.mono,
            fontSize: 28,
            fontWeight: 700,
            color: SPOTIFY_THEME.colors.crimson,
            marginBottom: 8,
          }}
        >
          ONE LAST CATCH • 2024 POLICY
        </div>
        <h2
          style={{
            fontFamily: SPOTIFY_THEME.fonts.display,
            fontSize: 66,
            fontWeight: 700,
            color: SPOTIFY_THEME.colors.ink,
            margin: 0,
            lineHeight: 1.04,
          }}
        >
          The 1,000-Stream Wall &amp; Label Cuts
        </h2>
      </div>

      {/* Main Rough.js Bar Chart Card with Y-Axis Scale */}
      <RoughPaperCard width={1660} height={496} seed={801} padding={0}>
        <svg
          width={1660}
          height={496}
          viewBox="0 0 1660 496"
          aria-hidden="true"
          style={{position: 'absolute', inset: 0}}
        >
          {/* Left Y-axis spine */}
          <RoughSvgLine x1={138} y1={72} x2={138} y2={412} seed={805} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={3} />
          {/* Bottom X-axis baseline */}
          <RoughSvgLine x1={138} y1={412} x2={1590} y2={412} seed={806} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={3} />
          {/* Faint 500 midline */}
          <RoughSvgLine x1={138} y1={312} x2={1590} y2={312} seed={807} stroke="rgba(24,24,27,0.16)" strokeWidth={2} strokeDasharray="8 8" />

          {/* Hand-drawn Crimson dashed 1,000-stream threshold line */}
          <RoughSvgLine
            x1={130}
            y1={212}
            x2={1592}
            y2={212}
            seed={810}
            stroke={SPOTIFY_THEME.colors.crimson}
            strokeWidth={5.5}
            strokeDasharray="18 12"
            opacity={interpolate(wallEnter, [0, 1], [0.35, 1], CLAMP)}
          />

          {/* Tiny disproportionate Friend Song Bar (50 plays out of 1,000) */}
          <RoughSvgRect
            x={290}
            y={386}
            width={220}
            height={26}
            seed={811}
            stroke={SPOTIFY_THEME.colors.slateBlue}
            strokeWidth={3.5}
            fill={SPOTIFY_THEME.colors.slateBlueWash}
            fillStyle="solid"
          />

          {/* Vertical gap bracket showing "950 SHORT!" */}
          <RoughSvgLine x1={536} y1={218} x2={536} y2={382} seed={814} stroke={SPOTIFY_THEME.colors.crimson} strokeWidth={3} strokeDasharray="6 6" />
          <RoughSvgLine x1={526} y1={218} x2={546} y2={218} seed={815} stroke={SPOTIFY_THEME.colors.crimson} strokeWidth={3} />
          <RoughSvgLine x1={526} y1={382} x2={546} y2={382} seed={816} stroke={SPOTIFY_THEME.colors.crimson} strokeWidth={3} />

          {/* Towering Top Hits Pool Bar */}
          <RoughSvgRect
            x={1136}
            y={76}
            width={340}
            height={336}
            seed={812}
            stroke={SPOTIFY_THEME.colors.amber}
            strokeWidth={3.5}
            fill={SPOTIFY_THEME.colors.yellowMarker}
            fillStyle="hachure"
            hachureGap={14}
            fillWeight={3}
          />

          {/* Sideways coin drain from Friend's Song to Top Hits Pool */}
          {frame >= friendOffset ? (
            <>
              <RoughSvgCurve
                points={[[518, 396], [830, 330], [1124, 210]]}
                seed={813}
                stroke={SPOTIFY_THEME.colors.amber}
                strokeWidth={7}
                strokeDasharray="14 10"
                strokeDashoffset={-frame * 2.4}
              />
              <circle
                cx={interpolate(coinT, [0, 1], [518, 1124], CLAMP)}
                cy={interpolate(coinT, [0, 0.5, 1], [396, 322, 210], CLAMP)}
                r={12}
                fill={SPOTIFY_THEME.colors.yellowMarker}
                stroke={SPOTIFY_THEME.colors.ink}
                strokeWidth={2.5}
              />
              <circle
                cx={interpolate((coinT + 0.5) % 1, [0, 1], [518, 1124], CLAMP)}
                cy={interpolate((coinT + 0.5) % 1, [0, 0.5, 1], [396, 322, 210], CLAMP)}
                r={12}
                fill={SPOTIFY_THEME.colors.yellowMarker}
                stroke={SPOTIFY_THEME.colors.ink}
                strokeWidth={2.5}
              />
            </>
          ) : null}
        </svg>

        {/* Y-Axis Labels */}
        <div style={{position: 'absolute', left: 26, top: 192, width: 96, textAlign: 'right', fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.crimson, ...TABULAR_NUMS}}>
          1,000
        </div>
        <div style={{position: 'absolute', left: 26, top: 292, width: 96, textAlign: 'right', fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.inkMuted, ...TABULAR_NUMS}}>
          500
        </div>
        <div style={{position: 'absolute', left: 26, top: 392, width: 96, textAlign: 'right', fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, ...TABULAR_NUMS}}>
          0
        </div>

        {/* Wall Label Badge */}
        <div
          style={{
            position: 'absolute',
            left: 228,
            top: 158,
            padding: '5px 22px',
            borderRadius: 10,
            backgroundColor: SPOTIFY_THEME.colors.crimson,
            border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
            boxShadow: INK_SHADOW_SM,
            fontFamily: SPOTIFY_THEME.fonts.mono,
            fontSize: 26,
            fontWeight: 700,
            color: '#FFFFFF',
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap',
            opacity: interpolate(wallEnter, [0, 1], [0.4, 1], CLAMP),
          }}
        >
          {MIN_MONETIZED_STREAMS.toLocaleString('en-US')} STREAMS / YR MINIMUM (2024 RULE)
        </div>

        {/* 950 SHORT! annotation */}
        <div
          style={{
            position: 'absolute',
            left: 556,
            top: 280,
            padding: '4px 14px',
            borderRadius: 8,
            backgroundColor: SPOTIFY_THEME.colors.crimsonWash,
            border: `2px solid ${SPOTIFY_THEME.colors.crimson}`,
            fontFamily: SPOTIFY_THEME.fonts.mono,
            fontSize: 26,
            fontWeight: 700,
            color: SPOTIFY_THEME.colors.crimson,
            ...TABULAR_NUMS,
          }}
        >
          {MIN_MONETIZED_STREAMS - FRIEND_TRACK_STREAMS} SHORT!
        </div>

        {/* Friend's Song $0.00 + plays */}
        <div
          style={{
            position: 'absolute',
            left: 210,
            top: 256,
            width: 380,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            opacity: interpolate(friendEnter, [0, 1], [0.45, 1], CLAMP),
          }}
        >
          <div
            style={{
              position: 'relative',
              padding: '2px 22px',
              fontFamily: SPOTIFY_THEME.fonts.mono,
              fontSize: 48,
              fontWeight: 700,
              color: SPOTIFY_THEME.colors.crimson,
              ...TABULAR_NUMS,
            }}
          >
            {formatCents(FRIEND_PAYOUT_CENTS)}
            <RoughSharpieCircle
              width={186}
              height={76}
              seed={820}
              color={SPOTIFY_THEME.colors.crimson}
              strokeWidth={4}
              progress={zeroCircleP}
              style={{left: -2, top: -6}}
            />
          </div>
          <div style={{marginTop: 14, fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 30, fontWeight: 700, color: SPOTIFY_THEME.colors.slateBlue, ...TABULAR_NUMS}}>
            {FRIEND_TRACK_STREAMS} plays (5%)
          </div>
          <div style={{marginTop: 72, fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 30, fontWeight: 800, color: SPOTIFY_THEME.colors.ink}}>
            Your Friend&rsquo;s Song
          </div>
        </div>

        {/* Right: Top Hits Pool */}
        <div
          style={{
            position: 'absolute',
            left: 1136,
            top: 174,
            width: 340,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              backgroundColor: SPOTIFY_THEME.colors.paperCard,
              border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
              boxShadow: INK_SHADOW_SM,
              borderRadius: 12,
              padding: '10px 20px',
            }}
          >
            <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 36, fontWeight: 700, color: SPOTIFY_THEME.colors.amber}}>
              1M+ PLAYS
            </div>
            <div style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 28, fontWeight: 600, color: SPOTIFY_THEME.colors.inkSecondary, marginTop: 4}}>
              Absorbs blocked cash
            </div>
          </div>
          <div style={{marginTop: 126, fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 30, fontWeight: 800, color: SPOTIFY_THEME.colors.amber}}>
            TOP HITS POOL
          </div>
        </div>
      </RoughPaperCard>

      {/* Bottom Horizontal Rights-Holder Split Waterfall */}
      <div
        style={{
          opacity: frame >= labelsOffset ? interpolate(labelsEnter, [0, 1], [0, 1], CLAMP) : 0.25,
          transform: `translateY(${frame >= labelsOffset ? interpolate(labelsEnter, [0, 1], [16, 0], CLAMP) : 10}px)`,
        }}
      >
        <RoughPaperCard width={1660} height={158} seed={802} padding="20px 34px">
          <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <span style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.inkSecondary}}>
                RIGHTS-HOLDER WATERFALL (EVEN FOR PAID TRACKS)
              </span>
              <span style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, color: SPOTIFY_THEME.colors.forestGreen, fontWeight: 700}}>
                PAID FIRST → ARTIST LAST
              </span>
            </div>

            <div
              style={{
                width: '100%',
                height: 62,
                borderRadius: 10,
                overflow: 'hidden',
                display: 'flex',
                border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
              }}
            >
              <div
                style={{
                  width: '78%',
                  height: '100%',
                  backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
                  borderRight: `3px solid ${SPOTIFY_THEME.colors.ink}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: SPOTIFY_THEME.fonts.sans,
                  fontSize: 30,
                  fontWeight: 800,
                  color: SPOTIFY_THEME.colors.ink,
                }}
              >
                Record Label &amp; Publisher First (~70–85%)
              </div>
              <div
                style={{
                  flex: 1,
                  height: '100%',
                  backgroundColor: SPOTIFY_THEME.colors.spotifyGreenWash,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: SPOTIFY_THEME.fonts.sans,
                  fontSize: 28,
                  fontWeight: 800,
                  color: SPOTIFY_THEME.colors.forestGreen,
                  whiteSpace: 'nowrap',
                }}
              >
                Artist (~15–30%)
              </div>
            </div>
          </div>
        </RoughPaperCard>
      </div>
    </AbsoluteFill>
  );
};
