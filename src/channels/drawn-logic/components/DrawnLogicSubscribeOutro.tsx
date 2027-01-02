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
import {drawProgress, getFillSweepClipPath} from '../../../lib/drawEngine';
import type {BoilSeed} from '../../../lib/drawnLogicAnimation';
import {
  buildBoilVariants,
  buildRoughHighlighterPath,
  buildRoughRectPaths,
} from '../../../lib/roughPaths';
import {SKETCH_FONTS} from '../../../lib/sketchFonts';
import {DrawnLogicBrandMark} from './DrawnLogicBrandMark';

export const DRAWN_LOGIC_SUBSCRIBE_OUTRO_SPEC = {
  id: 'DrawnLogic-SubscribeOutro',
  width: SKETCH_THEME.layout.width,
  height: SKETCH_THEME.layout.height,
  fps: 24,
  durationInFrames: 132,
} as const;

export type DrawnLogicSubscribeOutroProps = {
  readonly badgeText: string;
  readonly toastText: string;
  readonly clickAtFrame?: number;
  readonly toastDelayFrames?: number;
  readonly startFrame?: number;
  readonly showBrandHeader?: boolean;
  readonly withAudio?: boolean;
  readonly fadeOut?: boolean;
};

export const DEFAULT_DRAWN_LOGIC_SUBSCRIBE_OUTRO_PROPS: DrawnLogicSubscribeOutroProps = {
  badgeText: 'DON’T MISS THE NEXT EXPLAINER',
  toastText: 'SUBSCRIBE & TURN ON NOTIFICATIONS ↓',
  clickAtFrame: 36,
  toastDelayFrames: 60,
  startFrame: 0,
  showBrandHeader: true,
  withAudio: true,
  fadeOut: true,
};

export function validateDrawnLogicSubscribeOutroProps(props: DrawnLogicSubscribeOutroProps): void {
  if (!props || typeof props !== 'object') {
    throw new Error('DrawnLogicSubscribeOutro props must be a defined object.');
  }
  if (typeof props.badgeText !== 'string') {
    throw new Error('DrawnLogicSubscribeOutro badgeText must be a string.');
  }
  if (typeof props.toastText !== 'string') {
    throw new Error('DrawnLogicSubscribeOutro toastText must be a string.');
  }
  const numericFields: readonly [string, number | undefined][] = [
    ['clickAtFrame', props.clickAtFrame],
    ['toastDelayFrames', props.toastDelayFrames],
    ['startFrame', props.startFrame],
  ];
  for (const [label, value] of numericFields) {
    if (value !== undefined && (!Number.isFinite(value) || value < 0)) {
      throw new Error(`DrawnLogicSubscribeOutro ${label} must be a non-negative finite number.`);
    }
  }
}

// Measured white Subscribe pill right of avatar in channel_subscribe.png (1129x404):
// x=256..370 (22.67%..32.86%), y=331..379 (81.93%..94.06%).
// Padded slightly so "✓ Subscribed" covers 100% of the white pill with zero peek-through.
const SUB_BTN = {
  leftPct: 22.2,
  topPct: 81.3,
  widthPct: 11.4,
  heightPct: 13.4,
  centerXPct: 27.9,
  centerYPct: 88.0,
} as const;

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const FRAME_W = 1376;
const FRAME_H = Math.round((FRAME_W * 404) / 1129); // 492px exact aspect match

