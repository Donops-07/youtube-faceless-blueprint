import React from 'react';
import {THEME} from '../config/theme';
import {formatUsdFromCents} from '../lib/animation';

interface HeroCounterProps {
  readonly title: string;
  readonly currentCents: number;
  readonly headerOpacity: number;
  readonly headerTranslateY: number;
  readonly headerScale: number;
  readonly counterOpacity: number;
  readonly counterScale: number;
  readonly counterY: number;
}

export const HeroCounter: React.FC<HeroCounterProps> = ({
  title,
  currentCents,
  headerOpacity,
  headerTranslateY,
  headerScale,
  counterOpacity,
  counterScale,
  counterY,
}) => {
  return (
    <section
      aria-label="Opening headline and amount counter"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <header
        style={{
          opacity: headerOpacity,
          transform: `translateY(${headerTranslateY}px) scale(${headerScale})`,
          transformOrigin: 'center center',
          textAlign: 'center',
        }}
      >
        <p
          style={{
            margin: '0 0 18px 0',
            fontFamily: THEME.fonts.mono,
            fontSize: 20,
            letterSpacing: '0.28em',
            color: THEME.colors.primaryAccent,
            textTransform: 'uppercase',
          }}
        >
          PAYMENT SETTLEMENT BREAKDOWN
        </p>
        <h1
          style={{
            margin: 0,
            fontFamily: THEME.fonts.sans,
            fontSize: 78,
            fontWeight: 700,
            letterSpacing: '0.03em',
            color: THEME.colors.textPrimary,
            lineHeight: 1.08,
          }}
        >
          {title}
        </h1>
      </header>

      <div
        aria-live="off"
        style={{
          marginTop: 42,
          opacity: counterOpacity,
          transform: `translateY(${counterY}px) scale(${counterScale})`,
          transformOrigin: 'center center',
          fontFamily: THEME.fonts.sans,
          fontSize: 168,
          fontWeight: 700,
          letterSpacing: '-0.02em',
          fontVariantNumeric: 'tabular-nums',
          color: THEME.colors.goldAccent,
          textShadow: `0 0 42px ${THEME.colors.goldGlow}`,
          lineHeight: 1,
        }}
      >
        {formatUsdFromCents(currentCents)}
      </div>
    </section>
  );
};
