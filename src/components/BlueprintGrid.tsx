import React from 'react';
import {AbsoluteFill} from 'remotion';
import {AIRPLANE_THEME, TABULAR_NUMS} from '../config/airplaneTheme';

export interface BlueprintGridProps {
  readonly showSafeMargins?: boolean;
  readonly actTag?: string;
  readonly episodeLabel?: string;
  readonly footerLabel?: string;
  readonly progress?: number; // 0..1
  readonly portrait?: boolean;
}

export const BlueprintGrid: React.FC<BlueprintGridProps> = ({
  showSafeMargins = false,
  actTag,
  episodeLabel,
  footerLabel,
  progress,
  portrait = false,
}) => {
  const {colors, fonts, layout} = AIRPLANE_THEME;
  const marginX = portrait ? layout.portrait.marginX : layout.landscape.marginX;
  const marginY = portrait ? layout.portrait.marginY : layout.landscape.marginY;
  const clampedProgress =
    typeof progress === 'number' && Number.isFinite(progress)
      ? Math.max(0, Math.min(1, progress))
      : undefined;

  return (
    <AbsoluteFill
      aria-hidden="true"
      style={{
        backgroundColor: colors.bg,
        overflow: 'hidden',
        // Pure CSS tiled blueprint grid (zero SVG nodes, fast on 8 GB RAM machines)
        backgroundImage: [
          `linear-gradient(to right, ${colors.gridMajor} 1px, transparent 1px)`,
          `linear-gradient(to bottom, ${colors.gridMajor} 1px, transparent 1px)`,
          `linear-gradient(to right, ${colors.gridMinor} 1px, transparent 1px)`,
          `linear-gradient(to bottom, ${colors.gridMinor} 1px, transparent 1px)`,
        ].join(', '),
        backgroundSize: '240px 240px, 240px 240px, 48px 48px, 48px 48px',
        backgroundPosition: '0 0, 0 0, 0 0, 0 0',
      }}
    >
      {/* Crisp corner blueprint registration ticks */}
      <div
        style={{
          position: 'absolute',
          inset: portrait ? 28 : 24,
          border: `1px solid rgba(56, 189, 248, 0.12)`,
          pointerEvents: 'none',
        }}
      />

      {showSafeMargins ? (
        <div
          style={{
            position: 'absolute',
            left: marginX,
            right: marginX,
            top: marginY,
            bottom: portrait ? layout.portrait.bottomCaptionSafe : marginY,
            border: '1px dashed rgba(56, 189, 248, 0.16)',
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {actTag || episodeLabel ? (
        <div
          style={{
            position: 'absolute',
            left: marginX,
            right: marginX,
            top: portrait ? 46 : 30,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          {actTag ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 14px',
                backgroundColor: colors.surface,
                border: `1px solid ${colors.border}`,
                borderRadius: 6,
                fontFamily: fonts.mono,
                fontSize: portrait ? 22 : 16,
                fontWeight: 700,
                letterSpacing: '0.12em',
                color: colors.cyan,
                textTransform: 'uppercase',
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 99,
                  backgroundColor: colors.cyan,
                }}
              />
              {actTag}
            </div>
          ) : (
            <div />
          )}

          {episodeLabel ? (
            <div
              style={{
                fontFamily: fonts.mono,
                fontSize: portrait ? 20 : 15,
                fontWeight: 500,
                letterSpacing: '0.09em',
                color: colors.muted,
                textTransform: 'uppercase',
                ...TABULAR_NUMS,
              }}
            >
              {episodeLabel}
            </div>
          ) : null}
        </div>
      ) : null}

      {footerLabel ? (
        <div
          style={{
            position: 'absolute',
            right: portrait ? 48 : marginX,
            bottom: portrait ? 48 : 24,
            fontFamily: fonts.mono,
            fontSize: portrait ? 18 : 14,
            fontWeight: 500,
            letterSpacing: '0.06em',
            color: 'rgba(148, 163, 184, 0.72)',
            backgroundColor: 'rgba(11, 17, 32, 0.88)',
            border: '1px solid rgba(148, 163, 184, 0.18)',
            borderRadius: 4,
            padding: '4px 10px',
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
            height: portrait ? 8 : 5,
            backgroundColor: 'rgba(56, 189, 248, 0.10)',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${(clampedProgress * 100).toFixed(3)}%`,
              backgroundColor: colors.cyan,
            }}
          />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
