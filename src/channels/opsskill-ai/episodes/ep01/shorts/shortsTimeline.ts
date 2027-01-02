import ep01Transcript from '../../../data/ep01_shorts_miles_transcript.json';

export const SHORTS_WIDTH = 1080;
export const SHORTS_HEIGHT = 1920;
export const SHORTS_FPS = 30;
export const SHORTS_AUDIO_FADE_FRAMES = 6;

export const SHORTS_SAFE_ZONE = {
  top: 160,
  bottom: 360,
  left: 70,
  right: 140,
} as const;

export const SHORT01_ID = 'OpsSkill-EP01-Short01-RhythmGraph';
export const SHORT02_ID = 'OpsSkill-EP01-Short02-30sFix';

export interface TranscriptWord {
  readonly start: number;
  readonly end: number;
  readonly word: string;
}

export interface ShortAudioSlice {
  readonly id: string;
  readonly label: string;
  readonly sourceStartSec: number;
  readonly sourceEndSec: number;
  readonly sourceStartFrame: number;
  readonly sourceEndFrame: number;
  readonly targetStartFrame: number;
  readonly durationInFrames: number;
  readonly firstWord: string;
  readonly lastWord: string;
}

export interface RemappedWord {
  readonly text: string;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly isFailWord: boolean;
}

export interface CaptionChunk {
  readonly id: string;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly words: readonly RemappedWord[];
}

export interface ShortTimelineSpec {
  readonly id: string;
  readonly title: string;
  readonly totalDurationInFrames: number;
  readonly totalDurationSec: number;
  readonly bridgeStartFrame: number;
  readonly midStillFrame: number;
  readonly slices: readonly ShortAudioSlice[];
  readonly captions: readonly CaptionChunk[];
}

const RAW_WORDS: readonly TranscriptWord[] = ep01Transcript.words as readonly TranscriptWord[];

const FAIL_WORD_PATTERN =
  /^(fail|fails|failed|robot|robots|robotic|trap|flat|buzzwords?|cheesy|fluff|hype|wrong|generic|fake|never|bad|worse|slop)$/i;

