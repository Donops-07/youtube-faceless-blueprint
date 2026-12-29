import {THEME} from './theme';

export const VIDEO_SPEC = {
  id: 'MoneyFlowTest',
  width: THEME.layout.width,
  height: THEME.layout.height,
  fps: 30,
  durationInFrames: 300,
} as const;

export const TIMELINE = {
  heroStart: 0,
  heroCounterStart: 10,
  heroCounterEnd: 92,
  heroHoldEnd: 110,
  diagramTransitionStart: 110,
  diagramTransitionEnd: 134,
  lineDrawStart: 124,
  lineDrawEnd: 142,
  customerPulseStart: 134,
  leg1Start: 142,
  leg1End: 176,
  networkPulseStart: 176,
  networkPulseEnd: 194,
  leg2Start: 194,
  leg2End: 228,
  merchantPulseStart: 228,
  dotFadeEnd: 242,
  badgeEnterStart: 240,
  badgeEnterEnd: 262,
  end: 300,
} as const;

export type MoneyFlowNodeId = 'customer-card' | 'payment-network' | 'merchant-payout';

export type MoneyFlowNodeKind = 'source' | 'fee' | 'destination';

export interface MoneyFlowNodeSpec {
  readonly id: MoneyFlowNodeId;
  readonly stepLabel: string;
  readonly title: string;
  readonly displayText: string;
  readonly amountCents: number;
  readonly kind: MoneyFlowNodeKind;
}

export type MoneyFlowProps = {
  readonly title: string;
  readonly totalAmountCents: number;
  readonly feeAmountCents: number;
  readonly netAmountCents: number;
  readonly badgeText: string;
  readonly audioFileName: string;
  readonly nodes: readonly [MoneyFlowNodeSpec, MoneyFlowNodeSpec, MoneyFlowNodeSpec];
};

export const DEFAULT_MONEY_FLOW_PROPS: MoneyFlowProps = {
  title: 'HOW $100 MOVES IN 2 SECONDS',
  totalAmountCents: 10000,
  feeAmountCents: 290,
  netAmountCents: 9710,
  badgeText: 'STUDIO PIPELINE READY \u2022 1080P 30FPS',
  audioFileName: 'test_audio.wav',
  nodes: [
    {
      id: 'customer-card',
      stepLabel: '01 \u2022 ORIGIN',
      title: 'Customer Card',
      displayText: 'Customer Card ($100.00)',
      amountCents: 10000,
      kind: 'source',
    },
    {
      id: 'payment-network',
      stepLabel: '02 \u2022 INTERCHANGE',
      title: 'Payment Network',
      displayText: 'Payment Network (-$2.90 Fee)',
      amountCents: -290,
      kind: 'fee',
    },
    {
      id: 'merchant-payout',
      stepLabel: '03 \u2022 SETTLEMENT',
      title: 'Merchant',
      displayText: 'Merchant ($97.10)',
      amountCents: 9710,
      kind: 'destination',
    },
  ],
};

function assertFiniteInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || !Number.isFinite(value)) {
    throw new Error(`Invalid ${label}: expected finite integer, received ${String(value)}`);
  }
}

export function validateMoneyFlowProps(props: MoneyFlowProps): void {
  if (!props || typeof props !== 'object') {
    throw new Error('MoneyFlowTest props must be a defined object.');
  }
  if (props.title.trim().length === 0) {
    throw new Error('MoneyFlowTest title must be a non-empty string.');
  }
  if (props.badgeText.trim().length === 0) {
    throw new Error('MoneyFlowTest badgeText must be a non-empty string.');
  }
  if (props.audioFileName.trim().length === 0) {
    throw new Error('MoneyFlowTest audioFileName must be a non-empty string.');
  }

  assertFiniteInteger(props.totalAmountCents, 'totalAmountCents');
  assertFiniteInteger(props.feeAmountCents, 'feeAmountCents');
  assertFiniteInteger(props.netAmountCents, 'netAmountCents');

  if (props.totalAmountCents <= 0) {
    throw new Error(`totalAmountCents must be positive, received ${props.totalAmountCents}.`);
  }
  if (props.feeAmountCents < 0) {
    throw new Error(`feeAmountCents cannot be negative, received ${props.feeAmountCents}.`);
  }
  if (props.totalAmountCents - props.feeAmountCents !== props.netAmountCents) {
    throw new Error(
      `Ledger invariant violated: ${props.totalAmountCents} - ${props.feeAmountCents} !== ${props.netAmountCents}.`
    );
  }

  if (props.nodes.length !== 3) {
    throw new Error(`Expected exactly 3 MoneyFlow nodes, received ${props.nodes.length}.`);
  }

  const seenIds = new Set<string>();
  for (const node of props.nodes) {
    if (!node || node.id.trim().length === 0) {
      throw new Error('Each MoneyFlow node must have a non-empty stable id.');
    }
    if (seenIds.has(node.id)) {
      throw new Error(`Duplicate MoneyFlow node id detected: ${node.id}`);
    }
    seenIds.add(node.id);
    assertFiniteInteger(node.amountCents, `node[${node.id}].amountCents`);
  }
}

export function validateVideoSpec(spec: typeof VIDEO_SPEC): void {
  assertFiniteInteger(spec.width, 'width');
  assertFiniteInteger(spec.height, 'height');
  assertFiniteInteger(spec.fps, 'fps');
  assertFiniteInteger(spec.durationInFrames, 'durationInFrames');

  if (spec.width <= 0 || spec.height <= 0 || spec.fps <= 0 || spec.durationInFrames <= 0) {
    throw new Error('Video composition dimensions, fps, and durationInFrames must be > 0.');
  }
  if (TIMELINE.end !== spec.durationInFrames) {
    throw new Error(
      `Timeline end (${TIMELINE.end}) must match composition durationInFrames (${spec.durationInFrames}).`
    );
  }
}
