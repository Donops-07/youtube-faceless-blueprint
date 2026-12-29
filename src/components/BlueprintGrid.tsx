import React from 'react';
import {AbsoluteFill} from 'remotion';
import {THEME} from '../config/theme';

export const BlueprintGrid: React.FC = () => {
  const {width, height} = THEME.layout;
  const {cellSizePx, majorEveryCells} = THEME.grid;
  const majorSize = cellSizePx * majorEveryCells;

  return (
    <AbsoluteFill
      aria-hidden="true"
      style={{
        backgroundColor: THEME.colors.background,
        overflow: 'hidden',
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{position: 'absolute', inset: 0}}
      >
        <defs>
          <pattern
            id="blueprint-minor-grid"
            width={cellSizePx}
            height={cellSizePx}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${cellSizePx} 0 L 0 0 0 ${cellSizePx}`}
              fill="none"
              stroke={THEME.colors.gridLine}
              strokeWidth={1}
            />
          </pattern>
          <pattern
            id="blueprint-major-grid"
            width={majorSize}
            height={majorSize}
            patternUnits="userSpaceOnUse"
          >
            <rect width={majorSize} height={majorSize} fill="url(#blueprint-minor-grid)" />
            <path
              d={`M ${majorSize} 0 L 0 0 0 ${majorSize}`}
              fill="none"
              stroke={THEME.colors.gridAccentLine}
              strokeWidth={1.5}
            />
          </pattern>
          <radialGradient id="blueprint-vignette" cx="50%" cy="46%" r="65%">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.08)" />
            <stop offset="55%" stopColor="rgba(11, 17, 32, 0)" />
            <stop offset="100%" stopColor="rgba(2, 6, 23, 0.55)" />
          </radialGradient>
        </defs>
        <rect width={width} height={height} fill="url(#blueprint-major-grid)" />
        <rect width={width} height={height} fill="url(#blueprint-vignette)" />
      </svg>
    </AbsoluteFill>
  );
};
