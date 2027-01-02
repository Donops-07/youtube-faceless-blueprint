import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {ErrorBoundary} from '../../../../../components/ErrorBoundary';
import {OpsSkillBrandMark} from '../../../components/BrandMark';
import {OPSSKILL_FONTS} from '../../../fonts';
import {OPSSKILL_THEME} from '../../../theme';
import {
  SHORTS_AUDIO_FADE_FRAMES,
  SHORTS_HEIGHT,
  SHORTS_SAFE_ZONE,
  SHORTS_WIDTH,
  type ShortTimelineSpec,
} from './shortsTimeline';

export interface ShortsShellProps {
  readonly timeline: ShortTimelineSpec;
  readonly accentColor: string;
  readonly hasMusic?: boolean;
  readonly children: React.ReactNode;
}

const GRID_SPACING = 60;
const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

function makeFadeVolume(durationInFrames: number, baseVolume: number) {
  return (localFrame: number): number => {
    const fadeIn = interpolate(localFrame, [0, SHORTS_AUDIO_FADE_FRAMES], [0, 1], CLAMP);
    const fadeOut = interpolate(
      localFrame,
      [Math.max(0, durationInFrames - SHORTS_AUDIO_FADE_FRAMES), Math.max(1, durationInFrames - 1)],
      [1, 0],
      CLAMP
    );
    return baseVolume * Math.min(fadeIn, fadeOut);
  };
}

const ShortsShellInner: React.FC<ShortsShellProps> = ({
  timeline,
  accentColor,
  hasMusic = false,
  children,
}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();

  const driftX = (frame * 0.3) % GRID_SPACING;
  const driftY = (frame * 0.18) % GRID_SPACING;
  const progressPct = Math.max(0, Math.min(100, (frame / Math.max(1, durationInFrames - 1)) * 100));

  const activeChunk = timeline.captions.find(
    (c) => frame >= c.startFrame && frame < c.endFrame
  );

  const speechDuration = Math.max(1, timeline.bridgeStartFrame);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: OPSSKILL_THEME.colors.background,
        overflow: 'hidden',
        fontFamily: OPSSKILL_FONTS.sans,
      }}
    >
      {/* Audio slices with 6-frame fade-in/out strictly inside Remotion Audio */}
      {timeline.slices.map((slice) => (
        <Sequence
          key={slice.id}
          from={slice.targetStartFrame}
          durationInFrames={slice.durationInFrames}
        >
          <Audio
            src={staticFile('opsskill-ai/ep01/voiceover_shorts_miles.wav')}
            startFrom={slice.sourceStartFrame}
            endAt={slice.sourceEndFrame}
            volume={makeFadeVolume(slice.durationInFrames, 1.0)}
          />
        </Sequence>
      ))}

      {/* Optional background music at 8% volume with smooth fade */}
      {hasMusic ? (
        <Audio
          src={staticFile('opsskill-ai/ep01/music.mp3')}
          loop
          volume={makeFadeVolume(Math.max(speechDuration, durationInFrames), 0.08)}
        />
      ) : null}

      {/* Drifting 4% opacity geometric blueprint grid (zero blur filters) */}
      <svg
        aria-hidden="true"
        width={SHORTS_WIDTH + GRID_SPACING * 2}
        height={SHORTS_HEIGHT + GRID_SPACING * 2}
        viewBox={`0 0 ${SHORTS_WIDTH + GRID_SPACING * 2} ${SHORTS_HEIGHT + GRID_SPACING * 2}`}
        style={{
          position: 'absolute',
          left: -GRID_SPACING,
          top: -GRID_SPACING,
          transform: `translate(${driftX}px, ${driftY}px)`,
        }}
      >
        <defs>
          <pattern
            id={`shorts-grid-${timeline.id}`}
            width={GRID_SPACING}
            height={GRID_SPACING}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${GRID_SPACING} 0 L 0 0 0 ${GRID_SPACING}`}
              fill="none"
              stroke={OPSSKILL_THEME.colors.gridLine}
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect
          width={SHORTS_WIDTH + GRID_SPACING * 2}
          height={SHORTS_HEIGHT + GRID_SPACING * 2}
          fill={`url(#shorts-grid-${timeline.id})`}
        />
      </svg>

      {/* Safe-zone Top Header (y >= 160px, left >= 70px, right >= 140px) */}
      <header
        style={{
          position: 'absolute',
          top: SHORTS_SAFE_ZONE.top + 4,
          left: SHORTS_SAFE_ZONE.left + 2,
          right: SHORTS_SAFE_ZONE.right + 4,
          height: 52,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <OpsSkillBrandMark size={30} opacity={0.86} />
        <span
          style={{
            padding: '6px 14px',
            borderRadius: 999,
            border: `1.5px solid ${accentColor}`,
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            fontFamily: OPSSKILL_FONTS.mono,
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: accentColor,
          }}
        >
          SHORTS • 9:16
        </span>
      </header>

      {/* Main Visual Stage (y = 232px .. 1212px -> 12% .. 63% of frame height) */}
      <main
        aria-label={timeline.title}
        style={{
          position: 'absolute',
          top: 232,
          left: SHORTS_SAFE_ZONE.left + 2,
          right: SHORTS_SAFE_ZONE.right + 4,
          height: 980,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        {children}
      </main>

      {/* Burned-In Kinetic Captions (y = 1272px .. ~1428px -> 66.25% .. 74.4% of height) */}
      {activeChunk ? (
        <div
          aria-live="off"
          style={{
            position: 'absolute',
            top: 1272,
            left: SHORTS_SAFE_ZONE.left + 2,
            right: SHORTS_SAFE_ZONE.right + 4,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              maxWidth: '100%',
              backgroundColor: 'rgba(15, 23, 42, 0.90)',
              border: `2px solid ${OPSSKILL_THEME.colors.border}`,
              borderRadius: 22,
              padding: '18px 28px',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'center',
              columnGap: 18,
              rowGap: 8,
            }}
          >
            {activeChunk.words.map((word) => {
              const isSpoken = frame >= word.startFrame && frame < word.endFrame;
              const isPast = frame >= word.endFrame;
              const activeColor = word.isFailWord
                ? OPSSKILL_THEME.colors.warningRed
                : OPSSKILL_THEME.colors.emerald;
              const color = isSpoken
                ? activeColor
                : isPast && word.isFailWord
                  ? '#FCA5A5'
                  : OPSSKILL_THEME.colors.textPrimary;

              return (
                <span
                  key={`${activeChunk.id}-w-${word.startFrame}-${word.endFrame}-${word.text}`}
                  style={{
                    fontFamily: OPSSKILL_FONTS.display,
                    fontSize: 54,
                    fontWeight: 700,
                    lineHeight: 1.15,
                    color,
                    display: 'inline-block',
                    transform: isSpoken ? 'scale(1.06)' : 'scale(1)',
                  }}
                >
                  {word.text}
                </span>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Safe-zone Progress Hairline (bottom: 364px -> strictly above 360px YouTube bottom UI) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: SHORTS_SAFE_ZONE.left + 2,
          right: SHORTS_SAFE_ZONE.right + 4,
          bottom: SHORTS_SAFE_ZONE.bottom + 4,
          height: 6,
          borderRadius: 999,
          backgroundColor: 'rgba(249, 250, 251, 0.12)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progressPct}%`,
            backgroundColor: accentColor,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

export const ShortsShell: React.FC<ShortsShellProps> = (props) => {
  return (
    <ErrorBoundary>
      <ShortsShellInner {...props} />
    </ErrorBoundary>
  );
};
