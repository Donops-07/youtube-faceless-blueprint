import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME} from '../config/drawnAirplaneTheme';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {getFillSweepClipPath, stageProgress} from '../lib/drawEngine';
import {buildBoilVariants, buildRoughLinePaths, buildRoughRectPaths} from '../lib/roughPaths';
import {SketchAnnotation} from './sketch/SketchAnnotation';
import {SketchPathGroup} from './sketch/SketchPathGroup';
import {SketchText} from './sketch/SketchText';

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
  readonly drawProgress?: number; // 0..1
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
  drawProgress = 1,
  style,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const strike = Math.max(0, Math.min(1, strikeProgress));
  const reveal = Math.max(0, Math.min(1, revealProgress));
  const dp = Math.max(0, Math.min(1, drawProgress));

  const borderP = stageProgress(dp, 0, 0.48);
  const bgSweepP = stageProgress(dp, 0.22, 0.56);
  const kickerP = stageProgress(dp, 0.3, 0.62);
  const headlineP = stageProgress(dp, 0.4, 0.84);
  const revealTextP = stageProgress(reveal, 0.1, 0.9);
  const subtextP = stageProgress(reveal, 0.35, 1.0);

  const bgClip = getFillSweepClipPath(bgSweepP, 'diag');
  const kickerClip = getFillSweepClipPath(kickerP, 'ltr');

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
      {bgSweepP > 0.001 ? (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 6,
            backgroundColor: colors.cardBg,
            borderRadius: 4,
            pointerEvents: 'none',
            ...(bgClip ? {clipPath: bgClip} : {}),
          }}
        />
      ) : null}

      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${cardW} ${cardH}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        <SketchPathGroup
          strokePaths={sketches.border[boilSeed].strokePaths}
          progress={borderP}
        />
      </svg>

      {kicker ? (
        <span
          style={{
            position: 'relative',
            fontFamily: fonts.hand,
            fontSize: 24,
            letterSpacing: '0.1em',
            color: kickerColor,
            textTransform: 'uppercase',
            border: `2.5px solid ${kickerColor}`,
            borderRadius: 6,
            padding: '4px 16px',
            backgroundColor: colors.paper,
            transform: 'rotate(-1.5deg)',
            visibility: kickerP <= 0.001 ? 'hidden' : 'visible',
            ...(kickerClip ? {clipPath: kickerClip} : {}),
          }}
        >
          <SketchText as="span" progress={stageProgress(kickerP, 0.25, 1.0)} style={{display: 'inline-block'}}>
            {kicker}
          </SketchText>
        </span>
      ) : null}

      <div style={{position: 'relative', display: 'inline-block', padding: '0 14px'}}>
        <SketchText
          as="span"
          progress={headlineP}
          style={{
            display: 'inline-block',
            fontFamily: fonts.headline,
            fontSize: portrait ? 74 : variant === 'myth-buster' ? 92 : 76,
            fontWeight: 700,
            lineHeight: 1.05,
            color: variant === 'myth-buster' && strike > 0.25 ? colors.inkMuted : colors.ink,
          }}
        >
          {headline}
        </SketchText>

        {variant === 'myth-buster' && strike > 0.01 ? (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 660 96"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible'}}
          >
            <SketchPathGroup strokePaths={sketches.slash[boilSeed]} progress={strike} />
          </svg>
        ) : null}
      </div>

      {revealText ? (
        <div
          style={{
            position: 'relative',
            display: 'inline-block',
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
          <SketchText
            as="span"
            progress={revealTextP}
            style={{
              position: 'relative',
              display: 'inline-block',
              fontFamily: fonts.number,
              fontSize: portrait ? 58 : 76,
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: '-0.02em',
              color: variant === 'teaser' ? colors.orangePen : colors.ink,
            }}
          >
            {revealText}
          </SketchText>
        </div>
      ) : null}

      {subtext ? (
        <SketchText
          progress={subtextP}
          style={{
            position: 'relative',
            fontFamily: fonts.hand,
            fontSize: portrait ? 29 : 31,
            lineHeight: 1.32,
            color: colors.inkMuted,
            maxWidth: portrait ? 780 : 1080,
          }}
        >
          {subtext}
        </SketchText>
      ) : null}
    </div>
  );
};
