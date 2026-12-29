import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {OPSSKILL_FONTS} from '../fonts';
import {OPSSKILL_THEME} from '../theme';
import {OpsSkillBrandMark} from './BrandMark';
import {SubscribeOutro} from './SubscribeOutro';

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

      {/* 3. Reusable Channel Subscribe Screenshot + Animated Cursor Click */}
      {showSubscribe ? (
        <SubscribeOutro
          startFrame={subscribeOffsetFrame}
          clickAtFrame={63}
          toastDelayFrames={120}
          badgeText="DON’T MISS THE NEXT TEST"
          toastText="DROP THE WORST AI PHRASE IN THE COMMENTS ↓"
          withAudio={false}
          fadeOut={false}
        />
      ) : null}
    </AbsoluteFill>
  );
};
