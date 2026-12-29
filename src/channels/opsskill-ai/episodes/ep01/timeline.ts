import ep01Transcript from '../../data/ep01_transcript.json';

export const EP01_ID = 'OpsSkill-EP01-AIWriting';
export const EP01_WIDTH = 1920;
export const EP01_HEIGHT = 1080;
export const EP01_FPS = 30;
export const EP01_TAIL_BUFFER_SEC = 1.5;

// Exact duration of assets/opsskill-ai/ep01/voiceover_clean.wav verified via ffprobe: 421.519333s
export const EP01_AUDIO_DURATION_SEC: number =
  typeof ep01Transcript.duration === 'number' && Number.isFinite(ep01Transcript.duration)
    ? ep01Transcript.duration
    : 421.519333;

export const EP01_DURATION_IN_FRAMES = Math.ceil(
  (EP01_AUDIO_DURATION_SEC + EP01_TAIL_BUFFER_SEC) * EP01_FPS
);

interface TranscriptSegment {
  readonly id: number;
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

const SEGMENTS: readonly TranscriptSegment[] = ep01Transcript.segments;

export interface TimeSpan {
  readonly startSec: number;
  readonly endSec: number;
  readonly startFrame: number;
  readonly durationInFrames: number;
}

function findSegmentStart(
  patterns: readonly RegExp[],
  minSec: number,
  fallbackSec: number
): number {
  for (const seg of SEGMENTS) {
    if (seg.start < minSec) {
      continue;
    }
    const text = seg.text;
    for (const re of patterns) {
      if (re.test(text)) {
        return Math.max(minSec, seg.start);
      }
    }
  }
  return Math.max(minSec, fallbackSec);
}

function makeSpan(startSec: number, endSec: number): TimeSpan {
  const safeStart = Math.max(0, startSec);
  const safeEnd = Math.max(safeStart + 0.5, endSec);
  const startFrame = Math.round(safeStart * EP01_FPS);
  const endFrame = Math.round(safeEnd * EP01_FPS);
  return {
    startSec: Number(safeStart.toFixed(2)),
    endSec: Number(safeEnd.toFixed(2)),
    startFrame,
    durationInFrames: Math.max(1, endFrame - startFrame),
  };
}

function offsetFrom(baseSec: number, targetSec: number): number {
  return Math.max(0, Math.round((targetSec - baseSec) * EP01_FPS));
}

const totalEndSec = EP01_DURATION_IN_FRAMES / EP01_FPS;

// Primary beat boundaries matched against ep01_transcript.json
const beat1Start = 0;
const beat2Start = findSegmentStart([/3 pieces of writing/i, /example 1/i], 20, 30.48);
const beat3Start = findSegmentStart([/exact 5/i, /five tails/i, /5 tails/i], beat2Start + 20, 88.64);
const beat4Start = findSegmentStart([/paid humanizer/i, /working system/i, /three step/i], beat3Start + 60, 215.70);
const beat5Start = findSegmentStart([/humanizer websites/i, /vetted/i], beat4Start + 80, 366.56);

// Beat 1 sub-cues (exact spoken moments)
const b1StampSec = findSegmentStart([/3 seconds/i, /spot an ai/i], 2, 4.80);
const b1ModelsSec = findSegmentStart([/not because of one magic/i], 7, 9.08);
const b1HabitsSec = findSegmentStart([/shares 5 robotic/i], 13, 15.14);
const b1OverviewSec = findSegmentStart([/today, i'm going to show/i], 17, 18.86);
const b1ThreeStepSec = findSegmentStart([/makes your writing/i, /3-5,000/i], 23, 25.00);

// Beat 2 sub-cues
const b2Ex1Sec = findSegmentStart([/example 1/i, /student/i], beat2Start, 35.20);
const b2Ex2Sec = findSegmentStart([/example 2/i, /follow-up email/i], b2Ex1Sec + 8, 50.58);
const b2Ex3Sec = findSegmentStart([/example 3/i, /project update/i], b2Ex2Sec + 8, 65.52);
const b2SummarySec = findSegmentStart([/on the surface/i, /tune out/i], b2Ex3Sec + 8, 79.88);

// Beat 3 sub-cues (5 Giveaways + exact Tell #2 AI vs Human bar cues + Failed Workaround)
const b3Tell1Sec = findSegmentStart([/rapidly evolving landscape/i, /essay and email again/i], beat3Start, 97.56);
const b3Tell2Sec = findSegmentStart([/sentence reading|sentence rhythm|19 words/i, /give it a wee too/i], b3Tell1Sec + 10, 115.52);
const b3Tell2AiBarsSec = findSegmentStart([/19 words/i], b3Tell2Sec, 127.18);
const b3Tell2HumanBarsSec = findSegmentStart([/humans don't write/i, /match on them/i], b3Tell2AiBarsSec + 6, 138.00);
const b3Tell3Sec = findSegmentStart([/streamline processing|optimizing timelines/i, /office of this/i], b3Tell2HumanBarsSec + 5, 146.88);
const b3Tell4Sec = findSegmentStart([/fake contrast/i, /give it a wee\s*four|four\./i], b3Tell3Sec + 10, 162.72);
const b3Tell5Sec = findSegmentStart([/zero real anchors/i, /five,/i], b3Tell4Sec + 12, 185.00);
const b3FailSec = findSegmentStart([/popular welcome|make it sound more human/i], b3Tell5Sec + 10, 202.66);

// Beat 4 sub-cues (exact Step 2 rule highlights, Diff #1/#2 Before->After, Step 3 ticks)
const b4Step1Sec = findSegmentStart([/concrete/i, /before asked/i], beat4Start + 6, 231.20);
const b4Step2Sec = findSegmentStart([/step two/i, /voice and give/i], b4Step1Sec + 10, 249.06);
const b4Diff1Sec = findSegmentStart([/friday office|watch what happens/i, /those two steps/i], b4Step2Sec + 18, 282.50);
const b4Diff1AfterSec = findSegmentStart([/after, we play|onboarding|timetable bug/i], b4Diff1Sec + 6, 293.58);
const b4Diff1CheckSec = findSegmentStart([/any manager reading/i, /shota/i], b4Diff1AfterSec + 10, 310.70);
const b4Diff2Sec = findSegmentStart([/student.*essay|essay into/i], b4Diff1Sec + 20, 316.20);
const b4Diff2AfterSec = findSegmentStart([/after, remote work/i, /bloom 2022/i], b4Diff2Sec + 4, 324.14);
const b4Step3Sec = findSegmentStart([/20-second|read allows/i, /before you submit/i], b4Diff2AfterSec + 15, 344.50);

// Beat 5 sub-cues (Verdict rows + Free Blueprint #02 + Next Video + Subscribe screenshot!)
const b5Row2Sec = findSegmentStart([/make it sound human/i, /one liner/i], beat5Start + 5, 375.86);
const b5Row3Sec = findSegmentStart([/reading block|use it/i, /20-second codes/i], b5Row2Sec + 4, 382.82);
const b5BlueprintSec = findSegmentStart([/copypiece|blacklist|description below/i], b5Row3Sec + 6, 392.78);
const b5NextVidSec = findSegmentStart([/next video/i], b5BlueprintSec + 8, 405.18);
const b5SubscribeSec = findSegmentStart([/subscribe/i, /don't miss it/i], b5NextVidSec + 4, 413.50);

export const EP01_TIMELINE = {
  beats: {
    beat1Hook: makeSpan(beat1Start, beat2Start),
    beat2RealInputs: makeSpan(beat2Start, beat3Start),
    beat3FiveGiveaways: makeSpan(beat3Start, beat4Start),
    beat4ThreeStepFilter: makeSpan(beat4Start, beat5Start),
    beat5VerdictEndCard: makeSpan(beat5Start, totalEndSec),
  },
  cues: {
    // Beat 1
    b1StampOffsetFrame: offsetFrom(beat1Start, b1StampSec),
    b1ModelsOffsetFrame: offsetFrom(beat1Start, b1ModelsSec),
    b1HabitsOffsetFrame: offsetFrom(beat1Start, b1HabitsSec),
    b1OverviewOffsetFrame: offsetFrom(beat1Start, b1OverviewSec),
    b1ThreeStepOffsetFrame: offsetFrom(beat1Start, b1ThreeStepSec),
    // Beat 2
    b2Ex1OffsetFrame: offsetFrom(beat2Start, b2Ex1Sec),
    b2Ex2OffsetFrame: offsetFrom(beat2Start, b2Ex2Sec),
    b2Ex3OffsetFrame: offsetFrom(beat2Start, b2Ex3Sec),
    b2SummaryOffsetFrame: offsetFrom(beat2Start, b2SummarySec),
    // Beat 3
    b3Tell1OffsetFrame: offsetFrom(beat3Start, b3Tell1Sec),
    b3Tell2OffsetFrame: offsetFrom(beat3Start, b3Tell2Sec),
    b3Tell2AiBarsOffsetFrame: offsetFrom(beat3Start, b3Tell2AiBarsSec),
    b3Tell2HumanBarsOffsetFrame: offsetFrom(beat3Start, b3Tell2HumanBarsSec),
    b3Tell3OffsetFrame: offsetFrom(beat3Start, b3Tell3Sec),
    b3Tell4OffsetFrame: offsetFrom(beat3Start, b3Tell4Sec),
    b3Tell5OffsetFrame: offsetFrom(beat3Start, b3Tell5Sec),
    b3FailOffsetFrame: offsetFrom(beat3Start, b3FailSec),
    // Beat 4
    b4Step1OffsetFrame: offsetFrom(beat4Start, b4Step1Sec),
    b4Step2OffsetFrame: offsetFrom(beat4Start, b4Step2Sec),
    b4Step2Rule1OffsetFrame: offsetFrom(beat4Start, 255.0),
    b4Step2Rule2OffsetFrame: offsetFrom(beat4Start, 263.5),
    b4Step2Rule3OffsetFrame: offsetFrom(beat4Start, 270.5),
    b4Step2Rule4OffsetFrame: offsetFrom(beat4Start, 276.8),
    b4Diff1OffsetFrame: offsetFrom(beat4Start, b4Diff1Sec),
    b4Diff1AfterOffsetFrame: offsetFrom(beat4Start, b4Diff1AfterSec),
    b4Diff1CheckOffsetFrame: offsetFrom(beat4Start, b4Diff1CheckSec),
    b4Diff2OffsetFrame: offsetFrom(beat4Start, b4Diff2Sec),
    b4Diff2AfterOffsetFrame: offsetFrom(beat4Start, b4Diff2AfterSec),
    b4Step3OffsetFrame: offsetFrom(beat4Start, b4Step3Sec),
    b4Step3Tick1OffsetFrame: offsetFrom(beat4Start, 352.8),
    b4Step3Tick2OffsetFrame: offsetFrom(beat4Start, 356.5),
    b4Step3Tick3OffsetFrame: offsetFrom(beat4Start, 359.5),
    // Beat 5
    b5Row2OffsetFrame: offsetFrom(beat5Start, b5Row2Sec),
    b5Row3OffsetFrame: offsetFrom(beat5Start, b5Row3Sec),
    b5BlueprintOffsetFrame: offsetFrom(beat5Start, b5BlueprintSec),
    b5NextVidOffsetFrame: offsetFrom(beat5Start, b5NextVidSec),
    b5SubscribeOffsetFrame: offsetFrom(beat5Start, b5SubscribeSec),
  },
  stillFrames: {
    hookScan: 96,
    rhythmChart: Math.round((b3Tell2HumanBarsSec + 5.5) * EP01_FPS),
    diff: Math.round((b4Diff1CheckSec + 1.5) * EP01_FPS),
    verdict: Math.round((b5Row3Sec + 4.0) * EP01_FPS),
    subscribe: Math.round((b5SubscribeSec + 3.0) * EP01_FPS),
  },
} as const;
