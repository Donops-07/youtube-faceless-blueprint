import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../../config/drawnAirplaneTheme';
import {DRAWN_LOGIC_BRAND} from '../../config/drawnLogicBrand';
import {SKETCH_THEME} from '../../config/sketchTheme';
import type {BoilSeed} from '../../lib/drawnLogicAnimation';
import {SketchAnnotation} from './SketchAnnotation';

export interface PaperBackgroundProps {
  readonly actTag?: string;
  readonly episodeLabel?: string;
  readonly footerLabel?: string;
  readonly progress?: number; // 0..1
  readonly portrait?: boolean;
  readonly boilSeed?: BoilSeed;
  readonly showBrandLogo?: boolean;
}

export const PaperBackground: React.FC<PaperBackgroundProps> = ({
  actTag,
  episodeLabel,
  footerLabel,
  progress,
  portrait = false,
  boilSeed = 1,
  showBrandLogo = false,
}) => {
  const {dotGridSpacing} = SKETCH_THEME.layout;
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const marginX = portrait ? 56 : 84;
  const clampedProgress =
    typeof progress === 'number' && Number.isFinite(progress)
      ? Math.max(0, Math.min(1, progress))
      : undefined;

  const dotRadius = 1.6;
  const dotTileCenter = dotGridSpacing / 2;
  const dotGridTile = `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${dotGridSpacing}' height='${dotGridSpacing}'><circle cx='${dotTileCenter}' cy='${dotTileCenter}' r='${dotRadius}' fill='${colors.dotGrid}'/></svg>`
  )}")`;

  return (
    <AbsoluteFill
      aria-hidden="true"
      style={{
        backgroundColor: colors.paper,
        overflow: 'hidden',
        // Cached SVG dot-grid tile (identical look, much faster in software Skia than radial-gradient)
        backgroundImage: dotGridTile,
        backgroundSize: `${dotGridSpacing}px ${dotGridSpacing}px`,
        backgroundPosition: '0px 0px',
      }}
    >
      {/* Subtle sketchbook margin rule along left edge */}
      <div
        style={{
          position: 'absolute',
          left: portrait ? 32 : 44,
          top: 0,
          bottom: 0,
          width: 2,
          backgroundColor: 'rgba(220, 38, 38, 0.14)',
          pointerEvents: 'none',
        }}
      />

      {/* Light top sketchbook binding edge */}
      <div
        style={{
          position: 'absolute',
          inset: portrait ? 18 : 16,
          border: '1.5px solid rgba(31, 35, 40, 0.10)',
          borderRadius: 4,
          pointerEvents: 'none',
        }}
      />

      {actTag || episodeLabel || showBrandLogo ? (
        <div
          style={{
            position: 'absolute',
            left: marginX,
            right: marginX,
            top: portrait ? 42 : 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          {actTag ? (
            <div style={{position: 'relative', display: 'inline-block', padding: '0 8px 6px'}}>
              <svg
                width={portrait ? 380 : 390}
                height={18}
                viewBox={`0 0 ${portrait ? 380 : 390} 18`}
                style={{position: 'absolute', left: 0, bottom: -2, overflow: 'visible'}}
              >
                <SketchAnnotation
                  id={`paper-act-ul-${actTag}`}
                  variant="underline"
                  x={2}
                  y={0}
                  width={Math.min(portrait ? 360 : 360, actTag.length * 14 + 28)}
                  height={14}
                  color={colors.amber}
                  opacity={0.42}
                  progress={1}
                  boilSeed={boilSeed}
                  strokeWidth={14}
                />
              </svg>
              <span
                style={{
                  position: 'relative',
                  fontFamily: fonts.hand,
                  fontSize: portrait ? 30 : 28,
                  letterSpacing: '0.08em',
                  color: colors.ink,
                  textTransform: 'uppercase',
                }}
              >
                {actTag}
              </span>
            </div>
          ) : (
            <div />
          )}

          {episodeLabel || showBrandLogo ? (
            <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
              {episodeLabel ? (
                <div
                  style={{
                    fontFamily: fonts.hand,
                    fontSize: portrait ? 24 : 22,
                    letterSpacing: '0.08em',
                    color: colors.inkMuted,
                    textTransform: 'uppercase',
                    ...TABULAR_NUMS,
                  }}
                >
                  {episodeLabel}
                </div>
              ) : null}
              {showBrandLogo ? (
                <Img
                  src={staticFile(DRAWN_LOGIC_BRAND.logoFile)}
                  style={{
                    width: portrait ? 48 : 42,
                    height: portrait ? 48 : 42,
                    borderRadius: '50%',
                    border: `2px solid ${colors.ink}`,
                    objectFit: 'cover',
                    backgroundColor: colors.cardBg,
                  }}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {footerLabel ? (
        <div
          style={{
            position: 'absolute',
            right: portrait ? 40 : marginX,
            bottom: portrait ? 40 : 22,
            fontFamily: fonts.hand,
            fontSize: portrait ? 22 : 20,
            letterSpacing: '0.04em',
            color: colors.inkMuted,
            backgroundColor: 'rgba(246, 241, 231, 0.90)',
            border: '1.5px dashed rgba(31, 35, 40, 0.25)',
            borderRadius: 6,
            padding: '2px 12px',
            pointerEvents: 'none',
          }}
        >
          {footerLabel}
        </div>
      ) : null}

      {typeof clampedProgress === 'number' ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: portrait ? 8 : 6,
            backgroundColor: 'rgba(31, 35, 40, 0.10)',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${(clampedProgress * 100).toFixed(3)}%`,
              backgroundColor: colors.ink,
            }}
          />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
