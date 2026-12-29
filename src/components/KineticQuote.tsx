import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME} from '../config/drawnAirplaneTheme';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughLinePaths, buildRoughRectPaths, evolveRoughStroke} from '../lib/roughPaths';
import {SketchAnnotation} from './sketch/SketchAnnotation';

export interface KineticQuoteProps {
  readonly variant: 'myth-buster' | 'takeaway' | 'teaser' | 'short-cta';
  readonly kicker?: string;
  readonly headline: string;
  readonly strikeProgress?: number;
  readonly revealText?: string;
  readonly revealProgress?: number;
  readonly subtext?: string;
  readonly portrait?: boolean;
  readonly boilSeed?: BoilSeed;
  readonly style?: React.CSSProperties;
}

export const KineticQuote: React.FC<KineticQuoteProps> = ({
  variant,
  kicker,
  headline,
  strikeProgress = 0,
  revealText,
  revealProgress = 1,
  subtext,
  portrait = false,
  boilSeed = 1,
  style,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const strike = Math.max(0, Math.min(1, strikeProgress));
  const reveal = Math.max(0, Math.min(1, revealProgress));

  const borderColor =
    variant === 'myth-buster'
      ? strike > 0.5
        ? colors.ink
        : colors.red
      : variant === 'teaser'
        ? colors.orangePen
        : colors.green;

  const kickerColor =
    variant === 'teaser'
      ? colors.orangePen
      : variant === 'takeaway' || variant === 'short-cta'
        ? colors.green
        : colors.red;

  const cardW = portrait ? 920 : 1380;
  const cardH = portrait ? 520 : 420;

  const sketches = useMemo(() => {
    const border = buildBoilVariants((seed) =>
      buildRoughRectPaths({
        id: `kq-border-${variant}-${portrait ? 'p' : 'l'}`,
        x: 6,
        y: 6,
        width: cardW - 12,
        height: cardH - 12,
        stroke: borderColor,
        strokeWidth: 3.8,
        roughness: 1.4,
        bowing: 1.15,
        seed,
      })
    );
    const slash = buildBoilVariants((seed) =>
      buildRoughLinePaths({
        id: `kq-slash-${portrait ? 'p' : 'l'}`,
        x1: -24,
        y1: 58,
        x2: 684,
        y2: 34,
        stroke: colors.red,
        strokeWidth: 9,
        roughness: 1.3,
        bowing: 1.0,
        seed,
      })
    );
    return {border, slash};
  }, [variant, portrait, cardW, cardH, borderColor, colors.red]);

  return (
    <div
      style={{
        position: 'relative',
        backgroundColor: colors.cardBg,
        borderRadius: 6,
        padding: portrait ? '46px 38px' : '50px 64px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: portrait ? 22 : 24,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${cardW} ${cardH}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        {sketches.border[boilSeed].strokePaths.map((p) => (
          <path key={p.key} d={p.d} fill="none" stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" />
        ))}
      </svg>

      {kicker ? (
        <span
          style={{
            position: 'relative',
            fontFamily: fonts.hand,
            fontSize: portrait ? 24 : 24,
            letterSpacing: '0.1em',
            color: kickerColor,
            textTransform: 'uppercase',
            border: `2.5px solid ${kickerColor}`,
            borderRadius: 6,
            padding: '4px 16px',
            backgroundColor: colors.paper,
            transform: 'rotate(-1.5deg)',
          }}
        >
          {kicker}
        </span>
      ) : null}

      <div style={{position: 'relative', display: 'inline-block', padding: '0 14px'}}>
        <span
          style={{
            fontFamily: fonts.headline,
            fontSize: portrait ? 74 : variant === 'myth-buster' ? 92 : 76,
            fontWeight: 700,
            lineHeight: 1.05,
            color: variant === 'myth-buster' && strike > 0.25 ? colors.inkMuted : colors.ink,
          }}
        >
          {headline}
        </span>

        {variant === 'myth-buster' && strike > 0.01 ? (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 660 96"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible'}}
          >
            {sketches.slash[boilSeed].map((p) => {
              const ev = evolveRoughStroke(p.d, strike);
              if (!ev.visible) return null;
              return (
                <path
                  key={p.key}
                  d={p.d}
                  fill="none"
                  stroke={p.stroke}
                  strokeWidth={p.strokeWidth}
                  strokeDasharray={ev.strokeDasharray}
                  strokeDashoffset={ev.strokeDashoffset}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        ) : null}
      </div>

      {revealText ? (
        <div
          style={{
            position: 'relative',
            display: 'inline-block',
            opacity: reveal,
            transform: `translateY(${((1 - reveal) * 16).toFixed(2)}px)`,
            padding: '6px 26px',
          }}
        >
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 700 84"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{position: 'absolute', inset: 0, overflow: 'visible'}}
          >
            <SketchAnnotation
              id={`kq-hl-${variant}`}
              variant="highlight"
              x={6}
              y={10}
              width={688}
              height={64}
              color={variant === 'takeaway' || variant === 'short-cta' ? colors.green : colors.amber}
              opacity={variant === 'takeaway' || variant === 'short-cta' ? 0.22 : 0.4}
              progress={reveal}
              boilSeed={boilSeed}
              strokeWidth={64}
            />
          </svg>
          <span
            style={{
              position: 'relative',
              fontFamily: fonts.number,
              fontSize: portrait ? 58 : 76,
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: '-0.02em',
              color: variant === 'teaser' ? colors.orangePen : colors.ink,
            }}
          >
            {revealText}
          </span>
        </div>
      ) : null}

      {subtext ? (
        <div
          style={{
            position: 'relative',
            opacity: reveal,
            fontFamily: fonts.hand,
            fontSize: portrait ? 29 : 31,
            lineHeight: 1.32,
            color: colors.inkMuted,
            maxWidth: portrait ? 780 : 1080,
          }}
        >
          {subtext}
        </div>
      ) : null}
    </div>
  );
};