export const DrawnLogicSubscribeOutro: React.FC<DrawnLogicSubscribeOutroProps> = ({
  badgeText,
  toastText,
  clickAtFrame = 36,
  toastDelayFrames = 60,
  startFrame = 0,
  showBrandHeader = true,
  withAudio = false,
  fadeOut = false,
}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();

  const subLocal = Math.max(0, frame - startFrame);
  const boilSeed = (1 + (Math.floor(subLocal / 5) % 3)) as BoilSeed;

  const borderVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRectPaths({
          id: 'dl-sub-frame',
          x: 8,
          y: 8,
          width: FRAME_W + 12,
          height: FRAME_H + 12,
          stroke: SKETCH_THEME.colors.ink,
          strokeWidth: 4,
          roughness: 1.5,
          bowing: 1.3,
          seed,
        })
      ),
    []
  );

  const badgeHighlightVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughHighlighterPath({
          id: 'dl-sub-badge-hl',
          x1: 14,
          y1: 28,
          x2: 476,
          y2: 28,
          stroke: SKETCH_THEME.colors.amber,
          strokeWidth: 38,
          seed,
        })
      ),
    []
  );

  const borderP = drawProgress(subLocal, 0, 18);
  const badgeHlP = drawProgress(subLocal, 4, 14);
  const badgeTextP = drawProgress(subLocal, 6, 14);
  const shotSweepP = drawProgress(subLocal, 8, 14);
  const shotClip = getFillSweepClipPath(shotSweepP, 'ltr');

  const clickAt = Math.max(1, Math.round(clickAtFrame));
  const clicked = subLocal >= clickAt;

  const moveEnd = Math.max(2, clickAt - 5);
  const moveStart = Math.min(10, moveEnd - 1);
  const cursorMove = interpolate(subLocal, [moveStart, moveEnd], [0, 1], CLAMP);
  const cursorX = interpolate(cursorMove, [0, 1], [62, SUB_BTN.centerXPct]);
  const cursorY = interpolate(cursorMove, [0, 1], [90, SUB_BTN.centerYPct]);
  const cursorScale =
    subLocal >= clickAt - 2 && subLocal < clickAt + 5
      ? interpolate(subLocal, [clickAt - 2, clickAt + 1, clickAt + 5], [1, 0.82, 1], CLAMP)
      : 1;

  const rippleP = clicked ? interpolate(subLocal, [clickAt, clickAt + 20], [0, 1], CLAMP) : 0;
  const toastStart = Math.max(0, Math.round(toastDelayFrames));
  const toastP = drawProgress(subLocal, toastStart, 18);
  const toastClip = getFillSweepClipPath(toastP, 'ltr');

  const fadeOutStart = Math.max(0, durationInFrames - 10);
  const outroOpacity = fadeOut
    ? interpolate(frame, [fadeOutStart, durationInFrames - 1], [1, 0], CLAMP)
    : 1;

  const hasBadge = badgeText.trim().length > 0;
  const hasToast = toastText.trim().length > 0;

  return (
    <section
      aria-label="Subscribe to Drawn Logic channel"
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: SKETCH_FONTS.hand,
        opacity: outroOpacity,
      }}
    >
      {withAudio ? (
        <Audio src={staticFile('drawn-logic/brand/sfx_subscribe_outro.wav')} volume={0.85} />
      ) : null}

      {showBrandHeader || hasBadge ? (
        <div style={{marginBottom: 30, display: 'flex', alignItems: 'center', gap: 28}}>
          {showBrandHeader ? (
            <div
              style={{
                visibility: shotSweepP <= 0.001 ? 'hidden' : 'visible',
                ...(shotClip ? {clipPath: shotClip} : {}),
              }}
            >
              <DrawnLogicBrandMark size={52} opacity={1} />
            </div>
          ) : null}
          {hasBadge ? (
            <div style={{position: 'relative', display: 'inline-flex', alignItems: 'center', padding: '6px 24px'}}>
              <svg
                aria-hidden="true"
                width="100%"
                height="100%"
                viewBox="0 0 490 56"
                preserveAspectRatio="none"
                style={{position: 'absolute', inset: 0, overflow: 'visible'}}
              >
                <SketchPathGroup
                  strokePaths={badgeHighlightVariants[boilSeed]}
                  progress={badgeHlP}
                  strokeOpacity={SKETCH_THEME.colors.amberHighlightOpacity}
                />
              </svg>
              <SketchText
                as="span"
                progress={badgeTextP}
                style={{
                  position: 'relative',
                  display: 'inline-block',
                  fontFamily: SKETCH_FONTS.number,
                  fontSize: 24,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: SKETCH_THEME.colors.ink,
                }}
              >
                {badgeText}
              </SketchText>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Hand-sketched roughjs ink border framing the exact YouTube channel profile */}
      <div
        style={{
          position: 'relative',
          width: FRAME_W + 28,
          height: FRAME_H + 28,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg
          aria-hidden="true"
          width={FRAME_W + 28}
          height={FRAME_H + 28}
          viewBox={`0 0 ${FRAME_W + 28} ${FRAME_H + 28}`}
          style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
        >
          <SketchPathGroup
            strokePaths={borderVariants[boilSeed].strokePaths}
            progress={borderP}
            strokeColorOverride={clicked ? SKETCH_THEME.colors.green : undefined}
          />
        </svg>

        <div
          style={{
            position: 'relative',
            width: FRAME_W,
            height: FRAME_H,
            borderRadius: 16,
            overflow: 'hidden',
            backgroundColor: '#0F0F0F',
            visibility: shotSweepP <= 0.001 ? 'hidden' : 'visible',
            ...(shotClip ? {clipPath: shotClip} : {}),
          }}
        >
          <Img
            src={staticFile('drawn-logic/brand/channel_subscribe.png')}
            alt="Drawn Logic YouTube channel Subscribe screen"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />

          {/* Forest green click ripple centered squarely over Subscribe pill */}
          {clicked && rippleP < 1 ? (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: `${SUB_BTN.centerXPct}%`,
                top: `${SUB_BTN.centerYPct}%`,
                width: 84 + rippleP * 180,
                height: 84 + rippleP * 180,
                borderRadius: '50%',
                border: `4px solid ${SKETCH_THEME.colors.green}`,
                transform: 'translate(-50%, -50%)',
                opacity: 1 - rippleP,
                pointerEvents: 'none',
              }}
            />
          ) : null}

          {/* Forest green ✓ Subscribed pill covering the white Subscribe button */}
          {clicked ? (
            <div
              role="status"
              style={{
                position: 'absolute',
                left: `${SUB_BTN.leftPct}%`,
                top: `${SUB_BTN.topPct}%`,
                width: `${SUB_BTN.widthPct}%`,
                height: `${SUB_BTN.heightPct}%`,
                borderRadius: 999,
                backgroundColor: SKETCH_THEME.colors.green,
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: SKETCH_FONTS.number,
                fontSize: 21,
                fontWeight: 700,
                letterSpacing: '0.01em',
                whiteSpace: 'nowrap',
              }}
            >
              ✓ Subscribed
            </div>
          ) : null}

          {/* Crisp animated pointer cursor */}
          <svg
            width={56}
            height={56}
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: `${cursorX}%`,
              top: `${cursorY}%`,
              transform: `translate(-6px, -4px) scale(${cursorScale})`,
              pointerEvents: 'none',
            }}
          >
            <path
              d="M4 2 L4 20 L9.2 15.2 L13 22 L16 20.5 L12.3 13.8 L19.5 13.8 Z"
              fill="#FFFFFF"
              stroke={SKETCH_THEME.colors.ink}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {hasToast ? (
        <div
          style={{
            marginTop: 32,
            padding: '12px 36px',
            borderRadius: 999,
            backgroundColor: SKETCH_THEME.colors.paper,
            border: `3px solid ${SKETCH_THEME.colors.ink}`,
            boxShadow: `inset 0 -14px 0 rgba(245, 158, 11, 0.28)`,
            fontFamily: SKETCH_FONTS.number,
            fontSize: 26,
            fontWeight: 700,
            letterSpacing: '0.05em',
            color: SKETCH_THEME.colors.ink,
            visibility: toastP <= 0.001 ? 'hidden' : 'visible',
            ...(toastClip ? {clipPath: toastClip} : {}),
          }}
        >
          <SketchText as="span" progress={drawProgress(subLocal, toastStart + 4, 14)} style={{display: 'inline-block'}}>
            {toastText}
          </SketchText>
        </div>
      ) : null}
    </section>
  );
};

const DrawnLogicSubscribeOutroScene: React.FC<DrawnLogicSubscribeOutroProps> = (props) => {
  validateDrawnLogicSubscribeOutroProps(props);

  return (
    <AbsoluteFill>
      <PaperBackground />
      <AbsoluteFill style={{padding: '72px 112px'}}>
        <DrawnLogicSubscribeOutro
          badgeText={props.badgeText}
          toastText={props.toastText}
          clickAtFrame={props.clickAtFrame ?? 36}
          toastDelayFrames={props.toastDelayFrames ?? 60}
          startFrame={props.startFrame ?? 0}
          showBrandHeader={props.showBrandHeader ?? true}
          withAudio={props.withAudio ?? true}
          fadeOut={props.fadeOut ?? true}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const DrawnLogicSubscribeOutroComposition: React.FC<DrawnLogicSubscribeOutroProps> = (
  props
) => {
  return (
    <ErrorBoundary>
      <DrawnLogicSubscribeOutroScene {...props} />
    </ErrorBoundary>
  );
};
