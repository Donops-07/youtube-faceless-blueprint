import {Easing, interpolate, spring} from 'remotion';
import {THEME} from '../config/theme';
import {TIMELINE, type MoneyFlowNodeId} from '../config/moneyFlow';

export type AnimationPhase = 'hero' | 'flow' | 'summary';

export interface NodeGeometry {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly rightEdgeX: number;
  readonly centerY: number;
}

export interface DiagramGeometry {
  readonly nodes: readonly [NodeGeometry, NodeGeometry, NodeGeometry];
  readonly leg1: {readonly x1: number; readonly x2: number; readonly y: number; readonly length: number};
  readonly leg2: {readonly x1: number; readonly x2: number; readonly y: number; readonly length: number};
}

export interface DotState {
  readonly visible: boolean;
  readonly x: number;
  readonly y: number;
  readonly opacity: number;
  readonly scale: number;
}

export interface FrameState {
  readonly phase: AnimationPhase;
  readonly headerOpacity: number;
  readonly headerTranslateY: number;
  readonly headerScale: number;
  readonly heroCounterOpacity: number;
  readonly heroCounterScale: number;
  readonly heroCounterY: number;
  readonly currentCents: number;
  readonly diagramOpacity: number;
  readonly diagramTranslateY: number;
  readonly lineDrawProgress: number;
  readonly dot: DotState;
  readonly nodeGlow: Record<MoneyFlowNodeId, number>;
  readonly badgeOpacity: number;
  readonly badgeScale: number;
  readonly badgeTranslateY: number;
  readonly badgePulse: number;
}

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

export function getDiagramGeometry(): DiagramGeometry {
  const {horizontalPadding, nodeWidth, nodeHeight, nodeGap, diagramCenterY, width} = THEME.layout;
  const totalWidth = nodeWidth * 3 + nodeGap * 2;
  const expectedTotal = width - horizontalPadding * 2;
  if (totalWidth !== expectedTotal) {
    throw new Error(
      `Diagram horizontal geometry mismatch: expected ${expectedTotal}px, computed ${totalWidth}px.`
    );
  }

  const topY = diagramCenterY - nodeHeight / 2;
  const n0X = horizontalPadding;
  const n1X = n0X + nodeWidth + nodeGap;
  const n2X = n1X + nodeWidth + nodeGap;

  const nodes: readonly [NodeGeometry, NodeGeometry, NodeGeometry] = [
    {
      x: n0X,
      y: topY,
      width: nodeWidth,
      height: nodeHeight,
      rightEdgeX: n0X + nodeWidth,
      centerY: diagramCenterY,
    },
    {
      x: n1X,
      y: topY,
      width: nodeWidth,
      height: nodeHeight,
      rightEdgeX: n1X + nodeWidth,
      centerY: diagramCenterY,
    },
    {
      x: n2X,
      y: topY,
      width: nodeWidth,
      height: nodeHeight,
      rightEdgeX: n2X + nodeWidth,
      centerY: diagramCenterY,
    },
  ];

  return {
    nodes,
    leg1: {
      x1: nodes[0].rightEdgeX,
      x2: nodes[1].x,
      y: diagramCenterY,
      length: nodes[1].x - nodes[0].rightEdgeX,
    },
    leg2: {
      x1: nodes[1].rightEdgeX,
      x2: nodes[2].x,
      y: diagramCenterY,
      length: nodes[2].x - nodes[1].rightEdgeX,
    },
  };
}

export function formatUsdFromCents(cents: number, options?: {readonly showNegativeSign?: boolean}): string {
  if (!Number.isFinite(cents)) {
    throw new Error(`formatUsdFromCents received non-finite value: ${String(cents)}`);
  }
  const rounded = Math.round(cents);
  const abs = Math.abs(rounded);
  const dollars = Math.floor(abs / 100);
  const rem = String(abs % 100).padStart(2, '0');
  const formattedDollars = dollars.toLocaleString('en-US');
  if (rounded < 0 && (options?.showNegativeSign ?? true)) {
    return `-$${formattedDollars}.${rem}`;
  }
  return `$${formattedDollars}.${rem}`;
}

export function getPhase(frame: number): AnimationPhase {
  if (frame < TIMELINE.diagramTransitionStart) {
    return 'hero';
  }
  if (frame < TIMELINE.badgeEnterStart) {
    return 'flow';
  }
  return 'summary';
}

