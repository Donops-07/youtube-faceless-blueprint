import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  LOSE_YOURSELF_SECONDS,
  LOSE_YOURSELF_STREAMS_PER_HOUR,
  STREAM_THRESHOLD_SECONDS,
  VIRAL_POP_SECONDS,
  VIRAL_POP_STREAMS_PER_HOUR,
} from '../data';
import {CLAMP, INK_SHADOW, INK_SHADOW_SM, SPOTIFY_THEME, TABULAR_NUMS} from '../theme';
import {RoughPaperCard} from './RoughSketch';

interface SongLengthRaceProps {
  readonly thresholdOffset: number;
  readonly eminemOffset: number;
  readonly viralOffset: number;
  readonly badgeOffset: number;
}

const RULER_TICKS = [0, 15, 30, 45, 60] as const;

export const SongLengthRace: React.FC<SongLengthRaceProps> = ({
  thresholdOffset,
  eminemOffset,
  viralOffset,
  badgeOffset,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const headerEnter = spring({frame, fps, config: {damping: 15, stiffness: 130}});
  const threshEnter =
    frame >= thresholdOffset
      ? spring({frame: frame - thresholdOffset, fps, config: {damping: 14, stiffness: 150}})
      : 0;

  const raceStart = Math.max(24, eminemOffset);
  const raceDuration = Math.max(120, Math.min(240, viralOffset - eminemOffset + 120));
  const raceProgress = interpolate(frame, [raceStart, raceStart + raceDuration], [0, 1], CLAMP);

  const elapsedSeconds = Math.min(3600, Math.round(raceProgress * 3600));
  const mins = Math.floor(elapsedSeconds / 60);
  const secs = elapsedSeconds % 60;
  const clockText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const eminemCompleted = Math.min(
    LOSE_YOURSELF_STREAMS_PER_HOUR,
    Math.floor(elapsedSeconds / LOSE_YOURSELF_SECONDS)
  );
  const viralCompleted = Math.min(
    VIRAL_POP_STREAMS_PER_HOUR,
    Math.floor(elapsedSeconds / VIRAL_POP_SECONDS)
  );

  const badgeEnter =
    frame >= badgeOffset
      ? spring({frame: frame - badgeOffset, fps, config: {damping: 12, stiffness: 165}})
      : 0;

  // Scaled widths inside 1580px inner brick ruler (100% = 3600 seconds)
  const eminemBricks = Array.from({length: LOSE_YOURSELF_STREAMS_PER_HOUR});
  const viralBricks = Array.from({length: VIRAL_POP_STREAMS_PER_HOUR});
  const eminemBrickPct = (LOSE_YOURSELF_SECONDS / 3600) * 100; // ~9.055%
  const viralBrickPct = (VIRAL_POP_SECONDS / 3600) * 100; // 3.333%

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '74px 90px 50px',
        gap: 22,
      }}
    >
      {/* Header Row with 60-Minute Stopwatch */}
      <div
        style={{
          width: 1680,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: interpolate(headerEnter, [0, 0.4], [0, 1], CLAMP),
          transform: `translateY(${interpolate(headerEnter, [0, 1], [18, 0], CLAMP)}px)`,
        }}
      >
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              padding: '5px 22px',
              borderRadius: 999,
              backgroundColor: SPOTIFY_THEME.colors.spotifyGreenWash,
              border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
              boxShadow: INK_SHADOW_SM,
              fontFamily: SPOTIFY_THEME.fonts.mono,
              fontSize: 28,
              fontWeight: 700,
              color: SPOTIFY_THEME.colors.forestGreen,
              marginBottom: 10,
            }}
          >
            60-MINUTE SCALED BRICK RULER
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
            The Song-Length Trap
          </h2>
        </div>

        <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
          <div
            style={{
              padding: '12px 24px',
              borderRadius: 14,
              backgroundColor: SPOTIFY_THEME.colors.paperCard,
              border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
              boxShadow: INK_SHADOW_SM,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              opacity: frame >= thresholdOffset ? interpolate(threshEnter, [0, 1], [0.4, 1], CLAMP) : 0.7,
            }}
          >
            <svg width={30} height={30} viewBox="0 0 24 24" aria-hidden="true">
              <circle cx={12} cy={12} r={10} fill={SPOTIFY_THEME.colors.spotifyGreen} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2} />
              <path d="M7.5 12.2l3 3 6-6.2" fill="none" stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.forestGreen}}>
              {STREAM_THRESHOLD_SECONDS}s = 1 STREAM
            </span>
          </div>

          <div
            style={{
              padding: '12px 28px',
              borderRadius: 14,
              backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
              border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
              boxShadow: INK_SHADOW,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <svg width={36} height={36} viewBox="0 0 24 24" aria-hidden="true">
              <circle cx={12} cy={13} r={8.5} fill={SPOTIFY_THEME.colors.paperCard} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.2} />
              <line x1={9} y1={2.5} x2={15} y2={2.5} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} strokeLinecap="round" />
              <line
                x1={12}
                y1={13}
                x2={12 + Math.sin(raceProgress * Math.PI * 2) * 5.5}
                y2={13 - Math.cos(raceProgress * Math.PI * 2) * 5.5}
                stroke={SPOTIFY_THEME.colors.ink}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            </svg>
            <span style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 44, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, ...TABULAR_NUMS, minWidth: 152}}>
              {clockText}
            </span>
          </div>
        </div>
      </div>

      {/* Shared 60-Minute Ruler Scale Bar */}
      <div style={{width: 1604, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: -8}}>
        {RULER_TICKS.map((m) => (
          <div key={m} style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <span style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.inkSecondary, ...TABULAR_NUMS}}>
              {m}m
            </span>
            <div style={{width: 3, height: 10, backgroundColor: SPOTIFY_THEME.colors.ink, marginTop: 2}} />
          </div>
        ))}
      </div>

      {/* Lane 1: Eminem — 11 Wide Song Bricks */}
      <RoughPaperCard
        width={1680}
        height={264}
        seed={601}
        stroke={SPOTIFY_THEME.colors.slateBlue}
        padding="24px 36px"
      >
        <div style={{display: 'flex', flexDirection: 'column', gap: 18, height: '100%', justifyContent: 'space-between'}}>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
              <div
                style={{
                  width: 108,
                  height: 66,
                  borderRadius: 12,
                  backgroundColor: SPOTIFY_THEME.colors.slateBlueWash,
                  border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
                  boxShadow: INK_SHADOW_SM,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: SPOTIFY_THEME.fonts.mono,
                  fontSize: 30,
                  fontWeight: 700,
                  color: SPOTIFY_THEME.colors.slateBlue,
                }}
              >
                5:26
              </div>
              <div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.display, fontSize: 38, fontWeight: 700, color: SPOTIFY_THEME.colors.ink}}>
                  Lose Yourself — Eminem
                </div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.slateBlue, marginTop: 2}}>
                  60 min ÷ 5:26 = {LOSE_YOURSELF_STREAMS_PER_HOUR} streams
                </div>
              </div>
            </div>

            <div style={{textAlign: 'right'}}>
              <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 64, fontWeight: 700, color: SPOTIFY_THEME.colors.slateBlue, lineHeight: 1, ...TABULAR_NUMS}}>
                {eminemCompleted}
              </div>
              <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.inkSecondary}}>
                STREAMS / HR
              </div>
            </div>
          </div>

          {/* 11 Discrete Scaled Song Bricks */}
          <div style={{position: 'relative', width: '100%', height: 74, borderRadius: 12, backgroundColor: SPOTIFY_THEME.colors.paperTint, border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`, overflow: 'hidden', display: 'flex', padding: 4, boxSizing: 'border-box', gap: 3}}>
            {eminemBricks.map((_, idx) => {
              const lit = idx < eminemCompleted;
              const playing = idx === eminemCompleted && raceProgress < 1 && raceProgress > 0;
              return (
                <div
                  key={idx}
                  style={{
                    width: `calc(${eminemBrickPct}% - 3px)`,
                    height: '100%',
                    borderRadius: 7,
                    backgroundColor: lit
                      ? SPOTIFY_THEME.colors.slateBlue
                      : playing
                        ? '#93C5FD'
                        : SPOTIFY_THEME.colors.paperCard,
                    border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: SPOTIFY_THEME.fonts.mono,
                    fontSize: 26,
                    fontWeight: 700,
                    color: lit ? '#FFFFFF' : SPOTIFY_THEME.colors.inkMuted,
                    flexShrink: 0,
                    ...TABULAR_NUMS,
                  }}
                >
                  {idx + 1}
                </div>
              );
            })}
          </div>
        </div>
      </RoughPaperCard>

      {/* Lane 2: Viral Pop — 30 Short Song Bricks */}
      <RoughPaperCard
        width={1680}
        height={264}
        seed={602}
        stroke={SPOTIFY_THEME.colors.forestGreen}
        padding="24px 36px"
      >
        <div style={{display: 'flex', flexDirection: 'column', gap: 18, height: '100%', justifyContent: 'space-between'}}>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
              <div
                style={{
                  width: 108,
                  height: 66,
                  borderRadius: 12,
                  backgroundColor: SPOTIFY_THEME.colors.spotifyGreenWash,
                  border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
                  boxShadow: INK_SHADOW_SM,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: SPOTIFY_THEME.fonts.mono,
                  fontSize: 30,
                  fontWeight: 700,
                  color: SPOTIFY_THEME.colors.forestGreen,
                }}
              >
                2:00
              </div>
              <div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.display, fontSize: 38, fontWeight: 700, color: SPOTIFY_THEME.colors.ink}}>
                  Viral TikTok Pop Track
                </div>
                <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.forestGreen, marginTop: 2}}>
                  60 min ÷ 2:00 = {VIRAL_POP_STREAMS_PER_HOUR} streams
                </div>
              </div>
            </div>

            <div style={{textAlign: 'right'}}>
              <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 64, fontWeight: 700, color: SPOTIFY_THEME.colors.forestGreen, lineHeight: 1, ...TABULAR_NUMS}}>
                {viralCompleted}
              </div>
              <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 28, fontWeight: 700, color: SPOTIFY_THEME.colors.inkSecondary}}>
                STREAMS / HR
              </div>
            </div>
          </div>

          {/* 30 Discrete Short Scaled Song Bricks */}
          <div style={{position: 'relative', width: '100%', height: 74, borderRadius: 12, backgroundColor: SPOTIFY_THEME.colors.paperTint, border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`, overflow: 'hidden', display: 'flex', padding: 4, boxSizing: 'border-box', gap: 2}}>
            {viralBricks.map((_, idx) => {
              const lit = idx < viralCompleted;
              const playing = idx === viralCompleted && raceProgress < 1 && raceProgress > 0;
              return (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    minWidth: `calc(${viralBrickPct}% - 4px)`,
                    height: '100%',
                    borderRadius: 5,
                    backgroundColor: lit
                      ? SPOTIFY_THEME.colors.spotifyGreen
                      : playing
                        ? SPOTIFY_THEME.colors.yellowMarker
                        : SPOTIFY_THEME.colors.paperCard,
                    border: `1.5px solid ${SPOTIFY_THEME.colors.ink}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: SPOTIFY_THEME.fonts.mono,
                    fontSize: 18,
                    fontWeight: 700,
                    color: lit ? SPOTIFY_THEME.colors.ink : SPOTIFY_THEME.colors.inkMuted,
                    ...TABULAR_NUMS,
                  }}
                >
                  {(idx + 1) % 5 === 0 || idx === 0 ? idx + 1 : ''}
                </div>
              );
            })}
          </div>
        </div>
      </RoughPaperCard>

      {/* Bottom Formula Punchline Pill */}
      <div
        style={{
          padding: '15px 40px',
          borderRadius: 999,
          backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
          border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
          boxShadow: INK_SHADOW,
          fontFamily: SPOTIFY_THEME.fonts.mono,
          fontSize: 34,
          fontWeight: 700,
          color: SPOTIFY_THEME.colors.ink,
          letterSpacing: '0.02em',
          opacity: frame >= badgeOffset ? interpolate(badgeEnter, [0, 1], [0, 1], CLAMP) : 0,
          transform: `scale(${interpolate(badgeEnter, [0, 1], [0.9, 1], CLAMP)})`,
          ...TABULAR_NUMS,
        }}
      >
        30 ÷ 11 = 2.73× (~3×) MORE PAYOUT WEIGHT • SAME HOUR
      </div>
    </AbsoluteFill>
  );
};
