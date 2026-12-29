import React from 'react';
import {THEME} from '../config/theme';
import type {MoneyFlowNodeId, MoneyFlowNodeSpec} from '../config/moneyFlow';
import {formatUsdFromCents, type DiagramGeometry, type DotState} from '../lib/animation';

interface MoneyFlowDiagramProps {
  readonly nodes: readonly [MoneyFlowNodeSpec, MoneyFlowNodeSpec, MoneyFlowNodeSpec];
  readonly geometry: DiagramGeometry;
  readonly opacity: number;
  readonly translateY: number;
  readonly lineDrawProgress: number;
  readonly dot: DotState;
  readonly nodeGlow: Record<MoneyFlowNodeId, number>;
}

function getNodeColors(kind: MoneyFlowNodeSpec['kind'], glow: number): {
  readonly borderColor: string;
  readonly shadow: string;
  readonly amountColor: string;
  readonly stepColor: string;
} {
  if (kind === 'fee') {
    const active = glow > 0.05;
    return {
      borderColor: active ? `rgba(251, 191, 36, ${0.42 + glow * 0.58})` : THEME.colors.borderMuted,
      shadow: active
        ? `0 0 ${24 + glow * 32}px rgba(251, 191, 36, ${0.18 + glow * 0.34}), inset 0 0 24px rgba(251, 191, 36, ${glow * 0.14})`
        : '0 20px 50px rgba(2, 6, 23, 0.45)',
      amountColor: THEME.colors.goldAccent,
      stepColor: THEME.colors.primaryAccent,
    };
  }
  if (kind === 'destination') {
    const active = glow > 0.05;
    return {
      borderColor: active ? `rgba(16, 185, 129, ${0.42 + glow * 0.58})` : THEME.colors.borderMuted,
      shadow: active
        ? `0 0 ${26 + glow * 36}px rgba(16, 185, 129, ${0.2 + glow * 0.36}), inset 0 0 28px rgba(16, 185, 129, ${glow * 0.16})`
        : '0 20px 50px rgba(2, 6, 23, 0.45)',
      amountColor: THEME.colors.emeraldAccent,
      stepColor: active ? THEME.colors.emeraldAccent : THEME.colors.primaryAccent,
    };
  }

  const active = glow > 0.05;
  return {
    borderColor: active ? `rgba(56, 189, 248, ${0.42 + glow * 0.58})` : THEME.colors.borderMuted,
    shadow: active
      ? `0 0 ${22 + glow * 30}px rgba(56, 189, 248, ${0.18 + glow * 0.3}), inset 0 0 24px rgba(56, 189, 248, ${glow * 0.12})`
      : '0 20px 50px rgba(2, 6, 23, 0.45)',
    amountColor: THEME.colors.textPrimary,
    stepColor: THEME.colors.primaryAccent,
  };
}

