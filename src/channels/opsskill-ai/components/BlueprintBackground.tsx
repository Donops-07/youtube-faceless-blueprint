import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {OPSSKILL_THEME} from '../theme';
import {OpsSkillBrandMark} from './BrandMark';

export const BlueprintBackground: React.FC = () => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {width, height, gridSpacing} = OPSSKILL_THEME.layout;

  // Subtle drifting 4% opacity blueprint grid (GPU-friendly transform only, zero blur)
  const driftX = (frame * 0.35) % gridSpacing;
  const driftY = (frame * 0.2) % gridSpacing;
  const progressPct = Math.max(0, Math.min(100, (frame / Math.max(1, durationInFrames - 1)) * 100));

  return (
    <AbsoluteFill
      aria-hidden="true"
      style={{
        backgroundColor: OPSSKILL_THEME.colors.background,
        overflow: 'hidden',
      }}
    >
      <svg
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
            id="opsskill-bp-grid"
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
          fill="url(#opsskill-bp-grid)"
        />
      </svg>

      {/* Permanent top-left OpsSkill AI logo watermark */}
      <div
        style={{
          position: 'absolute',
          left: 44,
          top: 26,
        }}
      >
        <OpsSkillBrandMark size={38} opacity={0.42} />
      </div>

      {/* Thin emerald bottom progress hairline */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 5,
          backgroundColor: 'rgba(249, 250, 251, 0.08)',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progressPct}%`,
            backgroundColor: OPSSKILL_THEME.colors.emerald,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