function normalizeDisplayText(input: string): string {
  // Clean Whisper accent/transcription artifacts strictly for burned-in caption display
  // (never mutates word timestamps or ep01_transcript.json).
  let s = input;
  const replacements: readonly [RegExp, string][] = [
    [/\bGive it a wee too,/gi, 'Giveaway #2:'],
    [/\bflats since flats sentence reading\./gi, 'flat sentence rhythm.'],
    [/\bone count\b/gi, 'word count'],
    [/\blength bits\./gi, 'length beat.'],
    [/\bYou really humans\b/gi, 'Real humans'],
    [/\bmatch on them,/gi, 'metronome,'],
    [/\bforward point,/gi, 'four-word point,'],
    [/\bstop shots\./gi, 'stop short.'],
    [/\bwelcome and few,/gi, 'workaround fails,'],
    [/\bcharity bit,/gi, 'ChatGPT,'],
    [/\bcoped with jagans\b/gi, 'corporate jargon'],
    [/\bA\s*\.D\.\s*let's dive in,/gi, '"Hey, let’s dive in,"'],
    [/\b10a,/gi, 'thin air,'],
    [/\bgive the model to you\b/gi, 'give the model'],
    [/\bReflection point\b/gi, 'real friction point'],
    [/\bone is that taking step,/gi, 'one exact next step.'],
    [/\band give them block\./gi, 'and Rhythm Lock.'],
    [/\boffice of date\b/gi, 'office update'],
    [/\bmarket significant milestone\b/gi, 'marked a significant milestone'],
    [/\bcore processing\b/gi, 'core processes'],
    [/\bcore functional\b/gi, 'cross-functional'],
    [/\bwe play the origin\b/gi, 'we patched the login'],
    [/\bprior existing\b/gi, 'prioritizing'],
    [/\bto move,/gi, 'tomorrow,'],
    [/\bwe are written on the latest sign of\b/gi, 'we’re waiting on legal sign-off'],
    [/\bTuesday as 2pm,/gi, 'Tuesday at 2 PM,'],
    [/\bthe main one launch,/gi, 'the May 1 launch.'],
    [/\bshota,\s*shapa,\s*zeubo,\s*sword,/gi, 'Shorter, sharper, zero buzzwords.'],
    [/\bnew pressing rule teach\./gi, 'who owns what next.'],
    [/\bChargibit Singh\b/gi, 'ChatGPT'],
  ];
  for (const [pattern, replacement] of replacements) {
    s = s.replace(pattern, replacement);
  }
  return s;
}

function buildDisplayTokenMap(words: readonly TranscriptWord[]): readonly string[] {
  // Replace multi-word phrases cleanly while keeping 1:1 token count aligned with word timings.
  const phraseRules: readonly {readonly match: readonly string[]; readonly out: readonly string[]}[] = [
    {match: ['give', 'it', 'a', 'wee', 'too'], out: ['Giveaway', '#2:', '', '', '']},
    {match: ['flats', 'since', 'flats', 'sentence', 'reading'], out: ['flat', 'sentence', 'rhythm.', '', '']},
    {match: ['one', 'count'], out: ['word', 'count']},
    {match: ['length', 'bits'], out: ['length', 'beat.']},
    {match: ['you', 'really', 'humans'], out: ['Real', 'humans', '']},
    {match: ['match', 'on', 'them'], out: ['metronome,', '', '']},
    {match: ['forward', 'point'], out: ['four-word', 'point,']},
    {match: ['stop', 'shots'], out: ['stop', 'short.']},
    {match: ['welcome', 'and', 'few'], out: ['workaround', 'fails,', '']},
    {match: ['charity', 'bit'], out: ['ChatGPT,', '']},
    {match: ['it\'s', 'swap'], out: ['It', 'swaps']},
    {match: ['coped', 'with', 'jagans'], out: ['corporate', 'jargon', '']},
    {match: ['a', '.d.'], out: ['“Hey,', '']},
    {match: ['same', 'robots'], out: ['same', 'robot.']},
    {match: ['formed', 'from', '10a'], out: ['prompt', 'from', 'thin air,']},
    {match: ['to', 'you'], out: ['', '']},
    {match: ['one', 'concrete,', 'one', 'concrete'], out: ['One', 'concrete', '', '']},
    {match: ['reflection', 'point'], out: ['friction', 'point']},
    {match: ['one', 'is', 'that', 'taking', 'step'], out: ['one', 'exact', 'next', 'step.', '']},
    {match: ['give', 'them', 'block'], out: ['Rhythm', 'Lock.', '']},
    {match: ['office', 'of', 'date'], out: ['office', 'update', '']},
    {match: ['market', 'significant'], out: ['marked a', 'significant']},
    {match: ['core', 'processing'], out: ['core', 'processes']},
    {match: ['core', 'functional'], out: ['cross-functional', '']},
    {match: ['we', 'play', 'the', 'origin'], out: ['we', 'patched', 'the', 'login']},
    {match: ['prior', 'existing'], out: ['prioritizing', '']},
    {match: ['to', 'move'], out: ['tomorrow,', '']},
    {match: ['we', 'are', 'written', 'on', 'the', 'latest', 'sign', 'of'], out: ['we’re', 'waiting', 'on', 'legal', 'sign-off', '', '', '']},
    {match: ['as', '2pm'], out: ['at', '2 PM,']},
    {match: ['main', 'one'], out: ['May', '1']},
    {match: ['shota', 'shapa', 'zeubo', 'sword'], out: ['Shorter,', 'sharper,', 'zero', 'buzzwords.']},
    {match: ['new', 'pressing', 'rule', 'teach'], out: ['who', 'owns', 'what', 'next.']},
  ];

  const clean = (w: string) => w.trim().toLowerCase().replace(/^[^a-z0-9'.]+|[^a-z0-9'.]+$/g, '');
  const tokens = words.map((w) => w.word.trim());
  const lower = tokens.map((t) => clean(t));

  for (const rule of phraseRules) {
    const mLen = rule.match.length;
    for (let i = 0; i <= lower.length - mLen; i += 1) {
      let ok = true;
      for (let j = 0; j < mLen; j += 1) {
        const expected = clean(rule.match[j] ?? '');
        if (lower[i + j] !== expected) {
          ok = false;
          break;
        }
      }
      if (ok) {
        for (let j = 0; j < mLen; j += 1) {
          tokens[i + j] = rule.out[j] ?? '';
          lower[i + j] = '__used__';
        }
      }
    }
  }

  // Handle single-word fallback cleanups
  return tokens.map((tok, idx) => {
    if (!tok) {
      return '';
    }
    if (lower[idx] === '__used__') {
      return tok;
    }
    return normalizeDisplayText(tok);
  });
}

function buildSlice(
  id: string,
  label: string,
  sourceStartSec: number,
  sourceEndSec: number,
  targetStartFrame: number
): {readonly slice: ShortAudioSlice; readonly words: readonly RemappedWord[]} {
  if (!Number.isFinite(sourceStartSec) || !Number.isFinite(sourceEndSec) || sourceEndSec <= sourceStartSec) {
    throw new Error(`Invalid slice bounds for ${id}: ${sourceStartSec} -> ${sourceEndSec}`);
  }
  const sourceStartFrame = Math.round(sourceStartSec * SHORTS_FPS);
  const sourceEndFrame = Math.round(sourceEndSec * SHORTS_FPS);
  const durationInFrames = sourceEndFrame - sourceStartFrame;
  if (durationInFrames <= 0) {
    throw new Error(`Slice ${id} must have positive frame duration.`);
  }

  const sliceWords = RAW_WORDS.filter((w) => w.start >= sourceStartSec - 0.02 && w.end <= sourceEndSec + 0.30);
  if (sliceWords.length === 0) {
    throw new Error(`No transcript words found in slice ${id} (${sourceStartSec}s -> ${sourceEndSec}s).`);
  }

  const displayTokens = buildDisplayTokenMap(sliceWords);
  const remapped: RemappedWord[] = [];

  for (let i = 0; i < sliceWords.length; i += 1) {
    const w = sliceWords[i];
    const display = displayTokens[i];
    if (!w || !display || display.trim().length === 0) {
      continue;
    }
    const relStart = Math.max(0, Math.round((w.start - sourceStartSec) * SHORTS_FPS));
    const relEnd = Math.min(durationInFrames, Math.max(relStart + 2, Math.round((w.end - sourceStartSec) * SHORTS_FPS)));
    const bare = display.replace(/[^a-zA-Z]/g, '');
    remapped.push({
      text: display,
      startFrame: targetStartFrame + relStart,
      endFrame: targetStartFrame + relEnd,
      isFailWord: FAIL_WORD_PATTERN.test(bare),
    });
  }

  const firstSliceWord = sliceWords[0];
  const lastSliceWord = sliceWords[sliceWords.length - 1];
  const slice: ShortAudioSlice = {
    id,
    label,
    sourceStartSec: Number(sourceStartSec.toFixed(2)),
    sourceEndSec: Number(sourceEndSec.toFixed(2)),
    sourceStartFrame,
    sourceEndFrame,
    targetStartFrame,
    durationInFrames,
    firstWord: remapped[0]?.text ?? firstSliceWord?.word.trim() ?? '',
    lastWord: remapped[remapped.length - 1]?.text ?? lastSliceWord?.word.trim() ?? '',
  };

  return {slice, words: remapped};
}

function groupIntoCaptionChunks(shortId: string, words: readonly RemappedWord[]): readonly CaptionChunk[] {
  const chunks: CaptionChunk[] = [];
  const TARGET_MAX = 4;
  const HARD_MAX = 5;
  let current: RemappedWord[] = [];

  const flush = () => {
    const first = current[0];
    const last = current[current.length - 1];
    if (!first || !last) {
      return;
    }
    chunks.push({
      id: `${shortId}-cap-${chunks.length}`,
      startFrame: first.startFrame,
      endFrame: last.endFrame + 4,
      words: current,
    });
    current = [];
  };

  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    if (!w) {
      continue;
    }
    if (current.length > 0) {
      const prev = current[current.length - 1];
      if (prev && w.startFrame - prev.endFrame > 14) {
        flush();
      }
    }
    current.push(w);

    const endsSentence = /[.?!:]$/.test(w.text);
    const endsClause = /[,;]$/.test(w.text);
    const nextExists = i < words.length - 1;
    const remaining = words.length - 1 - i;

    if (
      (endsSentence && current.length >= 2) ||
      (endsClause && current.length >= 3) ||
      (current.length >= TARGET_MAX && (!nextExists || remaining >= 2)) ||
      current.length >= HARD_MAX
    ) {
      flush();
    }
  }
  flush();

  if (chunks.length === 0) {
    throw new Error(`Caption chunk builder produced zero chunks for ${shortId}.`);
  }

  // Prevent overlapping adjacent chunk endFrames
  return chunks.map((chunk, idx) => {
    const next = chunks[idx + 1];
    const safeEnd = next ? Math.min(chunk.endFrame, Math.max(chunk.startFrame + 3, next.startFrame)) : chunk.endFrame;
    return {...chunk, endFrame: safeEnd};
  });
}

