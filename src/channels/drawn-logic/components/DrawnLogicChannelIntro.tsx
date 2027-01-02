import React, {useMemo} from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {ErrorBoundary} from '../../../components/ErrorBoundary';
import {PaperBackground} from '../../../components/sketch/PaperBackground';
import {SketchPathGroup} from '../../../components/sketch/SketchPathGroup';
import {SketchText} from '../../../components/sketch/SketchText';
import {SKETCH_THEME} from '../../../config/sketchTheme';
import {getFillSweepClipPath} from '../../../lib/drawEngine';
import type {BoilSeed} from '../../../lib/drawnLogicAnimation';
import {
  buildBoilVariants,
  buildRoughEllipsePaths,
  buildRoughHighlighterPath,
  buildRoughLinePaths,
} from '../../../lib/roughPaths';
import {SKETCH_FONTS} from '../../../lib/sketchFonts';

export const DRAWN_LOGIC_CHANNEL_INTRO_SPEC = {
  id: 'DrawnLogic-ChannelIntro',
  width: SKETCH_THEME.layout.width,
  height: SKETCH_THEME.layout.height,
  fps: 24,
  durationInFrames: 84,
} as const;

export type DrawnLogicChannelIntroProps = {
  readonly brandName: string;
  readonly tagline: string;
  readonly episodeTag: string;
  readonly withAudio?: boolean;
  readonly fadeOut?: boolean;
};

export const DEFAULT_DRAWN_LOGIC_CHANNEL_INTRO_PROPS: DrawnLogicChannelIntroProps = {
  brandName: 'DRAWN LOGIC',
  tagline: 'THE REAL MATH BEHIND EVERYDAY SYSTEMS',
  episodeTag: '',
  withAudio: true,
  fadeOut: true,
};

export function validateDrawnLogicChannelIntroProps(props: DrawnLogicChannelIntroProps): void {
  if (!props || typeof props !== 'object') {
    throw new Error('DrawnLogicChannelIntro props must be a defined object.');
  }
  if (typeof props.brandName !== 'string' || props.brandName.trim().length === 0) {
    throw new Error('DrawnLogicChannelIntro brandName must be a non-empty string.');
  }
  if (typeof props.tagline !== 'string') {
    throw new Error('DrawnLogicChannelIntro tagline must be a string.');
  }
  if (typeof props.episodeTag !== 'string') {
    throw new Error('DrawnLogicChannelIntro episodeTag must be a string.');
  }
}

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

