import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {OPSSKILL_FONTS} from '../fonts';
import {OPSSKILL_THEME} from '../theme';
import {OpsSkillBrandMark} from './BrandMark';

interface Beat5VerdictEndCardProps {
  readonly row2OffsetFrame: number;
  readonly row3OffsetFrame: number;
  readonly blueprintOffsetFrame: number;
  readonly nextVidOffsetFrame: number;
  readonly subscribeOffsetFrame: number;
}

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const VERDICT_ROWS = [
  {
    id: 'paid-humanizers',
    tool: 'Paid AI Humanizer Websites',
    note: 'Break clarity & keep robotic structure',
    verdict: 'SKIP IT',
    pass: false,
  },
  {
    id: 'one-liners',
    tool: '"Make It Sound Human" One-Liners',
    note: 'Swap corporate fluff for cheesy hype',
    verdict: 'SKIP IT',
    pass: false,
  },
  {
    id: 'three-step',
    tool: '3-Step Anti-Slop Filter',
    note: 'Free • Works on every AI • 20-sec cut',
    verdict: 'USE IT',
    pass: true,
  },
] as const;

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

export const Beat5VerdictEndCard: React.FC<Beat5VerdictEndCardProps> = ({
  row2OffsetFrame,
  row3OffsetFrame,
  blueprintOffsetFrame,
  nextVidOffsetFrame,
  subscribeOffsetFrame,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const rowTriggers = [0, row2OffsetFrame, row3OffsetFrame] as const;

  const showBlueprint = frame >= blueprintOffsetFrame && frame < subscribeOffsetFrame;
  const showSubscribe = frame >= subscribeOffsetFrame;

  const endEnter = spring({
    frame: Math.max(0, frame - blueprintOffsetFrame),
    fps,
    config: {damping: 15, stiffness: 130},
  });
  const nextVidEnter = spring({
    frame: Math.max(0, frame - nextVidOffsetFrame),
    fps,
    config: {damping: 14, stiffness: 140},
  });

  // Subscribe screenshot animation (frame relative to subscribeOffsetFrame)
  const subLocal = Math.max(0, frame - subscribeOffsetFrame);
  const subEnter = spring({frame: subLocal, fps, config: {damping: 14, stiffness: 135}});
  const clickAt = 63; // ~2.1s after card appears -> exact cursor click on Subscribe button!
  const clicked = subLocal >= clickAt;

  const cursorMove = interpolate(subLocal, [14, clickAt - 6], [0, 1], CLAMP);
  const cursorX = interpolate(cursorMove, [0, 1], [62, SUB_BTN.centerXPct]);
  const cursorY = interpolate(cursorMove, [0, 1], [88, SUB_BTN.centerYPct]);
  const cursorScale =
    subLocal >= clickAt - 2 && subLocal < clickAt + 6
      ? interpolate(subLocal, [clickAt - 2, clickAt + 2, clickAt + 6], [1, 0.82, 1], CLAMP)
      : 1;

  const rippleP = clicked ? interpolate(subLocal, [clickAt, clickAt + 24], [0, 1], CLAMP) : 0;
  const toastEnter = spring({
    frame: Math.max(0, subLocal - 120),
    fps,
    config: {damping: 14, stiffness: 150},
  });

  return (
    <AbsoluteFill
      style={{
        padding: `${OPSSKILL_THEME.layout.paddingTop}px ${OPSSKILL_THEME.layout.paddingX}px ${OPSSKILL_THEME.layout.paddingBottom}px`,
        fontFamily: OPSSKILL_FONTS.sans,
      }}
    >
      {/* 1. Verdict Scoreboard synced row-by-row */}
      {frame < blueprintOffsetFrame ? (
        <section
          aria-label="Final verdict scoreboard"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <header style={{textAlign: 'center', marginBottom: 52}}>
            <p
              style={{
                margin: '0 0 12px 0',
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 28,
                color: OPSSKILL_THEME.colors.emerald,
                letterSpacing: '0.18em',
              }}
            >
              FINAL VERDICT
            </p>
            <h1
              style={{
                margin: 0,
                fontFamily: OPSSKILL_FONTS.display,
                fontSize: 78,
                color: OPSSKILL_THEME.colors.textPrimary,
              }}
            >
              What Actually Works
            </h1>
          </header>

          <div style={{display: 'flex', flexDirection: 'column', gap: 28}}>
            {VERDICT_ROWS.map((row, idx) => {
              const trigger = rowTriggers[idx] ?? idx * 120;
              const enter = spring({
                frame: Math.max(0, frame - trigger),
                fps,
                config: {damping: 14, stiffness: 140},
              });
              const accent = row.pass ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.warningRed;
              const tint = row.pass ? OPSSKILL_THEME.colors.emeraldTint : OPSSKILL_THEME.colors.warningRedTint;

              return (
                <div
                  key={row.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: OPSSKILL_THEME.colors.surface,
                    border: `2px solid ${accent}`,
                    borderLeft: `10px solid ${accent}`,
                    borderRadius: 18,
                    padding: '38px 48px',
                    opacity: interpolate(enter, [0, 1], [0, 1], CLAMP),
                    transform: `translateX(${interpolate(enter, [0, 1], [-36, 0])}px)`,
                  }}
                >
                  <div>
                    <h2
                      style={{
                        margin: '0 0 10px 0',
                        fontFamily: OPSSKILL_FONTS.display,
                        fontSize: 44,
                        color: OPSSKILL_THEME.colors.textPrimary,
                      }}
                    >
                      {row.tool}
                    </h2>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 30,
                        color: OPSSKILL_THEME.colors.textMuted,
                      }}
                    >
                      {row.note}
                    </p>
                  </div>
                  <span
                    style={{
                      padding: '16px 38px',
                      borderRadius: 12,
                      backgroundColor: tint,
                      border: `2px solid ${accent}`,
                      fontFamily: OPSSKILL_FONTS.mono,
                      fontSize: 36,
                      fontWeight: 700,
                      color: accent,
                      letterSpacing: '0.08em',
                    }}
                  >
                    {row.verdict}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 2. Free Blueprint #02 + Next Video Stress-Test Teaser */}
      {showBlueprint ? (
        <section
          aria-label="Free blueprint and next video teaser"
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 56,
            opacity: interpolate(endEnter, [0, 1], [0, 1], CLAMP),
            transform: `translateY(${interpolate(endEnter, [0, 1], [24, 0])}px)`,
          }}
        >
          <div
            style={{
              width: 820,
              backgroundColor: OPSSKILL_THEME.colors.surface,
              border: `3px solid ${OPSSKILL_THEME.colors.emerald}`,
              borderRadius: 24,
              padding: '48px 50px',
            }}
          >
            <div style={{marginBottom: 24}}>
              <OpsSkillBrandMark size={44} opacity={1} />
            </div>
            <span
              style={{
                display: 'inline-block',
                padding: '10px 22px',
                borderRadius: 999,
                backgroundColor: OPSSKILL_THEME.colors.emeraldTint,
                border: `1px solid ${OPSSKILL_THEME.colors.emerald}`,
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 24,
                fontWeight: 700,
                color: OPSSKILL_THEME.colors.emeraldGlow,
                marginBottom: 24,
              }}
            >
              FREE • NO SIGN-UP
            </span>
            <h1
              style={{
                margin: '0 0 22px 0',
                fontFamily: OPSSKILL_FONTS.display,
                fontSize: 62,
                lineHeight: 1.12,
                color: OPSSKILL_THEME.colors.textPrimary,
              }}
            >
              FREE BLUEPRINT #02
            </h1>
            <p
              style={{
                margin: '0 0 34px 0',
                fontSize: 31,
                lineHeight: 1.48,
                color: OPSSKILL_THEME.colors.textSecondary,
              }}
            >
              Copy-paste Voice &amp; Rhythm Lock prompt, banned pattern blacklist &amp; 20-second
              checklist.
            </p>
            <div
              style={{
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 30,
                fontWeight: 700,
                color: OPSSKILL_THEME.colors.emerald,
              }}
            >
              LINK IN DESCRIPTION ↓
            </div>
          </div>

          <div
            style={{
              flex: 1,
              height: 520,
              border: `2px ${frame >= nextVidOffsetFrame ? 'solid' : 'dashed'} ${
                frame >= nextVidOffsetFrame ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.border
              }`,
              backgroundColor:
                frame >= nextVidOffsetFrame ? OPSSKILL_THEME.colors.surface : 'transparent',
              borderRadius: 24,
              padding: '48px 46px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              opacity: frame >= nextVidOffsetFrame ? interpolate(nextVidEnter, [0, 1], [0, 1], CLAMP) : 0.45,
              transform:
                frame >= nextVidOffsetFrame
                  ? `scale(${interpolate(nextVidEnter, [0, 1], [0.94, 1], CLAMP)})`
                  : 'scale(1)',
            }}
          >
            <span
              style={{
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 26,
                fontWeight: 700,
                color: OPSSKILL_THEME.colors.emerald,
                marginBottom: 20,
                letterSpacing: '0.16em',
              }}
            >
              UP NEXT • LIVE STRESS TEST
            </span>
            <h2
              style={{
                margin: '0 0 24px 0',
                fontFamily: OPSSKILL_FONTS.display,
                fontSize: 54,
                lineHeight: 1.15,
                color: OPSSKILL_THEME.colors.textPrimary,
              }}
            >
              4-Line Prompt vs. 500-Word Mega Prompt
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 30,
                color: OPSSKILL_THEME.colors.textMuted,
              }}
            >
              3 real tasks tested head-to-head. Which one actually wins?
            </p>
          </div>
        </section>
      ) : null}

      {/* 3. Exact Channel Subscribe Screenshot + Animated Cursor Click */}
      {showSubscribe ? (
        <section
          aria-label="Subscribe to OpsSkill AI channel"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: interpolate(subEnter, [0, 1], [0, 1], CLAMP),
            transform: `translateY(${interpolate(subEnter, [0, 1], [30, 0])}px) scale(${interpolate(subEnter, [0, 1], [0.94, 1], CLAMP)})`,
          }}
        >
          <div style={{marginBottom: 26, display: 'flex', alignItems: 'center', gap: 22}}>
            <OpsSkillBrandMark size={48} opacity={1} />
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
              DON&rsquo;T MISS THE NEXT TEST
            </span>
          </div>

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

          {/* Comment CTA toast */}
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
            DROP THE WORST AI PHRASE IN THE COMMENTS ↓
          </div>
        </section>
      ) : null}
    </AbsoluteFill>
  );
};
