import React from 'react';
import {Img, staticFile} from 'remotion';
import {SKETCH_THEME} from '../../../config/sketchTheme';
import {SKETCH_FONTS} from '../../../lib/sketchFonts';

interface DrawnLogicBrandMarkProps {
  readonly size?: number;
  readonly showWordmark?: boolean;
  readonly opacity?: number;
}

export const DrawnLogicBrandMark: React.FC<DrawnLogicBrandMarkProps> = ({
  size = 52,
  showWordmark = true,
  opacity = 1,
}) => {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: Math.round(size * 0.3),
        opacity,
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          overflow: 'hidden',
          border: `2.5px solid ${SKETCH_THEME.colors.ink}`,
          backgroundColor: SKETCH_THEME.colors.paper,
          flexShrink: 0,
        }}
      >
        <Img
          src={staticFile('drawn-logic/brand/logo.jpg')}
          alt="Drawn Logic logo"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      </div>
      {showWordmark ? (
        <span
          style={{
            fontFamily: SKETCH_FONTS.headline,
            fontSize: Math.max(26, Math.round(size * 0.78)),
            fontWeight: 700,
            letterSpacing: '0.03em',
            color: SKETCH_THEME.colors.ink,
            lineHeight: 1,
          }}
        >
          DRAWN LOGIC
        </span>
      ) : null}
    </div>
  );
};
