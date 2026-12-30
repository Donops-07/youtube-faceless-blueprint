import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CLAMP, SPOTIFY_THEME} from '../theme';

interface SpotifyLogoProps {
  readonly size?: number;
  readonly startFrame?: number;
  readonly pulse?: boolean;
  readonly animateEntrance?: boolean;
}

export const SpotifyLogo: React.FC<SpotifyLogoProps> = ({
  size = 120,
  startFrame = 0,
  pulse = false,
  animateEntrance = true,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = Math.max(0, frame - startFrame);

  const scale = animateEntrance
    ? spring({frame: local, fps, config: {damping: 12, stiffness: 150}})
    : 1;

  const ring1 = pulse ? (local % 54) / 54 : 0;
  const ring2 = pulse ? ((local + 27) % 54) / 54 : 0;

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        transform: `scale(${scale})`,
      }}
    >
      {pulse ? (
        <svg
          width={size * 2}
          height={size * 2}
          viewBox="0 0 200 200"
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: -size * 0.5,
            top: -size * 0.5,
            pointerEvents: 'none',
          }}
        >
          <circle
            cx={100}
            cy={100}
            r={interpolate(ring1, [0, 1], [50, 94], CLAMP)}
            fill="none"
            stroke={SPOTIFY_THEME.colors.spotifyGreen}
            strokeWidth={3}
            strokeOpacity={interpolate(ring1, [0, 0.2, 1], [0, 0.55, 0], CLAMP)}
          />
          <circle
            cx={100}
            cy={100}
            r={interpolate(ring2, [0, 1], [50, 94], CLAMP)}
            fill="none"
            stroke={SPOTIFY_THEME.colors.ink}
            strokeWidth={2}
            strokeOpacity={interpolate(ring2, [0, 0.2, 1], [0, 0.28, 0], CLAMP)}
          />
        </svg>
      ) : null}

      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        aria-label="Spotify logo"
        style={{display: 'block'}}
      >
        <circle
          cx={50}
          cy={50}
          r={46}
          fill={SPOTIFY_THEME.colors.spotifyGreen}
          stroke={SPOTIFY_THEME.colors.ink}
          strokeWidth={4}
        />
        <path
          d="M23 36.5 C40 31.2 62 32.0 78.5 40.5"
          fill="none"
          stroke={SPOTIFY_THEME.colors.ink}
          strokeWidth={7.6}
          strokeLinecap="round"
        />
        <path
          d="M27.5 51.2 C42 46.8 60 47.4 73.5 54.6"
          fill="none"
          stroke={SPOTIFY_THEME.colors.ink}
          strokeWidth={6.3}
          strokeLinecap="round"
        />
        <path
          d="M31.5 64.8 C43.5 61.4 57.5 61.9 68.5 67.8"
          fill="none"
          stroke={SPOTIFY_THEME.colors.ink}
          strokeWidth={5.2}
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
