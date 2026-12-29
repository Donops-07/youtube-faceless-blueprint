import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {ErrorBoundary} from '../../../components/ErrorBoundary';
import {OPSSKILL_FONTS} from '../fonts';
import {OPSSKILL_THEME} from '../theme';

export const OPSSKILL_CHANNEL_INTRO_SPEC = {
  id: 'OpsSkill-ChannelIntro',
  width: OPSSKILL_THEME.layout.width,
  height: OPSSKILL_THEME.layout.height,
  fps: 30,
  durationInFrames: 105,
} as const;

export type ChannelIntroProps = {
  readonly brandName: string;
  readonly tagline: string;
  readonly episodeTag: string;
  readonly withAudio?: boolean;
  readonly fadeOut?: boolean;
};

export const DEFAULT_CHANNEL_INTRO_PROPS: ChannelIntroProps = {
  brandName: 'OPSSKILL AI',
  tagline: 'ZERO-HYPE AI TESTS • WORKING SYSTEMS',
  episodeTag: '',
  withAudio: true,
  fadeOut: true,
};

export function validateChannelIntroProps(props: ChannelIntroProps): void {
  if (!props || typeof props !== 'object') {
    throw new Error('ChannelIntro props must be a defined object.');
  }
  if (typeof props.brandName !== 'string' || props.brandName.trim().length === 0) {
    throw new Error('ChannelIntro brandName must be a non-empty string.');
  }
  if (typeof props.tagline !== 'string') {
    throw new Error('ChannelIntro tagline must be a string.');
  }
  if (typeof props.episodeTag !== 'string') {
    throw new Error('ChannelIntro episodeTag must be a string.');
  }
}

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

// Symmetric geometric circuit traces mirroring the OpsSkill AI YouTube banner.
const CIRCUIT_TRACES = [
  {id: 'l-top', d: 'M 440 420 L 290 420 L 210 340 L 60 340', len: 420, cx: 60, cy: 340},
  {id: 'l-mid', d: 'M 420 540 L 230 540 L 160 470 L 20 470', len: 440, cx: 20, cy: 470},
  {id: 'l-low', d: 'M 440 660 L 310 660 L 220 750 L 70 750', len: 420, cx: 70, cy: 750},
  {id: 'r-top', d: 'M 1480 420 L 1630 420 L 1710 340 L 1860 340', len: 420, cx: 1860, cy: 340},
  {id: 'r-mid', d: 'M 1500 540 L 1690 540 L 1760 470 L 1900 470', len: 440, cx: 1900, cy: 470},
  {id: 'r-low', d: 'M 1480 660 L 1610 660 L 1700 750 L 1850 750', len: 420, cx: 1850, cy: 750},
] as const;

