import React from 'react';
import {interpolate, spring} from 'remotion';
import {CLAMP, DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';

export type KeywordArtifactIcon =
  | 'fuel'
  | 'calculator'
  | 'hourglass'
  | 'leak'
  | 'padlock'
  | 'warning'
  | 'star'
  | 'checkout';

export interface KeywordArtifactPopProps {
  readonly frame: number;
  readonly triggerFrame: number;
  readonly durationInFrames?: number;
  readonly fps: number;
  readonly icon: KeywordArtifactIcon;
  readonly label: string;
  readonly subtitle: string;
  readonly accentColor: string;
  readonly bgTint: string;
}

const MiniSketchIcon: React.FC<{readonly icon: KeywordArtifactIcon; readonly color: string}> = ({icon, color}) => {
  const {colors} = DRAWN_AIRPLANE_THEME;
  return (
    <svg width={44} height={44} viewBox="0 0 48 48" aria-hidden="true" style={{flexShrink: 0}}>
      {icon === 'fuel' ? (
        <g stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <rect x={10} y={10} width={22} height={30} rx={3} fill="#FEE2E2" />
          <rect x={14} y={15} width={14} height={9} rx={2} fill="#FFFFFF" />
          <path d="M 32 16 L 38 19 L 38 34 C 38 38 32 38 32 34" />
          <line x1={6} y1={40} x2={36} y2={40} />
        </g>
      ) : icon === 'calculator' ? (
        <g stroke={colors.ink} strokeWidth={2.6} strokeLinejoin="round" fill="none">
          <rect x={9} y={6} width={30} height={36} rx={4} fill="#FEF3C7" />
          <rect x={14} y={11} width={20} height={9} rx={2} fill="#FFFFFF" />
          {[15, 24, 33].map((cx) =>
            [26, 34].map((cy) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={2} fill={colors.ink} />)
          )}
        </g>
      ) : icon === 'hourglass' ? (
        <g stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <line x1={12} y1={8} x2={36} y2={8} />
          <line x1={12} y1={40} x2={36} y2={40} />
          <path d="M 14 8 L 24 24 L 14 40" />
          <path d="M 34 8 L 24 24 L 34 40" />
          <polygon points="18,38 30,38 24,29" fill="#FCA5A5" stroke="none" />
        </g>
      ) : icon === 'leak' ? (
        <g stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx={24} cy={14} r={7} fill="#FEF3C7" />
          <text x={24} y={18} textAnchor="middle" fontSize={12} fontWeight={700} fill={colors.ink} stroke="none">$</text>
          <path d="M 24 24 C 31 32 31 40 24 40 C 17 40 17 32 24 24 Z" fill={color} />
        </g>
      ) : icon === 'padlock' ? (
        <g stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M 15 21 L 15 15 C 15 9 33 9 33 15 L 33 21" />
          <rect x={11} y={21} width={26} height={20} rx={4} fill="#FEE2E2" />
          <circle cx={24} cy={30} r={3} fill={colors.ink} />
        </g>
      ) : icon === 'warning' ? (
        <g stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polygon points="24,6 44,40 4,40" fill="#FEE2E2" />
          <line x1={24} y1={18} x2={24} y2={29} stroke={colors.red} strokeWidth={4} />
          <circle cx={24} cy={35} r={2.2} fill={colors.red} stroke="none" />
        </g>
      ) : icon === 'star' ? (
        <path
          d="M 24 5 L 29.5 17.5 L 43 19 L 33 28 L 35.8 41.5 L 24 34.5 L 12.2 41.5 L 15 28 L 5 19 L 18.5 17.5 Z"
          fill={colors.green}
          stroke={colors.ink}
          strokeWidth={2.6}
          strokeLinejoin="round"
        />
      ) : (
        <g stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <rect x={6} y={14} width={36} height={24} rx={4} fill="#E0F2FE" />
          <line x1={6} y1={22} x2={42} y2={22} strokeWidth={4} />
          <text x={24} y={33} textAnchor="middle" fontSize={11} fontWeight={700} fill={colors.skyPen} stroke="none">0%</text>
        </g>
      )}
    </svg>
  );
};

export const KeywordArtifactPop: React.FC<KeywordArtifactPopProps> = ({
  frame,
  triggerFrame,
  durationInFrames = 84,
  fps,
  icon,
  label,
  subtitle,
  accentColor,
  bgTint,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const endFrame = triggerFrame + durationInFrames;
  if (frame < triggerFrame || frame > endFrame) {
    return null;
  }

  const local = frame - triggerFrame;
  const pop = spring({
    frame: local,
    fps,
    config: {damping: 13, stiffness: 205, mass: 0.72},
  });
  const fadeOut = interpolate(frame, [endFrame - 12, endFrame], [1, 0], CLAMP);
  const opacity = Math.min(1, pop * 1.6) * fadeOut;

  return (
    <div
      style={{
        position: 'absolute',
        left: 84,
        bottom: 16,
        zIndex: 12,
        opacity,
        transform: `translateY(${((1 - Math.min(1, pop)) * 20).toFixed(1)}px) rotate(-1deg)`,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 14,
        backgroundColor: bgTint,
        border: `2.8px solid ${accentColor}`,
        borderRadius: 10,
        padding: '8px 20px 8px 12px',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -8,
          left: '50%',
          width: 60,
          height: 12,
          backgroundColor: 'rgba(245, 232, 188, 0.85)',
          border: '1px solid rgba(31,35,40,0.2)',
          transform: 'translateX(-50%) rotate(2deg)',
        }}
      />
      <MiniSketchIcon icon={icon} color={accentColor} />
      <div>
        <div
          style={{
            fontFamily: fonts.number,
            fontSize: 20,
            fontWeight: 700,
            color: accentColor,
            lineHeight: 1.05,
            ...TABULAR_NUMS,
          }}
        >
          {label}
        </div>
        <div style={{fontFamily: fonts.hand, fontSize: 19, color: colors.ink, lineHeight: 1.1}}>
          {subtitle}
        </div>
      </div>
    </div>
  );
};
