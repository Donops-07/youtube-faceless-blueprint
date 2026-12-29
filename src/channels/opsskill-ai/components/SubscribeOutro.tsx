import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {ErrorBoundary} from '../../../components/ErrorBoundary';
import {OPSSKILL_FONTS} from '../fonts';
import {OPSSKILL_THEME} from '../theme';
import {BlueprintBackground} from './BlueprintBackground';
import {OpsSkillBrandMark} from './BrandMark';

export const OPSSKILL_SUBSCRIBE_OUTRO_SPEC = {
  id: 'OpsSkill-SubscribeOutro',
  width: OPSSKILL_THEME.layout.width,
  height: OPSSKILL_THEME.layout.height,
  fps: 30,
  durationInFrames: 165,
} as const;

export type SubscribeOutroProps = {
  readonly badgeText: string;
  readonly toastText: string;
  readonly clickAtFrame?: number;
  readonly toastDelayFrames?: number;
  readonly startFrame?: number;
  readonly showBrandHeader?: boolean;
  readonly withAudio?: boolean;
  readonly fadeOut?: boolean;
};

export const DEFAULT_SUBSCRIBE_OUTRO_PROPS: SubscribeOutroProps = {
  badgeText: 'DON’T MISS THE NEXT TEST',
  toastText: 'SUBSCRIBE & TURN ON NOTIFICATIONS ↓',
  clickAtFrame: 45,
  toastDelayFrames: 75,
  startFrame: 0,
  showBrandHeader: true,
  withAudio: true,
  fadeOut: true,
};

export function validateSubscribeOutroProps(props: SubscribeOutroProps): void {
  if (!props || typeof props !== 'object') {
    throw new Error('SubscribeOutro props must be a defined object.');
  }
  if (typeof props.badgeText !== 'string') {
    throw new Error('SubscribeOutro badgeText must be a string.');
  }
  if (typeof props.toastText !== 'string') {
    throw new Error('SubscribeOutro toastText must be a string.');
  }
  const numericFields: readonly [string, number | undefined][] = [
    ['clickAtFrame', props.clickAtFrame],
    ['toastDelayFrames', props.toastDelayFrames],
    ['startFrame', props.startFrame],
  ];
  for (const [label, value] of numericFields) {
    if (value !== undefined && (!Number.isFinite(value) || value < 0)) {
      throw new Error(`SubscribeOutro ${label} must be a non-negative finite number.`);
    }
  }
}

// Exact white Subscribe pill measured right of avatar in channel_subscribe.jpg (1147x453):
// x=271..380 (23.63%..33.13%), y=334..382 (73.73%..84.33%), center=(28.38%, 79.03%).
// Slight padding ensures 100% coverage of the white pill with clean fit for "✓ Subscribed".
const SUB_BTN = {
  leftPct: 23.0,
  topPct: 73.1,
  widthPct: 11.4,
  heightPct: 11.8,
  centerXPct: 28.7,
  centerYPct: 79.0,
} as const;

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

