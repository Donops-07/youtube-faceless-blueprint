export interface TranscriptWord {
  readonly word: string;
  readonly start: number;
  readonly end: number;
  readonly startFrame: number;
  readonly endFrame: number;
}

export interface TranscriptSegment {
  readonly id: number;
  readonly act: 1 | 2 | 3 | 4;
  readonly start: number;
  readonly end: number;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly text: string;
  readonly words: readonly TranscriptWord[];
}

export interface TranscriptData {
  readonly title: string;
  readonly fps: number;
  readonly durationSec: number;
  readonly durationInFrames: number;
  readonly isFallbackTiming: boolean;
  readonly hasAudio: boolean;
  readonly audioFile: string | null;
  readonly whisperModel: string | null;
  readonly segments: readonly TranscriptSegment[];
  readonly words: readonly TranscriptWord[];
}
