import React from 'react';
import {SKETCH_THEME} from '../../config/sketchTheme';
import type {BoilSeed} from '../../lib/drawnLogicAnimation';
import {SKETCH_FONTS} from '../../lib/sketchFonts';
import {SketchAnnotation} from './SketchAnnotation';

interface SketchStampBadgeProps {
  readonly text: string;
  readonly boilSeed: BoilSeed;
  readonly boxProgress: number;
  readonly highlightProgress: number;
  readonly textOpacity: number;
  readonly scale: number;
}

export const SketchStampBadge: React.FC<SketchStampBadgeProps> = ({
  text,
  boilSeed,
  boxProgress,
  highlightProgress,
  textOpacity,
  scale,
}) => {
  const {width, height, stampBadge} = SKETCH_THEME.layout;

  if (boxProgress <= 0.001 && highlightProgress <= 0.001 && textOpacity <= 0.001) {
    return null;
  }

  return (
    <footer
      aria-label="Sketchbook studio readiness stamp"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        transform: `scale(${scale})`,
        transformOrigin: `960px ${stampBadge.y + stampBadge.height / 2}px`,
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Hand-drawn forest green stamp frame with amber highlighter swipe"
        style={{position: 'absolute', inset: 0}}
      >
        {/* Amber highlighter swipe strictly underneath text */}
        <SketchAnnotation
          id="stamp-highlight"
          variant="highlight"
          x={stampBadge.x + 56}
          y={stampBadge.y + 26}
          width={stampBadge.width - 112}
          height={52}
          color={SKETCH_THEME.colors.amber}
          opacity={SKETCH_THEME.colors.amberHighlightOpacity}
          progress={highlightProgress}
          boilSeed={boilSeed}
          strokeWidth={52}
        />

        {/* Hand-sketched forest green stamp border */}
        <SketchAnnotation
          id="stamp-border"
          variant="box"
          x={stampBadge.x}
          y={stampBadge.y}
          width={stampBadge.width}
          height={stampBadge.height}
          color={SKETCH_THEME.colors.green}
          progress={boxProgress}
          boilSeed={boilSeed}
          strokeWidth={4}
        />
      </svg>

      <div
        role="status"
        style={{
          position: 'absolute',
          left: stampBadge.x,
          top: stampBadge.y,
          width: stampBadge.width,
          height: stampBadge.height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: textOpacity,
        }}
      >
        <span
          style={{
            fontFamily: SKETCH_FONTS.hand,
            fontSize: 40,
            fontWeight: 400,
            letterSpacing: '0.07em',
            color: SKETCH_THEME.colors.green,
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          {text}
        </span>
      </div>
    </footer>
  );
};
