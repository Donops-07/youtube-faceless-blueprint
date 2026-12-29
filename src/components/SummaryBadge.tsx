import React from 'react';
import {THEME} from '../config/theme';

interface SummaryBadgeProps {
  readonly text: string;
  readonly opacity: number;
  readonly scale: number;
  readonly translateY: number;
  readonly pulse: number;
}

export const SummaryBadge: React.FC<SummaryBadgeProps> = ({
  text,
  opacity,
  scale,
  translateY,
  pulse,
}) => {
  return (
    <footer
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: THEME.layout.badgeCenterY - 40,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        role="status"
        style={{
          opacity,
          transform: `translateY(${translateY}px) scale(${scale})`,
          transformOrigin: 'center center',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 18,
          padding: '20px 40px',
          borderRadius: 999,
          backgroundColor: THEME.colors.surfaceGlass,
          border: `2px solid ${THEME.colors.emeraldAccent}`,
          boxShadow: `0 0 36px ${THEME.colors.emeraldGlow}, inset 0 1px 0 rgba(248, 250, 252, 0.16)`,
          backdropFilter: 'blur(16px)',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 14,
            height: 14,
            borderRadius: '50%',
            backgroundColor: THEME.colors.emeraldAccent,
            boxShadow: `0 0 ${10 + pulse * 14}px ${THEME.colors.emeraldAccent}`,
            opacity: 0.72 + pulse * 0.28,
          }}
        />
        <span
          style={{
            fontFamily: THEME.fonts.mono,
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: THEME.colors.emeraldAccent,
          }}
        >
          {text}
        </span>
      </div>
    </footer>
  );
};