export const DrawnLogicChannelIntro: React.FC<DrawnLogicChannelIntroProps> = ({
  brandName,
  tagline,
  episodeTag,
  withAudio = true,
  fadeOut = true,
}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const boilSeed = (1 + (Math.floor(frame / 5) % 3)) as BoilSeed;

  // Hand-drawn double ink circle around logo
  const circleVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughEllipsePaths({
          id: 'dl-intro-ring',
          cx: 136,
          cy: 136,
          width: 248,
          height: 248,
          stroke: SKETCH_THEME.colors.ink,
          strokeWidth: 4.5,
          roughness: 1.4,
          bowing: 1.2,
          seed,
        })
      ),
    []
  );

  // Subtle left/right sketched margin arrows drawing inward
  const arrowVariants = useMemo(
    () =>
      buildBoilVariants((seed) => [
        ...buildRoughLinePaths({
          id: 'dl-arrow-l',
          x1: 120,
          y1: 540,
          x2: 430,
          y2: 540,
          stroke: SKETCH_THEME.colors.ink,
          strokeWidth: 3.5,
          roughness: 1.3,
          seed,
        }),
        ...buildRoughLinePaths({
          id: 'dl-arrow-l-h1',
          x1: 404,
          y1: 522,
          x2: 432,
          y2: 540,
          stroke: SKETCH_THEME.colors.ink,
          strokeWidth: 3.5,
          seed: ((seed % 3) + 1) as BoilSeed,
        }),
        ...buildRoughLinePaths({
          id: 'dl-arrow-l-h2',
          x1: 404,
          y1: 558,
          x2: 432,
          y2: 540,
          stroke: SKETCH_THEME.colors.ink,
          strokeWidth: 3.5,
          seed,
        }),
        ...buildRoughLinePaths({
          id: 'dl-arrow-r',
          x1: 1800,
          y1: 540,
          x2: 1490,
          y2: 540,
          stroke: SKETCH_THEME.colors.ink,
          strokeWidth: 3.5,
          roughness: 1.3,
          seed,
        }),
        ...buildRoughLinePaths({
          id: 'dl-arrow-r-h1',
          x1: 1516,
          y1: 522,
          x2: 1488,
          y2: 540,
          stroke: SKETCH_THEME.colors.ink,
          strokeWidth: 3.5,
          seed: ((seed % 3) + 1) as BoilSeed,
        }),
        ...buildRoughLinePaths({
          id: 'dl-arrow-r-h2',
          x1: 1516,
          y1: 558,
          x2: 1488,
          y2: 540,
          stroke: SKETCH_THEME.colors.ink,
          strokeWidth: 3.5,
          seed,
        }),
      ]),
    []
  );

  // Thick amber highlighter brush stroke sweeping under DRAWN LOGIC
  const highlighterVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughHighlighterPath({
          id: 'dl-intro-hl',
          x1: 24,
          y1: 28,
          x2: 676,
          y2: 26,
          stroke: SKETCH_THEME.colors.amber,
          strokeWidth: 26,
          seed,
        })
      ),
    []
  );

  // Frames 0-26: circle draw-on + sequential margin arrows + diagonal logo fill sweep
  const circleProgress = interpolate(frame, [2, 22], [0, 1], CLAMP);
  const arrowProgress = interpolate(frame, [6, 26], [0, 1], CLAMP);
  const logoSweepProgress = interpolate(frame, [8, 22], [0, 1], CLAMP);
  const logoClip = getFillSweepClipPath(logoSweepProgress, 'diag');

  // Frames 12-42: headline left-to-right ink write + amber highlighter sweep
  const titleWriteProgress = interpolate(frame, [12, 30], [0, 1], CLAMP);
  const highlightProgress = interpolate(frame, [18, 42], [0, 1], CLAMP);

  // Frames 28-54: tagline + optional episode tag ink write
  const taglineWriteProgress = interpolate(frame, [28, 48], [0, 1], CLAMP);
  const epTagProgress = interpolate(frame, [38, 54], [0, 1], CLAMP);
  const epTagClip = getFillSweepClipPath(epTagProgress, 'ltr');

  // Frames 68-84: gentle push + fade-out
  const cameraScale = interpolate(frame, [68, durationInFrames - 1], [1, 1.03], CLAMP);
  const outroOpacity = fadeOut
    ? interpolate(frame, [72, durationInFrames - 1], [1, 0], CLAMP)
    : 1;

  const hasTagline = tagline.trim().length > 0;
  const hasEpisodeTag = episodeTag.trim().length > 0;

  return (
    <AbsoluteFill style={{opacity: outroOpacity}}>
      <PaperBackground />

      {withAudio ? (
        <Audio src={staticFile('drawn-logic/brand/sfx_channel_intro.wav')} volume={0.85} />
      ) : null}

      {/* Margin sketched arrows (sequential shaft -> barb 1 -> barb 2) */}
      <svg
        aria-hidden="true"
        width={SKETCH_THEME.layout.width}
        height={SKETCH_THEME.layout.height}
        viewBox={`0 0 ${SKETCH_THEME.layout.width} ${SKETCH_THEME.layout.height}`}
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        <SketchPathGroup
          strokePaths={arrowVariants[boilSeed]}
          progress={arrowProgress}
          strokeOpacity={0.62}
        />
      </svg>

      {/* Main centered lockup */}
      <main
        aria-label={`${brandName} channel intro`}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${cameraScale})`,
        }}
      >
        {/* Logo + hand-drawn rough double ink ring */}
        <div
          style={{
            position: 'relative',
            width: 272,
            height: 272,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 18,
          }}
        >
          <div
            style={{
              width: 230,
              height: 230,
              borderRadius: '50%',
              overflow: 'hidden',
              backgroundColor: SKETCH_THEME.colors.paper,
              visibility: logoSweepProgress <= 0.001 ? 'hidden' : 'visible',
              ...(logoClip ? {clipPath: logoClip} : {}),
            }}
          >
            <Img
              src={staticFile('drawn-logic/brand/logo.jpg')}
              alt={`${brandName} logo`}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                mixBlendMode: 'multiply',
              }}
            />
          </div>

          <svg
            aria-hidden="true"
            width={272}
            height={272}
            viewBox="0 0 272 272"
            style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
          >
            <SketchPathGroup
              strokePaths={circleVariants[boilSeed]}
              progress={circleProgress}
            />
          </svg>
        </div>

        {/* Bold Caveat title + sweeping amber highlighter bar */}
        <div style={{position: 'relative', display: 'inline-block', padding: '0 24px'}}>
          <SketchText
            as="h1"
            progress={titleWriteProgress}
            style={{
              margin: 0,
              position: 'relative',
              zIndex: 1,
              fontFamily: SKETCH_FONTS.headline,
              fontSize: 108,
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: '0.04em',
              color: SKETCH_THEME.colors.ink,
              textTransform: 'uppercase',
            }}
          >
            {brandName}
          </SketchText>

          <svg
            aria-hidden="true"
            width={700}
            height={56}
            viewBox="0 0 700 56"
            style={{
              display: 'block',
              margin: '-18px auto 0 auto',
              overflow: 'visible',
            }}
          >
            <SketchPathGroup
              strokePaths={highlighterVariants[boilSeed]}
              progress={highlightProgress}
              strokeOpacity={0.45}
            />
          </svg>
        </div>

        {/* Tagline */}
        {hasTagline ? (
          <SketchText
            as="p"
            progress={taglineWriteProgress}
            style={{
              margin: '6px 0 0 0',
              fontFamily: SKETCH_FONTS.hand,
              fontSize: 38,
              letterSpacing: '0.08em',
              color: SKETCH_THEME.colors.ink,
              textTransform: 'uppercase',
            }}
          >
            {tagline}
          </SketchText>
        ) : null}

        {/* Optional episode pill badge */}
        {hasEpisodeTag ? (
          <div
            style={{
              marginTop: 22,
              padding: '8px 26px',
              borderRadius: 999,
              border: `3px solid ${SKETCH_THEME.colors.ink}`,
              backgroundColor: 'rgba(245, 158, 11, 0.22)',
              fontFamily: SKETCH_FONTS.number,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: SKETCH_THEME.colors.ink,
              textTransform: 'uppercase',
              visibility: epTagProgress <= 0.001 ? 'hidden' : 'visible',
              ...(epTagClip ? {clipPath: epTagClip} : {}),
            }}
          >
            {episodeTag}
          </div>
        ) : null}
      </main>
    </AbsoluteFill>
  );
};

const DrawnLogicChannelIntroScene: React.FC<DrawnLogicChannelIntroProps> = (props) => {
  validateDrawnLogicChannelIntroProps(props);

  return (
    <DrawnLogicChannelIntro
      brandName={props.brandName}
      tagline={props.tagline}
      episodeTag={props.episodeTag}
      withAudio={props.withAudio ?? true}
      fadeOut={props.fadeOut ?? true}
    />
  );
};

export const DrawnLogicChannelIntroComposition: React.FC<DrawnLogicChannelIntroProps> = (
  props
) => {
  return (
    <ErrorBoundary>
      <DrawnLogicChannelIntroScene {...props} />
    </ErrorBoundary>
  );
};
