import transcript from '../../data/spotify-payout-math_transcript.json';

export const SPOTIFY_COMPOSITION_ID = 'DL-SpotifyPayoutMath';
export const SPOTIFY_WIDTH = 1920;
export const SPOTIFY_HEIGHT = 1080;
export const SPOTIFY_FPS = 30;
export const SPOTIFY_TAIL_BUFFER_FRAMES = 45; // 1.5s tail buffer

export const SPOTIFY_AUDIO_DURATION_SEC: number =
  typeof transcript.duration === 'number' && Number.isFinite(transcript.duration)
    ? transcript.duration
    : 236.29;

export const SPOTIFY_DURATION_IN_FRAMES =
  Math.ceil(SPOTIFY_AUDIO_DURATION_SEC * SPOTIFY_FPS) + SPOTIFY_TAIL_BUFFER_FRAMES;

interface WordEntry {
  readonly word: string;
  readonly start: number;
  readonly end: number;
  readonly startFrame: number;
  readonly endFrame: number;
}

const WORDS: readonly WordEntry[] = transcript.words;

function normalizeToken(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

const NORM_WORDS: readonly string[] = WORDS.map((w) => normalizeToken(w.word));

function findPhraseStartSec(
  phrases: readonly (readonly string[])[],
  minSec: number,
  fallbackRatio: number
): number {
  for (const tokens of phrases) {
    const normTargets = tokens.map(normalizeToken).filter(Boolean);
    if (normTargets.length === 0) continue;
    for (let i = 0; i <= NORM_WORDS.length - normTargets.length; i += 1) {
      const word = WORDS[i];
      if (!word || word.start < minSec) continue;
      let ok = true;
      for (let j = 0; j < normTargets.length; j += 1) {
        if (NORM_WORDS[i + j] !== normTargets[j]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        return Math.max(minSec, word.start);
      }
    }
  }
  return Math.max(minSec, SPOTIFY_AUDIO_DURATION_SEC * fallbackRatio);
}

export interface SceneSpan {
  readonly label: string;
  readonly startSec: number;
  readonly endSec: number;
  readonly startFrame: number;
  readonly durationInFrames: number;
}

function makeSpan(label: string, startSec: number, endSec: number): SceneSpan {
  const safeStart = Math.max(0, startSec);
  const safeEnd = Math.max(safeStart + 0.5, endSec);
  const startFrame = Math.round(safeStart * SPOTIFY_FPS);
  const endFrame = Math.round(safeEnd * SPOTIFY_FPS);
  return {
    label,
    startSec: Number(safeStart.toFixed(2)),
    endSec: Number(safeEnd.toFixed(2)),
    startFrame,
    durationInFrames: Math.max(1, endFrame - startFrame),
  };
}

function offsetFrom(baseSec: number, targetSec: number): number {
  return Math.max(0, Math.round((targetSec - baseSec) * SPOTIFY_FPS));
}

const totalEndSec = SPOTIFY_DURATION_IN_FRAMES / SPOTIFY_FPS;

const s1Start = 0;
const s2Start = findPhraseStartSec(
  [['most', 'people', 'picture'], ['picture', 'spotify']],
  10,
  0.072
);
const s3Start = findPhraseStartSec(
  [['here', 'is', 'what', 'actually'], ['what', 'actually', 'happens']],
  s2Start + 10,
  0.228
);
const s4Start = findPhraseStartSec(
  [['to', 'see', 'why', 'this', 'hits'], ['shrink', 'all', 'of', 'spotify']],
  s3Start + 18,
  0.348
);
const s5Start = findPhraseStartSec(
  [['stop', 'and', 'look', 'at'], ['stop', 'and', 'look']],
  s4Start + 45,
  0.635
);
const s6Start = findPhraseStartSec(
  [['and', 'it', 'gets', 'even', 'weirder'], ['even', 'weirder']],
  s5Start + 12,
  0.715
);
const s7Start = findPhraseStartSec(
  [['and', 'there', 'is', 'one', 'last', 'catch'], ['one', 'last', 'catch']],
  s6Start + 20,
  0.852
);
const s8Start = findPhraseStartSec(
  [['so', 'the', 'next', 'time', 'you', 'see'], ['next', 'time', 'you', 'see']],
  s7Start + 15,
  0.955
);

// Scene 1 sub-cues (tight 5-line hook)
const s1SpotifyChargeSec = findPhraseStartSec(
  [['spotify', 'pulls'], ['eleven', 'dollars'], ['11', '99']],
  0.4,
  0.005
);
const s1BankCircleSec = findPhraseStartSec(
  [['bank', 'account'], ['straight', 'out']],
  s1SpotifyChargeSec + 0.6,
  0.02
);
const s1ExpectationSec = findPhraseStartSec(
  [['you', 'think', 'that'], ['you', 'think']],
  s1BankCircleSec + 0.4,
  0.028
);
const s1ArtistsSec = findPhraseStartSec(
  [['pays', 'the', 'artists'], ['pays', 'the', 'artist'], ['the', 'artists'], ['the', 'artist'], ['artist', 'you'], ['artists', 'you']],
  s1ExpectationSec + 0.3,
  0.033
);
const s1ListenSec = findPhraseStartSec(
  [['actually', 'listen'], ['listen', 'to']],
  s1ArtistsSec + 0.3,
  0.038
);
const s1ItDoesNotSec = findPhraseStartSec(
  [['it', 'does', 'not'], ['does', 'not']],
  s1ListenSec + 0.4,
  0.043
);
const s1SuperstarSec = findPhraseStartSec(
  [['most', 'of', 'it'], ['goes', 'straight'], ['superstars']],
  s1ItDoesNotSec + 0.5,
  0.048
);
const s1ZeroPlaysSec = findPhraseStartSec(
  [['never', 'played'], ['played', 'once']],
  s1SuperstarSec + 0.6,
  0.056
);
const s1HereIsProofSec = findPhraseStartSec(
  [['here', 'is', 'the', 'proof'], ['the', 'proof']],
  s1ZeroPlaysSec + 0.4,
  0.062
);

// Scene 2 sub-cues
const s2UserCentricSec = findPhraseStartSec([['user', 'centric'], ['it', 'even', 'has', 'a', 'name']], s2Start + 5, 0.21);
const s2RedXSec = findPhraseStartSec([['and', 'spotify', 'does', 'not', 'use'], ['does', 'not', 'use']], s2UserCentricSec + 1, 0.22);

// Scene 3 sub-cues
const s3ThirtyPctSec = findPhraseStartSec([['first', 'spotify', 'keeps'], ['30']], s3Start + 1, 0.245);
const s3SeventyPctSec = findPhraseStartSec([['the', 'other', '70'], ['70']], s3ThirtyPctSec + 4, 0.278);
const s3BypassSec = findPhraseStartSec([['but', 'spotify', 'does', 'not', 'send'], ['does', 'not', 'send']], s3SeventyPctSec + 2, 0.302);
const s3BucketFillSec = findPhraseStartSec([['instead', 'they', 'dump'], ['giant', 'shared', 'bucket']], s3BypassSec + 2, 0.32);

// Scene 4 sub-cues
const s4PotSec = findPhraseStartSec([['total', 'pot'], ['16', '78']], s4Start + 6, 0.405);
const s4YouStreamsSec = findPhraseStartSec([['you', 'stream', '30'], ['normal', 'busy', 'month']], s4PotSec + 2, 0.43);
const s4MarcusStreamsSec = findPhraseStartSec([['marcus', 'is', 'a', 'heavy'], ['heavy', 'streamer']], s4YouStreamsSec + 3, 0.46);
const s4TotalCountSec = findPhraseStartSec([['1000', 'streams'], ['total', 'plays']], s4MarcusStreamsSec + 5, 0.515);
const s4ShareBarSec = findPhraseStartSec([['streamshare'], ['divides', 'the', 'bucket']], s4TotalCountSec + 1, 0.53);
const s4DrainLeftSec = findPhraseStartSec([['that', 'is', '3'], ['50', 'cents']], s4ShareBarSec + 4, 0.575);
const s4DrainRightSec = findPhraseStartSec([['taylor', 'swift', 'got', '97'], ['16', '28']], s4DrainLeftSec + 3, 0.608);

// Scene 5 sub-cues
const s5MarcusDeltaSec = findPhraseStartSec([['marcus', 'only', 'put'], ['pulled', 'out']], s5Start + 1, 0.65);
const s5RedArcSec = findPhraseStartSec([['where', 'did', 'the', 'extra'], ['7', '89']], s5MarcusDeltaSec + 3, 0.676);
const s5NinetyFourSec = findPhraseStartSec([['94'], ['ninety', 'four']], s5RedArcSec + 1, 0.695);

// Scene 6 sub-cues
const s6ThresholdSec = findPhraseStartSec([['30', 'seconds'], ['passes', '30']], s6Start + 1, 0.735);
const s6EminemSec = findPhraseStartSec([['play', 'eminems'], ['eminem']], s6ThresholdSec + 3, 0.768);
const s6ViralSec = findPhraseStartSec([['play', 'a', '2'], ['viral', 'pop', 'song']], s6EminemSec + 3, 0.798);
const s6BadgeSec = findPhraseStartSec([['nearly', '3', 'times'], ['3', 'times']], s6ViralSec + 2, 0.82);

// Scene 7 sub-cues
const s7WallSec = findPhraseStartSec([['since', '2024'], ['1000', 'streams']], s7Start + 0.5, 0.858);
const s7FriendSec = findPhraseStartSec([['if', 'your', 'friend'], ['friend', 'drops']], s7WallSec + 4, 0.885);
const s7LabelsSec = findPhraseStartSec([['even', 'the', 'money'], ['record', 'labels']], s7FriendSec + 4, 0.925);

// Scene 8 sub-cues
const s8PunchlineSec = findPhraseStartSec([['you', 'are', 'not', 'paying'], ['not', 'paying']], s8Start + 3, 0.972);
const s8SubsidizeSec = findPhraseStartSec([['you', 'are', 'subsidizing'], ['subsidizing']], s8PunchlineSec + 1, 0.982);
const s8EndCardSec = Math.max(s8SubsidizeSec + 2.4, SPOTIFY_AUDIO_DURATION_SEC - 0.8);

export const SPOTIFY_TIMELINE = {
  scenes: {
    scene1Hook: makeSpan('SCENE 01 • THE $11.99 CHARGE', s1Start, s2Start),
    scene2TipJar: makeSpan('SCENE 02 • THE TIP JAR MYTH', s2Start, s3Start),
    scene3SplitBucket: makeSpan('SCENE 03 • THE 70/30 BUCKET', s3Start, s4Start),
    scene4YouVsMarcus: makeSpan('SCENE 04 • YOU VS. MARCUS', s4Start, s5Start),
    scene5Hijack: makeSpan('SCENE 05 • THE $7.89 TRANSFER', s5Start, s6Start),
    scene6SongLength: makeSpan('SCENE 06 • SONG-LENGTH TRAP', s6Start, s7Start),
    scene7WallAndLabels: makeSpan('SCENE 07 • 1,000-STREAM RULE', s7Start, s8Start),
    scene8FinalReceipt: makeSpan('SCENE 08 • THE REAL RECEIPT', s8Start, totalEndSec),
  },
  cues: {
    // Scene 1 (tight 5-line hook)
    s1SpotifyChargeOffset: offsetFrom(s1Start, s1SpotifyChargeSec),
    s1BankCircleOffset: offsetFrom(s1Start, s1BankCircleSec),
    s1ExpectationOffset: offsetFrom(s1Start, s1ExpectationSec),
    s1ArtistsOffset: offsetFrom(s1Start, s1ArtistsSec),
    s1ListenOffset: offsetFrom(s1Start, s1ListenSec),
    s1ItDoesNotOffset: offsetFrom(s1Start, s1ItDoesNotSec),
    s1SuperstarOffset: offsetFrom(s1Start, s1SuperstarSec),
    s1ZeroPlaysOffset: offsetFrom(s1Start, s1ZeroPlaysSec),
    s1HereIsProofOffset: offsetFrom(s1Start, s1HereIsProofSec),
    // Scene 2
    s2UserCentricOffset: offsetFrom(s2Start, s2UserCentricSec),
    s2RedXOffset: offsetFrom(s2Start, s2RedXSec),
    // Scene 3
    s3ThirtyPctOffset: offsetFrom(s3Start, s3ThirtyPctSec),
    s3SeventyPctOffset: offsetFrom(s3Start, s3SeventyPctSec),
    s3BypassOffset: offsetFrom(s3Start, s3BypassSec),
    s3BucketFillOffset: offsetFrom(s3Start, s3BucketFillSec),
    // Scene 4
    s4PotOffset: offsetFrom(s4Start, s4PotSec),
    s4YouStreamsOffset: offsetFrom(s4Start, s4YouStreamsSec),
    s4MarcusStreamsOffset: offsetFrom(s4Start, s4MarcusStreamsSec),
    s4TotalCountOffset: offsetFrom(s4Start, s4TotalCountSec),
    s4ShareBarOffset: offsetFrom(s4Start, s4ShareBarSec),
    s4DrainLeftOffset: offsetFrom(s4Start, s4DrainLeftSec),
    s4DrainRightOffset: offsetFrom(s4Start, s4DrainRightSec),
    // Scene 5
    s5MarcusDeltaOffset: offsetFrom(s5Start, s5MarcusDeltaSec),
    s5RedArcOffset: offsetFrom(s5Start, s5RedArcSec),
    s5NinetyFourOffset: offsetFrom(s5Start, s5NinetyFourSec),
    // Scene 6
    s6ThresholdOffset: offsetFrom(s6Start, s6ThresholdSec),
    s6EminemOffset: offsetFrom(s6Start, s6EminemSec),
    s6ViralOffset: offsetFrom(s6Start, s6ViralSec),
    s6BadgeOffset: offsetFrom(s6Start, s6BadgeSec),
    // Scene 7
    s7WallOffset: offsetFrom(s7Start, s7WallSec),
    s7FriendOffset: offsetFrom(s7Start, s7FriendSec),
    s7LabelsOffset: offsetFrom(s7Start, s7LabelsSec),
    // Scene 8
    s8PunchlineOffset: offsetFrom(s8Start, s8PunchlineSec),
    s8SubsidizeOffset: offsetFrom(s8Start, s8SubsidizeSec),
    s8EndCardOffset: offsetFrom(s8Start, s8EndCardSec),
  },
  stills: {
    marcusHijack: Math.round((s5NinetyFourSec + 1.8) * SPOTIFY_FPS),
    songLengthRace: Math.round((s6BadgeSec + 1.5) * SPOTIFY_FPS),
    finalReceipt: Math.round((s8Start + 2.0) * SPOTIFY_FPS),
  },
} as const;
