import {Y_MINUS_Q_DELTA_CENTS, getBucketByCode} from './flightMath';

export const SHORT_FPS = 30;
export const SHORT_WIDTH = 1080;
export const SHORT_HEIGHT = 1920;
export const SHORT_DURATION_IN_FRAMES = 1410; // 47.000s @ 30 FPS

export const SHORT_SAFE_ZONE = {
  left: 70,
  right: 140,
  top: 160,
  bottom: 360,
  width: 870,
  height: 1400,
  centerX: 505,
  captionTop: 1330,
  captionHeight: 160,
} as const;

export const SHORT_AUDIO_SLICES = {
  fadeFrames: 6,
  slice1: {
    srcStartFrame: 0, // 0.000s
    srcEndFrame: 456, // 15.200s ("money." ends at 14.960s; pure silence until 15.320s)
    shortStartFrame: 0,
    durationInFrames: 456,
    firstWord: 'You',
    lastWord: 'money.',
  },
  divider: {
    shortStartFrame: 456,
    durationInFrames: 12, // 0.400s transitional pause
  },
  slice2: {
    srcStartFrame: 5933, // 197.767s = 03:17.77 (/f/ onset of "45" at 197.980s)
    srcEndFrame: 6799, // 226.633s = 03:46.63 ("profit." ends at 226.430s; "Which" at 226.660s)
    shortStartFrame: 468,
    durationInFrames: 866,
    firstWord: '45',
    lastWord: 'profit.',
  },
  endPointer: {
    shortStartFrame: 1334,
    durationInFrames: 76, // 2.533s tail
  },
} as const;

export const SHORT_SHOWDOWN_MATH = {
  earlySeats: 45,
  earlyPriceCents: 14_000,
  earlyRevenueCents: 630_000,
  urgentSeats: 10,
  urgentPriceCents: 68_000,
  urgentRevenueCents: 680_000,
  revenueDeltaCents: 50_000,
  seatDifference: 35,
} as const;

export function assertShortShowdownMathValid(): void {
  const m = SHORT_SHOWDOWN_MATH;
  if (m.earlySeats * m.earlyPriceCents !== m.earlyRevenueCents) {
    throw new Error(`Short math failed: ${m.earlySeats} * ${m.earlyPriceCents} !== ${m.earlyRevenueCents}`);
  }
  if (m.earlySeats * m.earlyPriceCents !== 630_000) {
    throw new Error('Short math failed: 45 * 14000 !== 630000');
  }
  if (m.urgentSeats * m.urgentPriceCents !== m.urgentRevenueCents) {
    throw new Error(`Short math failed: ${m.urgentSeats} * ${m.urgentPriceCents} !== ${m.urgentRevenueCents}`);
  }
  if (m.urgentSeats * m.urgentPriceCents !== 680_000) {
    throw new Error('Short math failed: 10 * 68000 !== 680000');
  }
  if (m.urgentRevenueCents - m.earlyRevenueCents !== m.revenueDeltaCents || m.revenueDeltaCents !== 50_000) {
    throw new Error('Short math failed: 680000 - 630000 !== 50000');
  }
  if (m.earlySeats - m.urgentSeats !== m.seatDifference || m.seatDifference !== 35) {
    throw new Error('Short math failed: 45 - 10 !== 35');
  }

  const bucketQ = getBucketByCode('Q');
  const bucketY = getBucketByCode('Y');
  if (
    bucketQ.seats !== m.earlySeats ||
    bucketQ.priceCents !== m.earlyPriceCents ||
    bucketQ.revenueCents !== m.earlyRevenueCents
  ) {
    throw new Error('Short math mismatch with flightMath bucket Q');
  }
  if (
    bucketY.seats !== m.urgentSeats ||
    bucketY.priceCents !== m.urgentPriceCents ||
    bucketY.revenueCents !== m.urgentRevenueCents
  ) {
    throw new Error('Short math mismatch with flightMath bucket Y');
  }
  if (Y_MINUS_Q_DELTA_CENTS !== m.revenueDeltaCents) {
    throw new Error('Short math mismatch with Y_MINUS_Q_DELTA_CENTS');
  }

  const totalFrames =
    SHORT_AUDIO_SLICES.slice1.durationInFrames +
    SHORT_AUDIO_SLICES.divider.durationInFrames +
    SHORT_AUDIO_SLICES.slice2.durationInFrames +
    SHORT_AUDIO_SLICES.endPointer.durationInFrames;
  if (totalFrames !== SHORT_DURATION_IN_FRAMES) {
    throw new Error(`Short frame total mismatch: ${totalFrames} !== ${SHORT_DURATION_IN_FRAMES}`);
  }
  if (
    SHORT_AUDIO_SLICES.slice1.srcEndFrame - SHORT_AUDIO_SLICES.slice1.srcStartFrame !==
    SHORT_AUDIO_SLICES.slice1.durationInFrames
  ) {
    throw new Error('Short slice 1 source/duration mismatch');
  }
  if (
    SHORT_AUDIO_SLICES.slice2.srcEndFrame - SHORT_AUDIO_SLICES.slice2.srcStartFrame !==
    SHORT_AUDIO_SLICES.slice2.durationInFrames
  ) {
    throw new Error('Short slice 2 source/duration mismatch');
  }
}

