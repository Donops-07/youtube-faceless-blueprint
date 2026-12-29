import React, {useMemo} from 'react';
import {DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {formatCents} from '../data/flightMath';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughRectPaths, evolveRoughStroke} from '../lib/roughPaths';
import {SketchAnnotation} from './sketch/SketchAnnotation';

export interface ProfitCounterProps {
  readonly cents: number;
  readonly label: string;
  readonly sublabel?: string;
  readonly showSign?: boolean;
  readonly showDecimals?: boolean;
  readonly mode?: 'pnl' | 'gold' | 'cyan' | 'red';
  readonly size?: 'sm' | 'md' | 'lg';
  readonly breakEvenFlash?: number; // 0..1 crisp highlight
  readonly statusOverride?: string;
  readonly boilSeed?: BoilSeed;
  readonly drawProgress?: number; // 0..1
  readonly style?: React.CSSProperties;
}

export const ProfitCounter: React.FC<ProfitCounterProps> = ({
  cents,
  label,
  sublabel,
  showSign = true,
  showDecimals = false,
  mode = 'pnl',
  size = 'md',
  breakEvenFlash = 0,
  statusOverride,
  boilSeed = 1,
  drawProgress = 1,
  style,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const intCents = Math.round(cents);
  const flash = Math.max(0, Math.min(1, breakEvenFlash));
  const prog = Math.max(0, Math.min(1, drawProgress));

  let valueColor: string = colors.ink;
  let strokeColor: string = colors.ink;
  let highlightColor: string = colors.amber;
  let hachureFill: string | undefined;
  let badgeText = statusOverride ?? 'LIVE';
  let badgeColor: string = colors.blue;

  if (mode === 'pnl') {
    if (intCents >= 0) {
      valueColor = colors.green;
      strokeColor = colors.green;
      highlightColor = colors.green;
      badgeColor = colors.green;
      badgeText = statusOverride ?? (flash > 0.15 ? 'BREAK-EVEN!' : 'PROFIT');
    } else {
      valueColor = colors.red;
      strokeColor = colors.red;
      highlightColor = colors.red;
      hachureFill = colors.redTint;
      badgeColor = colors.red;
      badgeText = statusOverride ?? 'DEFICIT';
    }
  } else if (mode === 'gold') {
    valueColor = colors.ink;
    strokeColor = colors.ink;
    highlightColor = colors.amber;
    badgeColor = colors.orangePen;
    badgeText = statusOverride ?? 'REVENUE';
  } else if (mode === 'red') {
    valueColor = colors.red;
    strokeColor = colors.red;
    highlightColor = colors.red;
    hachureFill = colors.redTint;
    badgeColor = colors.red;
    badgeText = statusOverride ?? 'FIXED COST';
  } else {
    valueColor = colors.blue;
    strokeColor = colors.blue;
    highlightColor = colors.skyPen;
    badgeColor = colors.blue;
  }

  const dims =
    size === 'lg'
      ? {pad: '22px 28px', valueSize: 72, labelSize: 22, subSize: 22, badgeSize: 19, boxW: 480, boxH: 185}
      : size === 'sm'
        ? {pad: '14px 18px', valueSize: 38, labelSize: 18, subSize: 17, badgeSize: 16, boxW: 320, boxH: 120}
        : {pad: '18px 24px', valueSize: 54, labelSize: 20, subSize: 19, badgeSize: 17, boxW: 420, boxH: 155};

  const roughBorder = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRectPaths({
          id: `pc-${label}-${mode}-${size}-${hachureFill ?? 'none'}`,
          x: 4,
          y: 4,
          width: dims.boxW - 8,
          height: dims.boxH - 8,
          stroke: strokeColor,
          strokeWidth: 3.4,
          roughness: 1.35,
          bowing: 1.1,
          ...(hachureFill ? {hachureFillColor: hachureFill} : {}),
          seed,
        })
      ),
    [label, mode, size, hachureFill, strokeColor, dims.boxW, dims.boxH]
  );

  const scaleTransform = flash > 0 ? 1 + Math.sin(flash * Math.PI) * 0.04 : 1;

  return (
    <div
      style={{
        position: 'relative',
        backgroundColor: flash > 0.1 && mode === 'pnl' && intCents >= 0 ? '#E8F5EC' : colors.cardBg,
        borderRadius: 6,
        padding: dims.pad,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        transform: `scale(${scaleTransform.toFixed(4)})`,
        transformOrigin: 'center center',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {/* RoughJS ink border & optional red hachure fill */}
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${dims.boxW} ${dims.boxH}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible'}}
      >
        {roughBorder[boilSeed].fillPaths.map((p) => (
          <path
            key={p.key}
            d={p.d}
            fill="none"
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
            strokeLinecap="round"
            opacity={0.72 * prog}
          />
        ))}
        {roughBorder[boilSeed].strokePaths.map((p) => {
          const ev = evolveRoughStroke(p.d, prog);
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
              strokeLinejoin="round"
            />
          );
        })}
      </svg>

      {/* Content */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <span
          style={{
            fontFamily: fonts.hand,
            fontSize: dims.labelSize,
            letterSpacing: '0.07em',
            color: colors.inkMuted,
            textTransform: 'uppercase',
          }}
        >
          {label}
        </span>

        <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
          {mode === 'pnl' && intCents >= 0 && flash > 0.05 ? (
            <svg width={24} height={24} viewBox="0 0 28 28" aria-hidden="true">
              <SketchAnnotation
                id={`pc-check-${label}`}
                variant="checkmark"
                x={2}
                y={2}
                width={22}
                height={22}
                color={colors.green}
                progress={Math.min(1, flash * 1.4)}
                boilSeed={boilSeed}
                strokeWidth={4}
              />
            </svg>
          ) : null}
          <span
            style={{
              fontFamily: fonts.hand,
              fontSize: dims.badgeSize,
              letterSpacing: '0.08em',
              color: badgeColor,
              border: `2px solid ${badgeColor}`,
              borderRadius: 4,
              padding: '0 8px',
              backgroundColor: colors.paper,
              whiteSpace: 'nowrap',
            }}
          >
            {badgeText}
          </span>
        </div>
      </div>

      {/* Highlighter swipe strictly behind tabular numbers */}
      <div style={{position: 'relative', display: 'inline-block', alignSelf: 'flex-start', paddingRight: 10}}>
        <svg
          width="100%"
          height={dims.valueSize * 0.72}
          viewBox="0 0 300 44"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{position: 'absolute', left: -4, right: 0, bottom: 2, overflow: 'visible'}}
        >
          <SketchAnnotation
            id={`pc-hl-${label}-${mode}`}
            variant="highlight"
            x={4}
            y={4}
            width={292}
            height={36}
            color={highlightColor}
            opacity={mode === 'pnl' && intCents >= 0 ? 0.24 : 0.28}
            progress={prog}
            boilSeed={boilSeed}
            strokeWidth={36}
          />
        </svg>
        <div
          style={{
            position: 'relative',
            fontFamily: fonts.number,
            fontSize: dims.valueSize,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: '-0.02em',
            color: valueColor,
            ...TABULAR_NUMS,
          }}
        >
          {formatCents(intCents, {showSign, showDecimals})}
        </div>
      </div>

      {sublabel ? (
        <div
          style={{
            position: 'relative',
            fontFamily: fonts.hand,
            fontSize: dims.subSize,
            color: colors.inkMuted,
            ...TABULAR_NUMS,
          }}
        >
          {sublabel}
        </div>
      ) : null}
    </div>
  );
};
