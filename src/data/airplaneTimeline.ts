import rawTranscript from './transcript.json';
import type {TranscriptData, TranscriptWord} from './transcriptTypes';

export const TRANSCRIPT = rawTranscript as unknown as TranscriptData;

export const EXPLAINER_FPS = 30;
export const EXPLAINER_WIDTH = 1920;
export const EXPLAINER_HEIGHT = 1080;
export const EXPLAINER_DURATION_IN_FRAMES = TRANSCRIPT.isFallbackTiming
  ? 7500
  : Math.max(451, TRANSCRIPT.durationInFrames);

export const SHORT_FPS = 30;
export const SHORT_WIDTH = 1080;
export const SHORT_HEIGHT = 1920;
export const SHORT_DURATION_IN_FRAMES = 48 * SHORT_FPS; // 1440 frames (~48s)

function secToFrame(sec: number): number {
  return Math.max(0, Math.min(EXPLAINER_DURATION_IN_FRAMES - 1, Math.round(sec * EXPLAINER_FPS)));
}

function findCueSec(patterns: readonly RegExp[], minSec: number, maxSec: number, fallbackSec: number): number {
  if (TRANSCRIPT.isFallbackTiming) {
    return fallbackSec;
  }
  for (const seg of TRANSCRIPT.segments) {
    if (seg.start < minSec || seg.start > maxSec) {
      continue;
    }
    for (const re of patterns) {
      if (re.test(seg.text)) {
        return seg.start;
      }
    }
  }
  return fallbackSec;
}

function findWordSec(pattern: RegExp, minSec: number, maxSec: number, fallbackSec: number): number {
  if (TRANSCRIPT.isFallbackTiming) {
    return fallbackSec;
  }
  for (const w of TRANSCRIPT.words) {
    if (w.start < minSec || w.start > maxSec) {
      continue;
    }
    if (pattern.test(w.word)) {
      return w.start;
    }
  }
  return fallbackSec;
}

// Re-synced to Phonon 31M (voice: Miles, Apache 2.0) + whisper.cpp base.en transcript
// (245.08s / 7,398 frames @ 30 FPS; Act 1 ends at 14.96s / Act 2 starts at 15.28s)
const isFallback = TRANSCRIPT.isFallbackTiming;