// =====================================================================
// SHORT #1: "The Hidden Graph That Exposes Every AI Paragraph"
// =====================================================================
const BRIDGE_DURATION_FRAMES = 90; // 3.0s bridge card tail

const s1a = buildSlice('short01-a', 'Tell #2: Flat Sentence Rhythm', 0.0, 29.2, 0);
const s1b = buildSlice(
  'short01-b',
  'Failed Workaround: Make It Sound Human',
  29.2,
  43.63,
  s1a.slice.durationInFrames
);
const s1BridgeStart = s1a.slice.durationInFrames + s1b.slice.durationInFrames;
const s1TotalFrames = s1BridgeStart + BRIDGE_DURATION_FRAMES;

export const SHORT01_TIMELINE: ShortTimelineSpec = {
  id: SHORT01_ID,
  title: 'The Hidden Graph That Exposes Every AI Paragraph',
  totalDurationInFrames: s1TotalFrames,
  totalDurationSec: Number((s1TotalFrames / SHORTS_FPS).toFixed(2)),
  bridgeStartFrame: s1BridgeStart,
  midStillFrame: 690,
  slices: [s1a.slice, s1b.slice],
  captions: groupIntoCaptionChunks(SHORT01_ID, [...s1a.words, ...s1b.words]),
};

export const SHORT01_CUES = {
  chartStartFrame: 90,
  aiBarsStartFrame: Math.max(90, Math.round(10.42 * SHORTS_FPS)),
  humanBarsStartFrame: Math.max(90, Math.round(20.74 * SHORTS_FPS)),
  failCutStartFrame: s1b.slice.targetStartFrame,
  failReplyOffsetFrame: Math.round((36.67 - 29.2) * SHORTS_FPS),
  failStampOffsetFrame: Math.round((41.54 - 29.2) * SHORTS_FPS),
  bridgeStartFrame: s1BridgeStart,
} as const;

