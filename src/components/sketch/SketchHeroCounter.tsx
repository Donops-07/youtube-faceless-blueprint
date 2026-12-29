import React from 'react';
import {SKETCH_THEME} from '../../config/sketchTheme';
import {formatUsdFromCents} from '../../lib/animation';
import type {BoilSeed} from '../../lib/drawnLogicAnimation';
import {SKETCH_FONTS} from '../../lib/sketchFonts';
import {SketchAnnotation} from './SketchAnnotation';

interface SketchHeroCounterProps {
  readonly eyebrow: string;
  readonly title: string;
  readonly currentCents: number;
  readonly boilSeed: BoilSeed;
  readonly eyebrowOpacity: number;
  readonly eyebrowUnderlineProgress: number;
  readonly headlineOpacity: number;
  readonly headlineTranslateY: number;
  readonly headlineScale: number;
  readonly heroBoxProgress: number;
  readonly heroCounterOpacity: number;
  readonly heroCounterY: number;
  readonly heroHighlightProgress: number;
  readonly heroCircleProgress: number;
}

export const SketchHeroCounter: React.FC<SketchHeroCounterProps> = ({
  eyebrow,
  title,
  currentCents,
  boilSeed,
  eyebrowOpacity,
  eyebrowUnderlineProgress,
  headlineOpacity,
  headlineTranslateY,
  headlineScale,
  heroBoxProgress,
  heroCounterOpacity,
  heroCounterY,
  heroHighlightProgress,
  heroCircleProgress,
}) => {
  const {width, height, heroBox} = SKETCH_THEME.layout;

  return (
    <section
      aria-label="Hand-drawn opening headline and dollar roll"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
      }}
    >
      {/* Persistent header that glides smoothly up during Beat 2 */}
      <header
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 175,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `translateY(${headlineTranslateY}px) scale(${headlineScale})`,
          transformOrigin: 'center top',
        }}
      >
        <div
          style={{
            position: 'relative',
            display: 'inline-flex',
            flexDirection: 'column',
            alignItems: 'center',
            opacity: eyebrowOpacity,
            padding: '0 24px 8px 24px',
          }}
        >
          <svg
            width={560}
            height={28}
            viewBox="0 0 560 28"
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '50%',
              bottom: -2,
              transform: 'translateX(-50%)',
              overflow: 'visible',
            }}
          >
            <SketchAnnotation
              id="eyebrow-underline"
              variant="underline"
              x={16}
              y={4}
              width={528}
              height={16}
              color={SKETCH_THEME.colors.amber}
              opacity={SKETCH_THEME.colors.amberHighlightOpacity}
              progress={eyebrowUnderlineProgress}
              boilSeed={boilSeed}
              strokeWidth={16}
            />
          </svg>
          <p
            style={{
              position: 'relative',
              margin: 0,
              fontFamily: SKETCH_FONTS.hand,
              fontSize: 32,
              letterSpacing: '0.16em',
              color: SKETCH_THEME.colors.ink,
              textTransform: 'uppercase',
            }}
          >
            {eyebrow}
          </p>
        </div>

        <h1
          style={{
            margin: '16px 0 0 0',
            opacity: headlineOpacity,
            fontFamily: SKETCH_FONTS.headline,
            fontSize: 94,
            fontWeight: 700,
            letterSpacing: '0.02em',
            color: SKETCH_THEME.colors.ink,
            lineHeight: 1.04,
            textAlign: 'center',
          }}
        >
          {title}
        </h1>
      </header>

      {/* Hero counter stage: rough box + amber highlight + rough ink circle + dark tabular counter */}
      {heroCounterOpacity > 0.001 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: heroCounterOpacity,
            transform: `translateY(${heroCounterY}px)`,
          }}
        >
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Hand-sketched frame and amber highlighter behind hero dollar amount"
            style={{position: 'absolute', inset: 0}}
          >
            {/* 1. Amber highlighter sits strictly behind text and ink strokes */}
            <SketchAnnotation
              id="hero-highlight"
              variant="highlight"
              x={heroBox.x + 120}
              y={heroBox.y + 84}
              width={heroBox.width - 240}
              height={74}
              color={SKETCH_THEME.colors.amber}
              opacity={SKETCH_THEME.colors.amberHighlightOpacity}
              progress={heroHighlightProgress}
              boilSeed={boilSeed}
              strokeWidth={74}
            />

            {/* 2. Hand-drawn rough ink box around counter */}
            <SketchAnnotation
              id="hero-box"
              variant="box"
              x={heroBox.x}
              y={heroBox.y}
              width={heroBox.width}
              height={heroBox.height}
              color={SKETCH_THEME.colors.ink}
              progress={heroBoxProgress}
              boilSeed={boilSeed}
              strokeWidth={4}
            />

            {/* 3. Rough ink circle drawing around $100.00 */}
            <SketchAnnotation
              id="hero-circle"
              variant="circle"
              x={heroBox.x + 92}
              y={heroBox.y + 28}
              width={heroBox.width - 184}
              height={heroBox.height - 56}
              color={SKETCH_THEME.colors.ink}
              progress={heroCircleProgress}
              boilSeed={boilSeed}
              strokeWidth={3.5}
            />
          </svg>

          {/* 4. Crisp dark-ink counter strictly on top of highlight */}
          <div
            aria-live="off"
            style={{
              position: 'absolute',
              left: heroBox.x,
              top: heroBox.y,
              width: heroBox.width,
              height: heroBox.height,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: SKETCH_FONTS.number,
              fontSize: 126,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
              color: SKETCH_THEME.colors.ink,
              lineHeight: 1,
            }}
          >
            {formatUsdFromCents(currentCents)}
          </div>
        </div>
      ) : null}
    </section>
  );
};