function computePulseIntensity(frame: number, startFrame: number, sustainLevel: number): number {
  if (frame < startFrame) {
    return 0;
  }
  const rise = interpolate(frame, [startFrame, startFrame + 8], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const settle = interpolate(frame, [startFrame + 8, startFrame + 28], [1, sustainLevel], {
    ...CLAMP,
    easing: Easing.out(Easing.quad),
  });
  return frame <= startFrame + 8 ? rise : settle;
}

export function computeFrameState(
  frame: number,
  fps: number,
  totalAmountCents: number,
  geometry: DiagramGeometry
): FrameState {
  if (!Number.isFinite(frame) || !Number.isFinite(fps) || fps <= 0) {
    throw new Error(`Invalid frame (${String(frame)}) or fps (${String(fps)}) in computeFrameState.`);
  }

  const headerSpring = spring({
    frame,
    fps,
    config: {damping: 16, stiffness: 120, mass: 0.9},
  });

  const transitionProgress = interpolate(
    frame,
    [TIMELINE.diagramTransitionStart, TIMELINE.diagramTransitionEnd],
    [0, 1],
    {...CLAMP, easing: Easing.inOut(Easing.cubic)}
  );

  const headerOpacity = interpolate(frame, [0, 16], [0, 1], CLAMP);
  const heroHeaderY = interpolate(headerSpring, [0, 1], [34, 0]);
  const headerTranslateY = interpolate(transitionProgress, [0, 1], [heroHeaderY, -172]);
  const headerScale = interpolate(transitionProgress, [0, 1], [1, 0.72]);

  const counterProgress = interpolate(
    frame,
    [TIMELINE.heroCounterStart, TIMELINE.heroCounterEnd],
    [0, 1],
    {...CLAMP, easing: Easing.out(Easing.cubic)}
  );
  const currentCents = Math.round(totalAmountCents * counterProgress);

  const heroCounterOpacity =
    interpolate(frame, [0, 14], [0, 1], CLAMP) *
    interpolate(transitionProgress, [0, 0.72], [1, 0], CLAMP);
  const heroCounterScale =
    interpolate(headerSpring, [0, 1], [0.92, 1]) *
    interpolate(transitionProgress, [0, 1], [1, 0.78]);
  const heroCounterY = interpolate(transitionProgress, [0, 1], [0, -90]);

  const diagramOpacity = interpolate(
    frame,
    [TIMELINE.diagramTransitionStart + 4, TIMELINE.diagramTransitionEnd],
    [0, 1],
    {...CLAMP, easing: Easing.out(Easing.cubic)}
  );
  const diagramTranslateY = interpolate(
    frame,
    [TIMELINE.diagramTransitionStart + 4, TIMELINE.diagramTransitionEnd + 4],
    [42, 0],
    {...CLAMP, easing: Easing.out(Easing.cubic)}
  );

  const lineDrawProgress = interpolate(
    frame,
    [TIMELINE.lineDrawStart, TIMELINE.lineDrawEnd],
    [0, 1],
    {...CLAMP, easing: Easing.inOut(Easing.cubic)}
  );

  let dot: DotState = {
    visible: false,
    x: geometry.leg1.x1,
    y: geometry.leg1.y,
    opacity: 0,
    scale: 1,
  };

  if (frame >= TIMELINE.leg1Start - 6 && frame <= TIMELINE.leg1End + 6) {
    const t1 = interpolate(frame, [TIMELINE.leg1Start, TIMELINE.leg1End], [0, 1], {
      ...CLAMP,
      easing: Easing.inOut(Easing.cubic),
    });
    const enterOpacity = interpolate(frame, [TIMELINE.leg1Start - 6, TIMELINE.leg1Start], [0, 1], CLAMP);
    const exitOpacity = interpolate(frame, [TIMELINE.leg1End, TIMELINE.leg1End + 6], [1, 0], CLAMP);
    dot = {
      visible: true,
      x: geometry.leg1.x1 + geometry.leg1.length * t1,
      y: geometry.leg1.y,
      opacity: Math.min(enterOpacity, exitOpacity),
      scale: interpolate(frame, [TIMELINE.leg1End - 2, TIMELINE.leg1End + 6], [1, 0.72], CLAMP),
    };
  } else if (frame >= TIMELINE.leg2Start - 6 && frame <= TIMELINE.dotFadeEnd) {
    const t2 = interpolate(frame, [TIMELINE.leg2Start, TIMELINE.leg2End], [0, 1], {
      ...CLAMP,
      easing: Easing.inOut(Easing.cubic),
    });
    const enterOpacity = interpolate(frame, [TIMELINE.leg2Start - 6, TIMELINE.leg2Start], [0, 1], CLAMP);
    const exitOpacity = interpolate(frame, [TIMELINE.leg2End, TIMELINE.dotFadeEnd], [1, 0], CLAMP);
    dot = {
      visible: true,
      x: geometry.leg2.x1 + geometry.leg2.length * t2,
      y: geometry.leg2.y,
      opacity: Math.min(enterOpacity, exitOpacity),
      scale: interpolate(frame, [TIMELINE.leg2End, TIMELINE.dotFadeEnd], [1, 1.45], CLAMP),
    };
  }

  const nodeGlow: Record<MoneyFlowNodeId, number> = {
    'customer-card': computePulseIntensity(frame, TIMELINE.customerPulseStart, 0.55),
    'payment-network': computePulseIntensity(frame, TIMELINE.networkPulseStart, 0.65),
    'merchant-payout': computePulseIntensity(frame, TIMELINE.merchantPulseStart, 0.9),
  };

  const badgeSpring = spring({
    frame: Math.max(0, frame - TIMELINE.badgeEnterStart),
    fps,
    config: {damping: 14, stiffness: 150, mass: 0.8},
  });

  const badgeOpacity = interpolate(
    frame,
    [TIMELINE.badgeEnterStart, TIMELINE.badgeEnterStart + 10],
    [0, 1],
    CLAMP
  );
  const badgeScale = frame >= TIMELINE.badgeEnterStart ? interpolate(badgeSpring, [0, 1], [0.84, 1]) : 0.84;
  const badgeTranslateY =
    frame >= TIMELINE.badgeEnterStart ? interpolate(badgeSpring, [0, 1], [28, 0]) : 28;
  const badgePulse = 0.55 + 0.45 * Math.sin(Math.max(0, frame - TIMELINE.badgeEnterStart) * 0.22);

  return {
    phase: getPhase(frame),
    headerOpacity,
    headerTranslateY,
    headerScale,
    heroCounterOpacity,
    heroCounterScale,
    heroCounterY,
    currentCents,
    diagramOpacity,
    diagramTranslateY,
    lineDrawProgress,
    dot,
    nodeGlow,
    badgeOpacity,
    badgeScale,
    badgeTranslateY,
    badgePulse,
  };
}