// =====================================================================
// SHORT #2: "Fix Robotic AI Emails in 30 Seconds"
// =====================================================================
const s2a = buildSlice('short02-a', 'Step 1 (3 Raw Anchors) + Step 2 (Voice Lock)', 43.63, 61.3, 0);
const s2b = buildSlice(
  'short02-b',
  'Live Before/After Office Update Diff',
  61.3,
  89.3,
  s2a.slice.durationInFrames
);
const s2BridgeStart = s2a.slice.durationInFrames + s2b.slice.durationInFrames;
const s2TotalFrames = s2BridgeStart + BRIDGE_DURATION_FRAMES;

export const SHORT02_TIMELINE: ShortTimelineSpec = {
  id: SHORT02_ID,
  title: 'Fix Robotic AI Emails in 30 Seconds',
  totalDurationInFrames: s2TotalFrames,
  totalDurationSec: Number((s2TotalFrames / SHORTS_FPS).toFixed(2)),
  bridgeStartFrame: s2BridgeStart,
  midStillFrame: 1050,
  slices: [s2a.slice, s2b.slice],
  captions: groupIntoCaptionChunks(SHORT02_ID, [...s2a.words, ...s2b.words]),
};

export const SHORT02_CUES = {
  checklistStartFrame: 90,
  step2HighlightFrame: Math.round((58.74 - 43.63) * SHORTS_FPS),
  diffStartFrame: s2b.slice.targetStartFrame,
  beforeCardFrame: s2b.slice.targetStartFrame + Math.round((65.62 - 61.3) * SHORTS_FPS),
  afterCardFrame: s2b.slice.targetStartFrame + Math.round((72.72 - 61.3) * SHORTS_FPS),
  passBadgeFrame: s2b.slice.targetStartFrame + Math.round((87.04 - 61.3) * SHORTS_FPS),
  bridgeStartFrame: s2BridgeStart,
} as const;
