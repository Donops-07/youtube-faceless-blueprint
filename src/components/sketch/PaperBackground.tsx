import React from 'react';
import {AbsoluteFill} from 'remotion';
import {SKETCH_THEME} from '../../config/sketchTheme';

export const PaperBackground: React.FC = () => {
  const {width, height, dotGridSpacing, dotRadius} = SKETCH_THEME.layout;

  return (
    <AbsoluteFill
      aria-hidden="true"
      style={{
        backgroundColor: SKETCH_THEME.colors.paper,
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
            id="sketch-dot-grid"
            width={dotGridSpacing}
            height={dotGridSpacing}
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx={dotGridSpacing / 2}
              cy={dotGridSpacing / 2}
              r={dotRadius}
              fill={SKETCH_THEME.colors.dotGrid}
            />
          </pattern>
        </defs>
        <rect width={width} height={height} fill="url(#sketch-dot-grid)" />
      </svg>
    </AbsoluteFill>
  );
};