export const ChannelIntro: React.FC<ChannelIntroProps> = ({
  brandName,
  tagline,
  episodeTag,
  withAudio = true,
  fadeOut = true,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const {width, height, gridSpacing} = OPSSKILL_THEME.layout;

  // Background grid drift (GPU-friendly transform only, zero blur)
  const driftX = (frame * 0.5) % gridSpacing;
  const driftY = (frame * 0.25) % gridSpacing;

  // Horizontal emerald sweep line (frames 0-22)
  const sweepProgress = interpolate(frame, [0, 22], [0, 1], CLAMP);
  const sweepOpacity = interpolate(frame, [0, 8, 22, 34], [0, 1, 0.9, 0], CLAMP);

  // Circuit draw-on (frames 8-48)
  const traceProgress = interpolate(frame, [8, 46], [0, 1], CLAMP);
  const nodeOpacity = interpolate(frame, [34, 48], [0, 1], CLAMP);

  // Logo snap-in + single emerald pulse ring (frames 4-38)
  const logoSpring = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: {damping: 13, stiffness: 165},
  });
  const logoScale = interpolate(logoSpring, [0, 1], [0.68, 1], CLAMP);
  const logoOpacity = interpolate(frame, [4, 14], [0, 1], CLAMP);

  const ringProgress = interpolate(frame, [10, 38], [0, 1], CLAMP);
  const ringOpacity = interpolate(frame, [10, 16, 38], [0, 0.85, 0], CLAMP);

  // Headline masked slide-up + emerald rule (frames 14-48)
  const titleSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: {damping: 15, stiffness: 145},
  });
  const titleY = interpolate(titleSpring, [0, 1], [110, 0], CLAMP);
  const ruleProgress = interpolate(frame, [20, 46], [0, 1], CLAMP);

  // Tagline + optional episode tag (frames 32-78)
  const taglineOpacity = interpolate(frame, [32, 48], [0, 1], CLAMP);
  const taglineY = interpolate(frame, [32, 48], [18, 0], CLAMP);
  const epTagOpacity = interpolate(frame, [42, 56], [0, 1], CLAMP);

  // Subtle push-in + clean outro fade (frames 82-105)
  const cameraScale = interpolate(frame, [82, durationInFrames - 1], [1, 1.03], CLAMP);
  const outroOpacity = fadeOut
    ? interpolate(frame, [88, durationInFrames - 1], [1, 0], CLAMP)
    : 1;

  const hasTagline = tagline.trim().length > 0;
  const hasEpisodeTag = episodeTag.trim().length > 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: OPSSKILL_THEME.colors.background,
        overflow: 'hidden',
        opacity: outroOpacity,
      }}
    >
      {withAudio ? (
        <Audio src={staticFile('opsskill-ai/brand/sfx_channel_intro.wav')} volume={0.85} />
      ) : null}

      {/* Drifting 4% blueprint grid */}
      <svg
        aria-hidden="true"
        width={width + gridSpacing * 2}
        height={height + gridSpacing * 2}
        viewBox={`0 0 ${width + gridSpacing * 2} ${height + gridSpacing * 2}`}
        style={{
          position: 'absolute',
          left: -gridSpacing,
          top: -gridSpacing,
          transform: `translate(${driftX}px, ${driftY}px)`,
        }}
      >
        <defs>
          <pattern
            id="opsskill-intro-grid"
            width={gridSpacing}
            height={gridSpacing}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${gridSpacing} 0 L 0 0 0 ${gridSpacing}`}
              fill="none"
              stroke={OPSSKILL_THEME.colors.gridLine}
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect
          width={width + gridSpacing * 2}
          height={height + gridSpacing * 2}
          fill="url(#opsskill-intro-grid)"
        />
      </svg>

      {/* Symmetric circuit traces drawing outward */}
      <svg
        aria-hidden="true"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{position: 'absolute', inset: 0}}
      >
        <defs>
          <linearGradient
            id="opsskill-sweep-grad"
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="540"
            x2={String(width)}
            y2="540"
          >
            <stop offset="0%" stopColor={OPSSKILL_THEME.colors.emerald} stopOpacity="0" />
            <stop offset="50%" stopColor={OPSSKILL_THEME.colors.emeraldGlow} stopOpacity="0.9" />
            <stop offset="100%" stopColor={OPSSKILL_THEME.colors.emerald} stopOpacity="0" />
          </linearGradient>
        </defs>

        {CIRCUIT_TRACES.map((trace) => (
          <g key={trace.id}>
            <path
              d={trace.d}
              fill="none"
              stroke={OPSSKILL_THEME.colors.emerald}
              strokeOpacity={0.55}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={trace.len}
              strokeDashoffset={trace.len * (1 - traceProgress)}
            />
            <circle
              cx={trace.cx}
              cy={trace.cy}
              r={7}
              fill={OPSSKILL_THEME.colors.emeraldGlow}
              opacity={nodeOpacity}
            />
            <circle
              cx={trace.cx}
              cy={trace.cy}
              r={15}
              fill="none"
              stroke={OPSSKILL_THEME.colors.emerald}
              strokeWidth={2}
              opacity={nodeOpacity * 0.45}
            />
          </g>
        ))}

        {/* Initial horizontal emerald energy sweep */}
        <line
          x1={width / 2 - (width * 0.46) * sweepProgress}
          y1={540}
          x2={width / 2 + (width * 0.46) * sweepProgress}
          y2={540}
          stroke="url(#opsskill-sweep-grad)"
          strokeWidth={4}
          opacity={sweepOpacity}
        />
      </svg>

      {/* Main brand lockup */}
      <main
        aria-label={`${brandName} channel intro`}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${cameraScale})`,
        }}
      >
        {/* Logo + single-ring emerald pulse */}
        <div
          style={{
            position: 'relative',
            width: 196,
            height: 196,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 28,
          }}
        >
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              width: 168 + ringProgress * 150,
              height: 168 + ringProgress * 150,
              borderRadius: '50%',
              border: `4px solid ${OPSSKILL_THEME.colors.emeraldGlow}`,
              opacity: ringOpacity,
              pointerEvents: 'none',
            }}
          />
          <Img
            src={staticFile('opsskill-ai/brand/logo.png')}
            alt={`${brandName} logo`}
            style={{
              width: 168,
              height: 168,
              objectFit: 'contain',
              display: 'block',
              opacity: logoOpacity,
              transform: `scale(${logoScale})`,
            }}
          />
        </div>

        {/* Masked Space Grotesk headline */}
        <div style={{overflow: 'hidden', padding: '4px 12px'}}>
          <h1
            style={{
              margin: 0,
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 92,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: '0.08em',
              color: OPSSKILL_THEME.colors.textPrimary,
              textTransform: 'uppercase',
              transform: `translateY(${titleY}%)`,
            }}
          >
            {brandName}
          </h1>
        </div>

        {/* Emerald underline rule drawing left-to-right */}
        <div
          aria-hidden="true"
          style={{
            width: 680,
            height: 6,
            borderRadius: 999,
            backgroundColor: OPSSKILL_THEME.colors.emerald,
            marginTop: 18,
            marginBottom: 26,
            transformOrigin: 'left center',
            transform: `scaleX(${ruleProgress})`,
          }}
        />

        {/* Tagline */}
        {hasTagline ? (
          <p
            style={{
              margin: 0,
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: OPSSKILL_THEME.colors.textSecondary,
              textTransform: 'uppercase',
              opacity: taglineOpacity,
              transform: `translateY(${taglineY}px)`,
            }}
          >
            {tagline}
          </p>
        ) : null}

        {/* Optional episode pill badge */}
        {hasEpisodeTag ? (
          <div
            style={{
              marginTop: 26,
              padding: '10px 26px',
              borderRadius: 999,
              backgroundColor: OPSSKILL_THEME.colors.emeraldTint,
              border: `1.5px solid ${OPSSKILL_THEME.colors.emerald}`,
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.16em',
              color: OPSSKILL_THEME.colors.emeraldGlow,
              textTransform: 'uppercase',
              opacity: epTagOpacity,
            }}
          >
            {episodeTag}
          </div>
        ) : null}
      </main>
    </AbsoluteFill>
  );
};

const ChannelIntroScene: React.FC<ChannelIntroProps> = (props) => {
  validateChannelIntroProps(props);

  return (
    <ChannelIntro
      brandName={props.brandName}
      tagline={props.tagline}
      episodeTag={props.episodeTag}
      withAudio={props.withAudio ?? true}
      fadeOut={props.fadeOut ?? true}
    />
  );
};

export const ChannelIntroComposition: React.FC<ChannelIntroProps> = (props) => {
  return (
    <ErrorBoundary>
      <ChannelIntroScene {...props} />
    </ErrorBoundary>
  );
};