assertShortShowdownMathValid();

export const SHORT_CUES = {
  // Slice 1 (1:1 with approved EXPLAINER_TIMELINE.cues)
  beat1Start: 0,
  seat14BPricePop: 22,
  seat14APricePop: 135,
  sameTagFrame: 199,
  beat2Start: 258,
  theyreNotStampFrame: 320,
  beat3Start: 336,
  losingMoneyStampFrame: 427,
  // Transitional Divider
  dividerStart: 456,
  dividerStampFrame: 459,
  // Slice 2 (mapped via shortFrame = srcFrame - 5465)
  showdownStart: 468,
  earlyBlockFillStart: 474,
  earlyPriceCue: 546,
  earlyRevenueCue: 629,
  urgentBlockStart: 669,
  urgentPriceCue: 726,
  urgentRevenueCue: 832,
  punchBadgeFrame: 881,
  roleSummaryStart: 967,
  role14BCardEnter: 1050,
  role14AActiveFrame: 1135,
  role14BActiveFrame: 1221,
  // End Pointer Tail
  endPointerStart: 1334,
} as const;

export interface ShortCaptionWord {
  readonly text: string;
  readonly startFrame: number;
  readonly endFrame: number;
}

export interface ShortCaptionChunk {
  readonly startFrame: number;
  readonly endFrame: number;
  readonly words: readonly ShortCaptionWord[];
}

