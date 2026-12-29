import {SKETCH_THEME} from './sketchTheme';

export const DRAWN_LOGIC_VIDEO_SPEC = {
  id: 'DrawnLogicSketchTest',
  width: SKETCH_THEME.layout.width,
  height: SKETCH_THEME.layout.height,
  fps: 24,
  durationInFrames: 240,
} as const;

export const SKETCH_TIMELINE = {
  // Beat 1 (0–84, 0.0s–3.5s) — Pen Draw-On & Dollar Roll
  eyebrowStart: 0,
  eyebrowUnderlineStart: 4,
  eyebrowUnderlineEnd: 22,
  headlineStart: 6,
  headlineEnd: 22,
  heroBoxStart: 8,
  heroBoxEnd: 32,
  counterStart: 8,
  counterEnd: 40,
  heroHighlightStart: 32,
  heroHighlightEnd: 48,
  heroCircleStart: 38,
  heroCircleEnd: 66,
  heroHoldEnd: 84,

  // Beat 2 (84–192, 3.5s–8.0s) — Hand-Drawn 3-Node Payment Split
  slideStart: 84,
  slideEnd: 102,
  card1DrawStart: 92,
  card1DrawEnd: 112,
  arrow1DrawStart: 106,
  arrow1DrawEnd: 124,
  coin1Start: 112,
  coin1End: 132,
  card2DrawStart: 120,
  card2DrawEnd: 142,
  feeMarkStart: 136,
  feeMarkEnd: 152,
  arrow2DrawStart: 146,
  arrow2DrawEnd: 164,
  coin2Start: 152,
  coin2End: 172,
  card3DrawStart: 160,
  card3DrawEnd: 180,
  checkmarkStart: 174,
  checkmarkEnd: 190,

  // Beat 3 (192–240, 8.0s–10.0s) — Sketchbook Stamp Finale
  badgeBoxStart: 192,
  badgeBoxEnd: 212,
  badgeHighlightStart: 198,
  badgeHighlightEnd: 216,
  badgeTextStart: 202,
  badgeTextEnd: 216,
  end: 240,
} as const;

export type DrawnLogicNodeId = 'customer-card' | 'card-network' | 'merchant-gets';

export type DrawnLogicNodeKind = 'source' | 'fee' | 'destination';

export interface DrawnLogicNodeSpec {
  readonly id: DrawnLogicNodeId;
  readonly stepLabel: string;
  readonly title: string;
  readonly amountCents: number;
  readonly subLabel: string;
  readonly kind: DrawnLogicNodeKind;
}

export type DrawnLogicProps = {
  readonly eyebrow: string;
  readonly title: string;
  readonly totalAmountCents: number;
  readonly feeAmountCents: number;
  readonly netAmountCents: number;
  readonly feePercentLabel: string;
  readonly badgeText: string;
  readonly audioFileName: string;
  readonly nodes: readonly [DrawnLogicNodeSpec, DrawnLogicNodeSpec, DrawnLogicNodeSpec];
};

export const DEFAULT_DRAWN_LOGIC_PROPS: DrawnLogicProps = {
  eyebrow: 'DRAWN LOGIC \u2022 PAYMENT MATH',
  title: 'HOW $100 MOVES IN 2 SECONDS',
  totalAmountCents: 10000,
  feeAmountCents: 290,
  netAmountCents: 9710,
  feePercentLabel: '2.9%',
  badgeText: 'DRAWN LOGIC \u2022 HAND-DRAWN ENGINE READY',
  audioFileName: 'test_audio.wav',
  nodes: [
    {
      id: 'customer-card',
      stepLabel: '01 \u2022 START',
      title: 'CUSTOMER CARD',
      amountCents: 10000,
      subLabel: 'AUTHORIZED',
      kind: 'source',
    },
    {
      id: 'card-network',
      stepLabel: '02 \u2022 DEDUCTION',
      title: 'CARD NETWORK',
      amountCents: -290,
      subLabel: '2.9% FEE',
      kind: 'fee',
    },
    {
      id: 'merchant-gets',
      stepLabel: '03 \u2022 PAYOUT',
      title: 'MERCHANT GETS',
      amountCents: 9710,
      subLabel: 'SETTLED',
      kind: 'destination',
    },
  ],
};

function assertFiniteInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || !Number.isFinite(value)) {
    throw new Error(`Invalid ${label}: expected finite integer, received ${String(value)}`);
  }
}

export function validateDrawnLogicProps(props: DrawnLogicProps): void {
  if (!props || typeof props !== 'object') {
    throw new Error('DrawnLogicSketchTest props must be a defined object.');
  }
  const requiredStrings: readonly [string, string][] = [
    ['eyebrow', props.eyebrow],
    ['title', props.title],
    ['feePercentLabel', props.feePercentLabel],
    ['badgeText', props.badgeText],
    ['audioFileName', props.audioFileName],
  ];
  for (const [label, value] of requiredStrings) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`DrawnLogicSketchTest ${label} must be a non-empty string.`);
    }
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
    throw new Error(`Expected exactly 3 DrawnLogic nodes, received ${props.nodes.length}.`);
  }

  const seenIds = new Set<string>();
  for (const node of props.nodes) {
    if (!node || node.id.trim().length === 0) {
      throw new Error('Each DrawnLogic node must have a non-empty stable id.');
    }
    if (seenIds.has(node.id)) {
      throw new Error(`Duplicate DrawnLogic node id detected: ${node.id}`);
    }
    seenIds.add(node.id);
    assertFiniteInteger(node.amountCents, `node[${node.id}].amountCents`);
  }
}

export function validateDrawnLogicVideoSpec(spec: typeof DRAWN_LOGIC_VIDEO_SPEC): void {
  assertFiniteInteger(spec.width, 'width');
  assertFiniteInteger(spec.height, 'height');
  assertFiniteInteger(spec.fps, 'fps');
  assertFiniteInteger(spec.durationInFrames, 'durationInFrames');

  if (spec.width <= 0 || spec.height <= 0 || spec.fps !== 24 || spec.durationInFrames !== 240) {
    throw new Error('DrawnLogicSketchTest spec must have positive dimensions, 24 FPS, and 240 frames.');
  }
  if (SKETCH_TIMELINE.end !== spec.durationInFrames) {
    throw new Error(
      `Sketch timeline end (${SKETCH_TIMELINE.end}) must match durationInFrames (${spec.durationInFrames}).`
    );
  }
}
