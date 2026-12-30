import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import rough from 'roughjs';
import transcript from '../../../data/spotify-payout-math_transcript.json';
import {INK_SHADOW, ROUGH_DEFAULTS, SPOTIFY_THEME, TABULAR_NUMS} from '../theme';

export interface CaptionWord {
  readonly word: string;
  readonly start: number;
  readonly end: number;
  readonly startFrame: number;
  readonly endFrame: number;
}

export interface PaperKineticCaptionsProps {
  readonly words?: readonly CaptionWord[];
  readonly startOffsetFrames?: number;
  readonly bottom?: number;
  readonly left?: number;
  readonly right?: number;
  readonly fontSize?: number;
}

interface CaptionChunk {
  readonly startFrame: number;
  readonly endFrame: number;
  readonly words: readonly CaptionWord[];
}

function buildChunks(words: readonly CaptionWord[], minSize = 3, maxSize = 5): readonly CaptionChunk[] {
  const chunks: CaptionChunk[] = [];
  let bucket: CaptionWord[] = [];

  const flush = (): void => {
    if (bucket.length === 0) return;
    const first = bucket[0];
    const last = bucket[bucket.length - 1];
    if (first && last) {
      chunks.push({
        startFrame: first.startFrame,
        endFrame: Math.max(first.startFrame + 6, last.endFrame),
        words: bucket,
      });
    }
    bucket = [];
  };

  for (const w of words) {
    const prev = bucket[bucket.length - 1];
    if (prev && w.start - prev.end > 0.55) {
      flush();
    }
    bucket.push(w);
    const endsSentence = /[.?!]$/.test(w.word.trim());
    if (bucket.length >= maxSize || (endsSentence && bucket.length >= minSize)) {
      flush();
    }
  }
  flush();
  return chunks;
}

function classifyWordHighlight(rawWord: string): {
  readonly bg: string;
  readonly color: string;
  readonly isMoney: boolean;
} {
  const cleaned = rawWord.toLowerCase().replace(/[^a-z0-9.$]+/g, '');
  if (/7\.89|0\.00|^\$8$|^zero$/.test(cleaned)) {
    return {
      bg: SPOTIFY_THEME.colors.crimsonWash,
      color: SPOTIFY_THEME.colors.crimson,
      isMoney: true,
    };
  }
  if (/^\$|^11\.?99$|^8\.?39$|^3\.?60$|^16\.?78$|^16\.?28$|^cents?$/.test(cleaned)) {
    return {
      bg: SPOTIFY_THEME.colors.yellowMarker,
      color: SPOTIFY_THEME.colors.ink,
      isMoney: true,
    };
  }
  return {
    bg: SPOTIFY_THEME.colors.spotifyGreenWash,
    color: SPOTIFY_THEME.colors.ink,
    isMoney: false,
  };
}

/**
 * Reusable Drawn Logic Warm-Paper Kinetic Captions for 9:16 YouTube Shorts.
 * Strictly placed inside safe zones (default: bottom: 400px, left: 70px, right: 140px).
 * Zero dark-mode pills and zero backdrop-filter blur.
 */
export const PaperKineticCaptions: React.FC<PaperKineticCaptionsProps> = ({
  words = transcript.words,
  startOffsetFrames = 0,
  bottom = 400,
  left = 70,
  right = 140,
  fontSize = 56,
}) => {
  const frame = useCurrentFrame() + startOffsetFrames;
  const chunks = useMemo(() => buildChunks(words, 3, 5), [words]);

  const activeChunk = chunks.find((c) => frame >= c.startFrame && frame <= c.endFrame + 4);
  const borderSpecs = useMemo(() => {
    const gen = rough.generator();
    const rect = gen.rectangle(3, 3, 854, 154, {
      stroke: SPOTIFY_THEME.colors.ink,
      strokeWidth: ROUGH_DEFAULTS.strokeWidth,
      roughness: 1.25,
      bowing: 0.9,
      seed: 916,
    });
    return gen
      .toPaths(rect)
      .filter((p) => p.stroke !== 'none')
      .map((p, idx) => ({key: `cap-b-${idx}`, d: p.d, stroke: p.stroke, sw: p.strokeWidth}));
  }, []);

  if (!activeChunk) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        left,
        right,
        bottom,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <div
        style={{
          position: 'relative',
          backgroundColor: SPOTIFY_THEME.colors.paperCard,
          border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
          boxShadow: INK_SHADOW,
          borderRadius: 14,
          padding: '18px 28px',
          maxWidth: 860,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px 14px',
        }}
      >
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 860 160"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible'}}
        >
          {borderSpecs.map((p) => (
            <path
              key={p.key}
              d={p.d}
              stroke={p.stroke}
              strokeWidth={p.sw}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}
        </svg>

        {activeChunk.words.map((w, idx) => {
          const isActive = frame >= w.startFrame && frame <= w.endFrame + 2;
          const styleHint = classifyWordHighlight(w.word);
          return (
            <span
              key={`${activeChunk.startFrame}-${idx}-${w.word}`}
              style={{
                position: 'relative',
                zIndex: 2,
                fontFamily: styleHint.isMoney
                  ? SPOTIFY_THEME.fonts.mono
                  : SPOTIFY_THEME.fonts.display,
                fontSize,
                fontWeight: 700,
                lineHeight: 1.12,
                color: isActive ? styleHint.color : SPOTIFY_THEME.colors.ink,
                backgroundColor: isActive ? styleHint.bg : 'transparent',
                padding: isActive ? '2px 10px' : '2px 4px',
                borderRadius: 8,
                border: isActive && styleHint.color === SPOTIFY_THEME.colors.crimson
                  ? `2px solid ${SPOTIFY_THEME.colors.crimson}`
                  : '2px solid transparent',
                ...TABULAR_NUMS,
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