export const MoneyFlowDiagram: React.FC<MoneyFlowDiagramProps> = ({
  nodes,
  geometry,
  opacity,
  translateY,
  lineDrawProgress,
  dot,
  nodeGlow,
}) => {
  const {width, height} = THEME.layout;
  const leg1DashOffset = geometry.leg1.length * (1 - lineDrawProgress);
  const leg2DashOffset = geometry.leg2.length * (1 - lineDrawProgress);

  return (
    <section
      aria-label="Three-step money flow diagram"
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        transform: `translateY(${translateY}px)`,
        pointerEvents: 'none',
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Animated connectors linking Customer Card, Payment Network, and Merchant"
        style={{position: 'absolute', inset: 0}}
      >
        <defs>
          <filter id="gold-dot-glow" x="-120%" y="-120%" width="340%" height="340%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient
            id="connector-grad-1"
            gradientUnits="userSpaceOnUse"
            x1={geometry.leg1.x1}
            y1={geometry.leg1.y}
            x2={geometry.leg1.x2}
            y2={geometry.leg1.y}
          >
            <stop offset="0%" stopColor={THEME.colors.primaryAccent} />
            <stop offset="100%" stopColor={THEME.colors.goldAccent} />
          </linearGradient>
          <linearGradient
            id="connector-grad-2"
            gradientUnits="userSpaceOnUse"
            x1={geometry.leg2.x1}
            y1={geometry.leg2.y}
            x2={geometry.leg2.x2}
            y2={geometry.leg2.y}
          >
            <stop offset="0%" stopColor={THEME.colors.goldAccent} />
            <stop offset="100%" stopColor={THEME.colors.emeraldAccent} />
          </linearGradient>
        </defs>

        <line
          x1={geometry.leg1.x1}
          y1={geometry.leg1.y}
          x2={geometry.leg1.x2}
          y2={geometry.leg1.y}
          stroke="rgba(56, 189, 248, 0.2)"
          strokeWidth={3}
          strokeDasharray="8 8"
        />
        <line
          x1={geometry.leg1.x1}
          y1={geometry.leg1.y}
          x2={geometry.leg1.x2}
          y2={geometry.leg1.y}
          stroke="url(#connector-grad-1)"
          strokeWidth={4}
          strokeDasharray={geometry.leg1.length}
          strokeDashoffset={leg1DashOffset}
          strokeLinecap="round"
        />
        <polygon
          points={`${geometry.leg1.x2 - 14},${geometry.leg1.y - 8} ${geometry.leg1.x2},${geometry.leg1.y} ${geometry.leg1.x2 - 14},${geometry.leg1.y + 8}`}
          fill={THEME.colors.goldAccent}
          opacity={lineDrawProgress}
        />

        <line
          x1={geometry.leg2.x1}
          y1={geometry.leg2.y}
          x2={geometry.leg2.x2}
          y2={geometry.leg2.y}
          stroke="rgba(56, 189, 248, 0.2)"
          strokeWidth={3}
          strokeDasharray="8 8"
        />
        <line
          x1={geometry.leg2.x1}
          y1={geometry.leg2.y}
          x2={geometry.leg2.x2}
          y2={geometry.leg2.y}
          stroke="url(#connector-grad-2)"
          strokeWidth={4}
          strokeDasharray={geometry.leg2.length}
          strokeDashoffset={leg2DashOffset}
          strokeLinecap="round"
        />
        <polygon
          points={`${geometry.leg2.x2 - 14},${geometry.leg2.y - 8} ${geometry.leg2.x2},${geometry.leg2.y} ${geometry.leg2.x2 - 14},${geometry.leg2.y + 8}`}
          fill={THEME.colors.emeraldAccent}
          opacity={lineDrawProgress}
        />

        {dot.visible ? (
          <g
            transform={`translate(${dot.x}, ${dot.y}) scale(${dot.scale})`}
            opacity={dot.opacity}
            filter="url(#gold-dot-glow)"
          >
            <circle r={18} fill={THEME.colors.goldGlow} />
            <circle r={10} fill={THEME.colors.goldAccent} />
            <circle r={4} fill="#FEF3C7" />
          </g>
        ) : null}
      </svg>

      <ol
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          position: 'absolute',
          inset: 0,
        }}
      >
        {nodes.map((node, idx) => {
          const box = geometry.nodes[idx];
          if (!box) {
            throw new Error(`Missing geometry entry for node index ${idx} (${node.id}).`);
          }
          const glow = nodeGlow[node.id] ?? 0;
          const colors = getNodeColors(node.kind, glow);
          const amountDisplay =
            node.kind === 'fee'
              ? `(${formatUsdFromCents(node.amountCents)} Fee)`
              : `(${formatUsdFromCents(node.amountCents)})`;

          return (
            <li
              key={node.id}
              aria-label={node.displayText}
              style={{
                position: 'absolute',
                left: box.x,
                top: box.y,
                width: box.width,
                height: box.height,
                boxSizing: 'border-box',
                borderRadius: 20,
                backgroundColor: THEME.colors.surface,
                border: `2.5px solid ${colors.borderColor}`,
                boxShadow: colors.shadow,
                backdropFilter: 'blur(12px)',
                padding: '32px 34px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <span
                style={{
                  fontFamily: THEME.fonts.mono,
                  fontSize: 18,
                  letterSpacing: '0.18em',
                  color: colors.stepColor,
                  fontWeight: 600,
                }}
              >
                {node.stepLabel}
              </span>
              <div>
                <h2
                  style={{
                    margin: '0 0 10px 0',
                    fontFamily: THEME.fonts.sans,
                    fontSize: 38,
                    fontWeight: 700,
                    color: THEME.colors.textPrimary,
                    lineHeight: 1.15,
                  }}
                >
                  {node.title}
                </h2>
                <p
                  style={{
                    margin: 0,
                    fontFamily: THEME.fonts.sans,
                    fontSize: 36,
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                    color: colors.amountColor,
                    lineHeight: 1.1,
                  }}
                >
                  {amountDisplay}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
