import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {INK_SHADOW_SM, SPOTIFY_THEME} from '../theme';

interface PaperCanvasProps {
  readonly sceneBadge?: string;
}

export const PaperCanvas: React.FC<PaperCanvasProps> = ({sceneBadge}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {width, height, dotGridSpacing} = SPOTIFY_THEME.layout;
  const progressPct = Math.max(0, Math.min(100, (frame / Math.max(1, durationInFrames - 1)) * 100));

  return (
    <AbsoluteFill
      aria-hidden="true"
      style={{
        backgroundColor: SPOTIFY_THEME.colors.paper,
        overflow: 'hidden',
      }}
    >
      {/* Lightweight 6% #18181B dot-grid SVG pattern (zero noise filters) */}
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{position: 'absolute', inset: 0}}
      >
        <defs>
          <pattern
            id="dl-paper-dot-grid"
            width={dotGridSpacing}
            height={dotGridSpacing}
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx={dotGridSpacing / 2}
              cy={dotGridSpacing / 2}
              r={1.4}
              fill={SPOTIFY_THEME.colors.dotGrid}
            />
          </pattern>
        </defs>
        <rect width={width} height={height} fill="url(#dl-paper-dot-grid)" />
      </svg>

      {/* Subtle sketchbook binding rule */}
      <div
        style={{
          position: 'absolute',
          inset: 16,
          border: '1.5px solid rgba(24, 24, 27, 0.10)',
          borderRadius: 6,
          pointerEvents: 'none',
        }}
      />

      {/* Top-left Drawn Logic paper stamp badge */}
      <div
        style={{
          position: 'absolute',
          left: 44,
          top: 26,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '6px 18px 6px 8px',
          borderRadius: 999,
          backgroundColor: SPOTIFY_THEME.colors.paperCard,
          border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
          boxShadow: INK_SHADOW_SM,
        }}
      >
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: '50%',
            overflow: 'hidden',
            border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
            flexShrink: 0,
          }}
        >
          <Img
            src={staticFile('drawn-logic/brand/logo.jpg')}
            alt="Drawn Logic"
            style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
          />
        </div>
        <span
          style={{
            fontFamily: SPOTIFY_THEME.fonts.display,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: '0.07em',
            color: SPOTIFY_THEME.colors.ink,
          }}
        >
          DRAWN LOGIC
        </span>
      </div>

      {/* Top-right Scene pill badge */}
      {sceneBadge ? (
        <div
          style={{
            position: 'absolute',
            right: 44,
            top: 26,
            padding: '7px 20px',
            borderRadius: 999,
            backgroundColor: SPOTIFY_THEME.colors.paperCard,
            border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
            boxShadow: INK_SHADOW_SM,
            fontFamily: SPOTIFY_THEME.fonts.mono,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: '0.05em',
            color: SPOTIFY_THEME.colors.forestGreen,
          }}
        >
          {sceneBadge}
        </div>
      ) : null}

      {/* Crisp bottom Spotify Green progress bar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 6,
          backgroundColor: 'rgba(24, 24, 27, 0.12)',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progressPct}%`,
            backgroundColor: SPOTIFY_THEME.colors.spotifyGreen,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