export const SHORT_CAPTION_CHUNKS: readonly ShortCaptionChunk[] = [
  // Slice 1 (f3..456)
  {
    startFrame: 3,
    endFrame: 51,
    words: [
      {text: 'You', startFrame: 3, endFrame: 9},
      {text: 'paid', startFrame: 9, endFrame: 22},
      {text: '$680', startFrame: 22, endFrame: 51},
    ],
  },
  {
    startFrame: 51,
    endFrame: 95,
    words: [
      {text: 'for', startFrame: 51, endFrame: 60},
      {text: 'seat', startFrame: 60, endFrame: 73},
      {text: '14B.', startFrame: 73, endFrame: 95},
    ],
  },
  {
    startFrame: 95,
    endFrame: 122,
    words: [
      {text: 'The', startFrame: 95, endFrame: 102},
      {text: 'person', startFrame: 102, endFrame: 108},
      {text: 'right', startFrame: 108, endFrame: 116},
      {text: 'next', startFrame: 116, endFrame: 122},
    ],
  },
  {
    startFrame: 122,
    endFrame: 155,
    words: [
      {text: 'to', startFrame: 122, endFrame: 126},
      {text: 'you', startFrame: 126, endFrame: 130},
      {text: 'in', startFrame: 130, endFrame: 135},
      {text: '14A', startFrame: 135, endFrame: 155},
    ],
  },
  {
    startFrame: 155,
    endFrame: 199,
    words: [
      {text: 'paid', startFrame: 155, endFrame: 165},
      {text: '$140.', startFrame: 165, endFrame: 199},
    ],
  },
  {
    startFrame: 199,
    endFrame: 258,
    words: [
      {text: 'Same', startFrame: 199, endFrame: 210},
      {text: 'legroom,', startFrame: 210, endFrame: 238},
      {text: 'same', startFrame: 238, endFrame: 242},
      {text: 'flight.', startFrame: 242, endFrame: 258},
    ],
  },
  {
    startFrame: 258,
    endFrame: 292,
    words: [
      {text: "You'd", startFrame: 258, endFrame: 266},
      {text: 'swear', startFrame: 266, endFrame: 275},
      {text: 'the', startFrame: 275, endFrame: 280},
      {text: 'airline', startFrame: 280, endFrame: 292},
    ],
  },
  {
    startFrame: 292,
    endFrame: 320,
    words: [
      {text: 'is', startFrame: 292, endFrame: 297},
      {text: 'cheating', startFrame: 297, endFrame: 309},
      {text: 'you.', startFrame: 309, endFrame: 320},
    ],
  },
  {
    startFrame: 320,
    endFrame: 336,
    words: [
      {text: "They're", startFrame: 320, endFrame: 329},
      {text: 'not.', startFrame: 329, endFrame: 336},
    ],
  },
  {
    startFrame: 336,
    endFrame: 369,
    words: [
      {text: 'Remove', startFrame: 336, endFrame: 348},
      {text: 'just', startFrame: 348, endFrame: 356},
      {text: '10', startFrame: 356, endFrame: 369},
    ],
  },
  {
    startFrame: 369,
    endFrame: 408,
    words: [
      {text: 'expensive', startFrame: 369, endFrame: 386},
      {text: 'tickets,', startFrame: 386, endFrame: 402},
      {text: 'and', startFrame: 402, endFrame: 408},
    ],
  },
  {
    startFrame: 408,
    endFrame: 437,
    words: [
      {text: 'this', startFrame: 408, endFrame: 416},
      {text: 'packed', startFrame: 416, endFrame: 427},
      {text: 'plane', startFrame: 427, endFrame: 437},
    ],
  },
  {
    startFrame: 437,
    endFrame: 456,
    words: [
      {text: 'loses', startFrame: 437, endFrame: 446},
      {text: 'money.', startFrame: 446, endFrame: 456},
    ],
  },

  // Slice 2 (f478..1334)
  {
    startFrame: 478,
    endFrame: 536,
    words: [
      {text: '45', startFrame: 478, endFrame: 491},
      {text: 'early-bird', startFrame: 491, endFrame: 512},
      {text: 'passengers', startFrame: 512, endFrame: 536},
    ],
  },
  {
    startFrame: 536,
    endFrame: 579,
    words: [
      {text: 'paid', startFrame: 536, endFrame: 546},
      {text: '$140', startFrame: 546, endFrame: 570},
      {text: 'each.', startFrame: 570, endFrame: 579},
    ],
  },
  {
    startFrame: 579,
    endFrame: 609,
    words: [
      {text: 'Combined,', startFrame: 579, endFrame: 600},
      {text: 'they', startFrame: 600, endFrame: 609},
    ],
  },
  {
    startFrame: 609,
    endFrame: 669,
    words: [
      {text: 'brought', startFrame: 609, endFrame: 624},
      {text: 'in', startFrame: 624, endFrame: 629},
      {text: '$6,300.', startFrame: 629, endFrame: 669},
    ],
  },
  {
    startFrame: 669,
    endFrame: 719,
    words: [
      {text: 'Just', startFrame: 669, endFrame: 681},
      {text: '10', startFrame: 681, endFrame: 685},
      {text: 'last-minute', startFrame: 685, endFrame: 702},
      {text: 'passengers', startFrame: 702, endFrame: 719},
    ],
  },
  {
    startFrame: 719,
    endFrame: 771,
    words: [
      {text: 'paid', startFrame: 719, endFrame: 726},
      {text: '$680', startFrame: 726, endFrame: 757},
      {text: 'each.', startFrame: 757, endFrame: 771},
    ],
  },
  {
    startFrame: 771,
    endFrame: 806,
    words: [
      {text: 'Combined,', startFrame: 771, endFrame: 795},
      {text: 'they', startFrame: 795, endFrame: 806},
    ],
  },
  {
    startFrame: 806,
    endFrame: 881,
    words: [
      {text: 'brought', startFrame: 806, endFrame: 825},
      {text: 'in', startFrame: 825, endFrame: 832},
      {text: '$6,800.', startFrame: 832, endFrame: 881},
    ],
  },
  {
    startFrame: 881,
    endFrame: 921,
    words: [
      {text: '$500', startFrame: 881, endFrame: 903},
      {text: 'more', startFrame: 903, endFrame: 912},
      {text: 'from', startFrame: 912, endFrame: 921},
    ],
  },
  {
    startFrame: 921,
    endFrame: 967,
    words: [
      {text: '35', startFrame: 921, endFrame: 935},
      {text: 'fewer', startFrame: 935, endFrame: 946},
      {text: 'people.', startFrame: 946, endFrame: 967},
    ],
  },
  {
    startFrame: 967,
    endFrame: 1008,
    words: [
      {text: 'So', startFrame: 967, endFrame: 972},
      {text: 'seat', startFrame: 972, endFrame: 982},
      {text: '14A', startFrame: 982, endFrame: 996},
      {text: "isn't", startFrame: 996, endFrame: 1008},
    ],
  },
  {
    startFrame: 1008,
    endFrame: 1050,
    words: [
      {text: 'cheap', startFrame: 1008, endFrame: 1019},
      {text: 'out', startFrame: 1019, endFrame: 1026},
      {text: 'of', startFrame: 1026, endFrame: 1030},
      {text: 'kindness,', startFrame: 1030, endFrame: 1050},
    ],
  },
  {
    startFrame: 1050,
    endFrame: 1098,
    words: [
      {text: 'and', startFrame: 1050, endFrame: 1057},
      {text: 'seat', startFrame: 1057, endFrame: 1071},
      {text: '14B', startFrame: 1071, endFrame: 1085},
      {text: "isn't", startFrame: 1085, endFrame: 1098},
    ],
  },
  {
    startFrame: 1098,
    endFrame: 1135,
    words: [
      {text: 'random', startFrame: 1098, endFrame: 1126},
      {text: 'greed.', startFrame: 1126, endFrame: 1135},
    ],
  },
  {
    startFrame: 1135,
    endFrame: 1168,
    words: [
      {text: 'Early', startFrame: 1135, endFrame: 1146},
      {text: 'planners', startFrame: 1146, endFrame: 1158},
      {text: 'lock', startFrame: 1158, endFrame: 1164},
      {text: 'in', startFrame: 1164, endFrame: 1168},
    ],
  },
  {
    startFrame: 1168,
    endFrame: 1189,
    words: [
      {text: 'the', startFrame: 1168, endFrame: 1173},
      {text: 'base', startFrame: 1173, endFrame: 1181},
      {text: 'so', startFrame: 1181, endFrame: 1189},
    ],
  },
  {
    startFrame: 1189,
    endFrame: 1221,
    words: [
      {text: 'the', startFrame: 1189, endFrame: 1191},
      {text: 'plane', startFrame: 1191, endFrame: 1203},
      {text: 'can', startFrame: 1203, endFrame: 1208},
      {text: 'fly.', startFrame: 1208, endFrame: 1221},
    ],
  },
  {
    startFrame: 1221,
    endFrame: 1265,
    words: [
      {text: 'Urgent', startFrame: 1221, endFrame: 1233},
      {text: 'travelers', startFrame: 1233, endFrame: 1249},
      {text: 'absorb', startFrame: 1249, endFrame: 1260},
      {text: 'the', startFrame: 1260, endFrame: 1265},
    ],
  },
  {
    startFrame: 1265,
    endFrame: 1295,
    words: [
      {text: 'empty', startFrame: 1265, endFrame: 1274},
      {text: 'seat', startFrame: 1274, endFrame: 1281},
      {text: 'risk', startFrame: 1281, endFrame: 1290},
      {text: 'and', startFrame: 1290, endFrame: 1295},
    ],
  },
  {
    startFrame: 1295,
    endFrame: 1334,
    words: [
      {text: 'push', startFrame: 1295, endFrame: 1302},
      {text: 'the', startFrame: 1302, endFrame: 1307},
      {text: 'flight', startFrame: 1307, endFrame: 1319},
      {text: 'into', startFrame: 1319, endFrame: 1326},
      {text: 'profit.', startFrame: 1326, endFrame: 1334},
    ],
  },
];