export const SubscribeOutro: React.FC<SubscribeOutroProps> = ({
  badgeText,
  toastText,
  clickAtFrame = 45,
  toastDelayFrames = 75,
  startFrame = 0,
  showBrandHeader = true,
  withAudio = false,
  fadeOut = false,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const subLocal = Math.max(0, frame - startFrame);
  const subEnter = spring({frame: subLocal, fps, config: {damping: 14, stiffness: 135}});
  const clickAt = Math.max(1, Math.round(clickAtFrame));
  const clicked = subLocal >= clickAt;

  const moveEnd = Math.max(2, clickAt - 6);
  const moveStart = Math.min(14, moveEnd - 1);
  const cursorMove = interpolate(subLocal, [moveStart, moveEnd], [0, 1], CLAMP);
  const cursorX = interpolate(cursorMove, [0, 1], [62, SUB_BTN.centerXPct]);
  const cursorY = interpolate(cursorMove, [0, 1], [88, SUB_BTN.centerYPct]);
  const cursorScale =
    subLocal >= clickAt - 2 && subLocal < clickAt + 6
      ? interpolate(subLocal, [clickAt - 2, clickAt + 2, clickAt + 6], [1, 0.82, 1], CLAMP)
      : 1;

  const rippleP = clicked ? interpolate(subLocal, [clickAt, clickAt + 24], [0, 1], CLAMP) : 0;
  const toastEnter = spring({
    frame: Math.max(0, subLocal - Math.max(0, Math.round(toastDelayFrames))),
    fps,
    config: {damping: 14, stiffness: 150},
  });

  const fadeOutStart = Math.max(0, durationInFrames - 12);
  const outroOpacity = fadeOut
    ? interpolate(frame, [fadeOutStart, durationInFrames - 1], [1, 0], CLAMP)
    : 1;

  const hasBadge = badgeText.trim().length > 0;
  const hasToast = toastText.trim().length > 0;

  return (
    <section
      aria-label="Subscribe to OpsSkill AI channel"
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: OPSSKILL_FONTS.sans,
        opacity: interpolate(subEnter, [0, 1], [0, 1], CLAMP) * outroOpacity,
        transform: `translateY(${interpolate(subEnter, [0, 1], [30, 0])}px) scale(${interpolate(
          subEnter,
          [0, 1],
          [0.94, 1],
          CLAMP
        )})`,
      }}
    >
      {withAudio ? (
        <Audio src={staticFile('opsskill-ai/brand/sfx_subscribe_outro.wav')} volume={0.85} />
      ) : null}

      {showBrandHeader || hasBadge ? (
        <div style={{marginBottom: 26, display: 'flex', alignItems: 'center', gap: 22}}>
          {showBrandHeader ? <OpsSkillBrandMark size={48} opacity={1} /> : null}
          {hasBadge ? (
            <span
              style={{
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 26,
                fontWeight: 700,
                color: OPSSKILL_THEME.colors.emerald,
                padding: '8px 20px',
                borderRadius: 999,
                border: `1.5px solid ${OPSSKILL_THEME.colors.emerald}`,
                backgroundColor: OPSSKILL_THEME.colors.emeraldTint,
              }}
            >
              {badgeText}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Exact uploaded YouTube screenshot frame (1147:453 aspect preserved at 1376x543) */}
      <div
        style={{
          position: 'relative',
          width: 1376,
          aspectRatio: '1147 / 453',
          borderRadius: 24,
          overflow: 'hidden',
          border: `3px solid ${clicked ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.border}`,
          backgroundColor: '#0F0F0F',
        }}
      >
        <Img
          src={staticFile('opsskill-ai/brand/channel_subscribe.jpg')}
          alt="OpsSkill AI YouTube channel Subscribe screen"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />

        {/* Emerald click ripple centered squarely over Subscribe pill */}
        {clicked && rippleP < 1 ? (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: `${SUB_BTN.centerXPct}%`,
              top: `${SUB_BTN.centerYPct}%`,
              width: 90 + rippleP * 190,
              height: 90 + rippleP * 190,
              borderRadius: '50%',
              border: `4px solid ${OPSSKILL_THEME.colors.emeraldGlow}`,
              transform: 'translate(-50%, -50%)',
              opacity: 1 - rippleP,
              pointerEvents: 'none',
            }}
          />
        ) : null}

        {/* Overlaid ✓ Subscribed emerald badge right on top of the white Subscribe pill */}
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
              backgroundColor: OPSSKILL_THEME.colors.emerald,
              color: OPSSKILL_THEME.colors.background,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: OPSSKILL_FONTS.sans,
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
            stroke="#111827"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {hasToast ? (
        <div
          style={{
            marginTop: 28,
            padding: '14px 36px',
            borderRadius: 999,
            backgroundColor: OPSSKILL_THEME.colors.surface,
            border: `2px solid ${OPSSKILL_THEME.colors.emerald}`,
            fontFamily: OPSSKILL_FONTS.mono,
            fontSize: 26,
            fontWeight: 700,
            color: OPSSKILL_THEME.colors.textPrimary,
            opacity: interpolate(toastEnter, [0, 1], [0, 1], CLAMP),
            transform: `translateY(${interpolate(toastEnter, [0, 1], [14, 0])}px)`,
          }}
        >
          {toastText}
        </div>
      ) : null}
    </section>
  );
};

const SubscribeOutroScene: React.FC<SubscribeOutroProps> = (props) => {
  validateSubscribeOutroProps(props);

  return (
    <AbsoluteFill>
      <BlueprintBackground />
      <AbsoluteFill
        style={{
          padding: `${OPSSKILL_THEME.layout.paddingTop}px ${OPSSKILL_THEME.layout.paddingX}px ${OPSSKILL_THEME.layout.paddingBottom}px`,
        }}
      >
        <SubscribeOutro
          badgeText={props.badgeText}
          toastText={props.toastText}
          clickAtFrame={props.clickAtFrame ?? 45}
          toastDelayFrames={props.toastDelayFrames ?? 75}
          startFrame={props.startFrame ?? 0}
          showBrandHeader={props.showBrandHeader ?? true}
          withAudio={props.withAudio ?? true}
          fadeOut={props.fadeOut ?? true}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const SubscribeOutroComposition: React.FC<SubscribeOutroProps> = (props) => {
  return (
    <ErrorBoundary>
      <SubscribeOutroScene {...props} />
    </ErrorBoundary>
  );
};