// Act 1 word-exact 3-beat clutter-free hook cues
const seat14BPricePopSec = findWordSec(/680|six|14b/i, 0.0, 2.5, isFallback ? 0.5 : 0.72);
const seat14APricePopSec = findWordSec(/14a|140/i, seat14BPricePopSec + 1.0, 6.5, isFallback ? 4.2 : 4.51);
const sameTagSec = findWordSec(/same|legroom/i, seat14APricePopSec + 0.8, 8.5, isFallback ? 6.5 : 6.64);
const beat2StartSec = findWordSec(/you'd|swear|cheating|airline/i, sameTagSec + 1.0, 11.5, isFallback ? 8.5 : 8.60);
const theyreNotStampSec = findWordSec(/they're|not/i, beat2StartSec + 1.2, 13.5, isFallback ? 10.6 : 10.68);
const beat3StartSec = findWordSec(/remove|10|ten|expensive/i, theyreNotStampSec + 0.2, 15.0, isFallback ? 11.2 : 11.20);
const losingMoneyStampSec = findWordSec(/loses|money/i, beat3StartSec + 1.5, 18.0, isFallback ? 14.4 : 14.55);

// Act 2–4 segment-exact cues
const act2StartSec = isFallback ? 15.28 : findWordSec(/^to$/i, losingMoneyStampSec + 0.1, 21.0, findCueSec([/to see why|forget ticket/i], 14.5, 21.0, 15.28));
const receiptStartSec = findCueSec([/before a single|already locked/i], act2StartSec + 5, act2StartSec + 14, isFallback ? 24 : 23.92);
const total32400Sec = findCueSec([/32,?400|total operating/i], receiptStartSec, receiptStartSec + 14, isFallback ? 33 : 33.04);
const avg180Sec = findCueSec([/divide that|\$180|each one cost/i], total32400Sec, total32400Sec + 10, isFallback ? 37 : 37.24);
const flatStressStartSec = findCueSec([/first trap|flat fare|why not sell/i], avg180Sec + 3, avg180Sec + 14, isFallback ? 43 : 43.32);
const flat180Sec = findCueSec([/25,?200|7,?200|pack every/i], flatStressStartSec + 2, flatStressStartSec + 14, isFallback ? 49 : 49.20);
const flat153Sec = findCueSec([/85%|153 passengers|27 empty/i], flat180Sec + 3, flat180Sec + 16, isFallback ? 58 : 58.75);
const breakEven211Sec = findCueSec([/10,?980|211\.76/i], flat153Sec + 2, flat153Sec + 14, isFallback ? 68 : 69.80);
const spoilageSec = findCueSec([/two brutal|empty seat at pushback|spoilage/i], breakEven211Sec + 3, breakEven211Sec + 15, isFallback ? 74 : 74.32);
const dilutionSec = findCueSec([/gladly pay|\$680.*\$540|dilution/i], spoilageSec + 3, spoilageSec + 15, isFallback ? 81 : 81.16);

const act3StartSec = findCueSec([/revenue management|solves both/i], dilutionSec + 3, dilutionSec + 16, isFallback ? 89 : 89.20);
const bucketQSec = findCueSec([/bucket queue opens|90 to 45|promo seats/i], act3StartSec + 5, act3StartSec + 20, isFallback ? 102 : 101.92);
const bucketQLockSec = findCueSec([/shuts off|hit the cap/i], bucketQSec + 6, bucketQSec + 20, isFallback ? 113 : 113.92);
const bucketKSec = findCueSec([/bucket k|50 seats|\$175/i], bucketQLockSec + 2, bucketQLockSec + 14, isFallback ? 120 : 120.52);
const bucketMSec = findCueSec([/bucket m|three weeks|30 seats|\$230/i], bucketKSec + 6, bucketKSec + 18, isFallback ? 131 : 131.5);
const bucketBSec = findCueSec([/bucket b|18 flexible|\$360/i], bucketMSec + 8, bucketMSec + 22, isFallback ? 147 : 146.88);
const pause143Sec = findCueSec([/scoreboard|143 people|three days before/i], bucketBSec + 3, bucketBSec + 14, isFallback ? 153 : 153.2);
const bucketYSec = findCueSec([/final 10|bucket y|\$680 each/i], pause143Sec + 6, pause143Sec + 18, isFallback ? 164 : 164.48);
const seat148Sec = findCueSec([/five seats in|148|\$570 short/i], bucketYSec + 2, bucketYSec + 12, isFallback ? 169 : 169.47);
const seat149Sec = findCueSec([/149|sixth last|flips this flight/i], seat148Sec + 1, seat148Sec + 10, isFallback ? 173 : 173.40);
const seat153Sec = findCueSec([/27 empty|35,?230|door closes/i], seat149Sec + 2, seat149Sec + 14, isFallback ? 179 : 180.04);

const act4StartSec = findCueSec([/side-by-side|ridiculous/i], seat153Sec + 8, seat153Sec + 22, isFallback ? 194 : 194.5);
const delta500Sec = findCueSec([/\$500 more|35 fewer/i], act4StartSec + 10, act4StartSec + 24, isFallback ? 211 : 211.52);
const payoffSec = findCueSec([/14a isn't cheap|out of kindness/i], delta500Sec + 1, delta500Sec + 12, isFallback ? 214 : 214.40);
const teaserSec = findCueSec([/0% interest|zero percent|pay later|checkout screen/i], payoffSec + 12, Math.max(payoffSec + 16, TRANSCRIPT.durationSec - 1), isFallback ? 233 : 234.12);
const subscribeSec = findCueSec([/subscribe|don't miss that breakdown/i], teaserSec + 2, Math.max(teaserSec + 4, TRANSCRIPT.durationSec - 0.5), isFallback ? 241 : 240.68);

export const EXPLAINER_TIMELINE = {
  acts: {
    act1: {startFrame: 0, endFrame: secToFrame(act2StartSec)},
    act2: {startFrame: secToFrame(act2StartSec), endFrame: secToFrame(act3StartSec)},
    act3: {startFrame: secToFrame(act3StartSec), endFrame: secToFrame(act4StartSec)},
    act4: {startFrame: secToFrame(act4StartSec), endFrame: EXPLAINER_DURATION_IN_FRAMES},
  },
  cues: {
    // Act 1 — word-exact 3-beat decluttered Miles hook (0.00s - 14.96s)
    beat1Start: 0,
    seat14BPricePop: secToFrame(seat14BPricePopSec),
    seat14APricePop: secToFrame(seat14APricePopSec),
    sameTagFrame: secToFrame(sameTagSec),
    beat2Start: secToFrame(beat2StartSec),
    theyreNotStampFrame: secToFrame(theyreNotStampSec),
    beat3Start: secToFrame(beat3StartSec),
    losingMoneyStampFrame: Math.max(secToFrame(beat3StartSec) + 36, secToFrame(losingMoneyStampSec) - 10),

    // Act 2
    wireframeStart: secToFrame(act2StartSec),
    receiptStart: secToFrame(receiptStartSec),
    receiptTotal: secToFrame(total32400Sec),
    avg180Start: secToFrame(avg180Sec),
    flatStressStart: secToFrame(flatStressStartSec),
    flat180Bar: secToFrame(flat180Sec),
    flat153Bar: secToFrame(flat153Sec),
    breakEven211Bar: secToFrame(breakEven211Sec),
    spoilageStart: secToFrame(spoilageSec),
    dilutionStart: secToFrame(dilutionSec),
    bothTrapsStart: secToFrame(Math.min(act3StartSec - 2.5, dilutionSec + 5.2)),

    // Act 3
    timelineIntro: secToFrame(act3StartSec),
    bucketQStart: secToFrame(bucketQSec),
    bucketQLock: secToFrame(bucketQLockSec),
    bucketKStart: secToFrame(bucketKSec),
    bucketMStart: secToFrame(bucketMSec),
    bucketBStart: secToFrame(bucketBSec),
    pause143Start: secToFrame(pause143Sec),
    bucketYStart: secToFrame(bucketYSec),
    seat148Frame: secToFrame(seat148Sec),
    seat149Frame: secToFrame(seat149Sec),
    seat153Frame: secToFrame(seat153Sec),

    // Act 4
    comparisonStart: secToFrame(act4StartSec),
    delta500Frame: secToFrame(delta500Sec),
    payoffStart: secToFrame(payoffSec),
    teaserStart: secToFrame(teaserSec),
    subscribeStart: secToFrame(subscribeSec),
  },
} as const;

export function getActiveTranscriptSegment(frame: number): string {
  const seg = TRANSCRIPT.segments.find((s) => frame >= s.startFrame && frame <= s.endFrame);
  return seg?.text ?? '';
}

export function getWordsInRange(startFrame: number, endFrame: number): readonly TranscriptWord[] {
  return TRANSCRIPT.words.filter((w) => w.endFrame >= startFrame && w.startFrame <= endFrame);
}

export interface ShortCaptionChunk {
  readonly startFrame: number;
  readonly endFrame: number;
  readonly words: readonly string[];
  readonly accentWordIndex: number;
}

const SHORT_SCRIPT_CHUNKS: readonly {
  readonly startSec: number;
  readonly endSec: number;
  readonly text: string;
  readonly accent: number;
}[] = [
  {startSec: 0.0, endSec: 2.6, text: 'Two identical airplane seats.', accent: 2},
  {startSec: 2.6, endSec: 5.2, text: 'Seat 14A costs $140.', accent: 3},
  {startSec: 5.2, endSec: 7.8, text: 'Seat 14B costs $680.', accent: 3},
  {startSec: 7.8, endSec: 10.2, text: 'Not random price gouging.', accent: 3},
  {startSec: 10.2, endSec: 12.6, text: "It's seat-map math.", accent: 1},
  {startSec: 12.6, endSec: 15.8, text: 'Fixed cost: $32,400 upfront.', accent: 2},
  {startSec: 15.8, endSec: 19.0, text: '143 seats already sold.', accent: 0},
  {startSec: 19.0, endSec: 22.0, text: 'Still losing $3,970.', accent: 2},
  {startSec: 22.0, endSec: 25.0, text: 'Then Bucket Y opens:', accent: 2},
  {startSec: 25.0, endSec: 27.6, text: 'Last 10 seats at $680.', accent: 4},
  {startSec: 27.6, endSec: 30.2, text: 'Seat #148: still -$570.', accent: 3},
  {startSec: 30.2, endSec: 33.4, text: 'Seat #149 flips +$110!', accent: 3},
  {startSec: 33.4, endSec: 36.4, text: '45 cheap seats: $6,300.', accent: 3},
  {startSec: 36.4, endSec: 39.6, text: '10 late seats: $6,800.', accent: 3},
  {startSec: 39.6, endSec: 43.0, text: '+$500 from 35 fewer!', accent: 0},
  {startSec: 43.0, endSec: 48.0, text: 'Watch full 4-Act breakdown.', accent: 2},
];

export const SHORT_CAPTIONS: readonly ShortCaptionChunk[] = SHORT_SCRIPT_CHUNKS.map((c) => ({
  startFrame: Math.round(c.startSec * SHORT_FPS),
  endFrame: Math.round(c.endSec * SHORT_FPS),
  words: c.text.split(' '),
  accentWordIndex: c.accent,
}));
