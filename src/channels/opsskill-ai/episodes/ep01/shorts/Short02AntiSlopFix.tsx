import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {OpsSkillBrandMark} from '../../../components/BrandMark';
import {OPSSKILL_FONTS} from '../../../fonts';
import {OPSSKILL_THEME} from '../../../theme';
import {ShortsShell} from './ShortsShell';
import {SHORT02_CUES, SHORT02_TIMELINE} from './shortsTimeline';

export interface Short02Props {
  readonly hasMusic?: boolean;
}

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const STEPS = [
  {
    id: 'step-1',
    num: '1',
    title: '3 RAW ANCHORS',
    detail: '1 number • 1 friction point • 1 next step',
  },
  {
    id: 'step-2',
    num: '2',
    title: 'VOICE & RHYTHM LOCK',
    detail: 'Ban filler • mix short & long lines',
  },
  {
    id: 'step-3',
    num: '3',
    title: '20-SECOND CUT',
    detail: 'Read out loud • chop warm-up line',
  },
] as const;

export const Short02AntiSlopFix: React.FC<Short02Props> = ({hasMusic = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const isHook = frame < SHORT02_CUES.checklistStartFrame;
  const isChecklist =
    frame >= SHORT02_CUES.checklistStartFrame && frame < SHORT02_CUES.diffStartFrame;
  const isDiff = frame >= SHORT02_CUES.diffStartFrame && frame < SHORT02_CUES.bridgeStartFrame;
  const isBridge = frame >= SHORT02_CUES.bridgeStartFrame;

  // 1. Hook Banner
  const hookEnter = spring({frame, fps, config: {damping: 12, stiffness: 175}});

  // 2. Checklist
  const checkLocal = Math.max(0, frame - SHORT02_CUES.checklistStartFrame);
  const checkEnter = spring({frame: checkLocal, fps, config: {damping: 14, stiffness: 145}});
  const step2Lit = frame >= SHORT02_CUES.step2HighlightFrame;

  // 3. Before / After Diff
  const diffLocal = Math.max(0, frame - SHORT02_CUES.diffStartFrame);
  const diffEnter = spring({frame: diffLocal, fps, config: {damping: 14, stiffness: 140}});
  const strikeP = interpolate(
    frame,
    [SHORT02_CUES.beforeCardFrame + 24, SHORT02_CUES.beforeCardFrame + 84],
    [0, 1],
    CLAMP
  );
  const showAfter = frame >= SHORT02_CUES.afterCardFrame;
  const afterEnter = spring({
    frame: Math.max(0, frame - SHORT02_CUES.afterCardFrame),
    fps,
    config: {damping: 13, stiffness: 150},
  });
  const showPass = frame >= SHORT02_CUES.passBadgeFrame;
  const passEnter = spring({
    frame: Math.max(0, frame - SHORT02_CUES.passBadgeFrame),
    fps,
    config: {damping: 11, stiffness: 195},
  });

  // 4. Bridge Card
  const bridgeLocal = Math.max(0, frame - SHORT02_CUES.bridgeStartFrame);
  const bridgeEnter = spring({frame: bridgeLocal, fps, config: {damping: 13, stiffness: 150}});
  const arrowBob = Math.sin((bridgeLocal / fps) * Math.PI * 2.5) * 10;

  return (
    <ShortsShell
      timeline={SHORT02_TIMELINE}
      accentColor={OPSSKILL_THEME.colors.emerald}
      hasMusic={hasMusic}
    >
      {/* 1. 0–3s HOOK BANNER */}
      {isHook ? (
        <section
          aria-label="Hook: Stop sounding like AI"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 28,
            opacity: interpolate(hookEnter, [0, 1], [0, 1], CLAMP),
            transform: `scale(${interpolate(hookEnter, [0, 1], [0.9, 1], CLAMP)})`,
          }}
        >
          <span
            style={{
              padding: '12px 28px',
              borderRadius: 999,
              backgroundColor: OPSSKILL_THEME.colors.emeraldTint,
              border: `2.5px solid ${OPSSKILL_THEME.colors.emerald}`,
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: OPSSKILL_THEME.colors.emeraldGlow,
            }}
          >
            FREE 3-STEP FIX
          </span>

          <h1
            style={{
              margin: 0,
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 82,
              lineHeight: 1.05,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            STOP SOUNDING
            <br />
            <span style={{color: OPSSKILL_THEME.colors.emerald}}>LIKE AI</span>
          </h1>

          <div
            aria-hidden="true"
            style={{
              width: 560,
              height: 6,
              borderRadius: 999,
              backgroundColor: OPSSKILL_THEME.colors.emerald,
              transform: `scaleX(${interpolate(frame, [8, 45], [0, 1], CLAMP)})`,
            }}
          />

          <p
            style={{
              margin: 0,
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 25,
              color: OPSSKILL_THEME.colors.textMuted,
              letterSpacing: '0.06em',
            }}
          >
            WORKS ON CHATGPT • CLAUDE • GEMINI
          </p>
        </section>
      ) : null}

      {/* 2. STACKED 3-STEP RULE CHECKLIST */}
      {isChecklist ? (
        <section
          aria-label="3-Step Anti-Slop Filter checklist"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 26,
            opacity: interpolate(checkEnter, [0, 1], [0, 1], CLAMP),
          }}
        >
          <span
            style={{
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: OPSSKILL_THEME.colors.emerald,
            }}
          >
            THE 3-STEP ANTI-SLOP FILTER
          </span>

          {STEPS.map((step, idx) => {
            const lit = idx === 0 ? true : idx === 1 ? step2Lit : false;
            const enter = spring({
              frame: Math.max(0, checkLocal - idx * 14),
              fps,
              config: {damping: 14, stiffness: 150},
            });

            return (
              <div
                key={step.id}
                style={{
                  backgroundColor: OPSSKILL_THEME.colors.surface,
                  border: `2.5px solid ${lit ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.border}`,
                  borderLeft: `10px solid ${lit ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.border}`,
                  borderRadius: 22,
                  padding: '30px 32px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  opacity: interpolate(enter, [0, 1], [0, 1], CLAMP) * (lit ? 1 : 0.56),
                  transform: `translateX(${interpolate(enter, [0, 1], [-24, 0], CLAMP)}px)`,
                }}
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    flexShrink: 0,
                    backgroundColor: lit
                      ? OPSSKILL_THEME.colors.emeraldTint
                      : OPSSKILL_THEME.colors.surfaceDark,
                    border: `2.5px solid ${lit ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: OPSSKILL_FONTS.mono,
                    fontSize: 32,
                    fontWeight: 700,
                    color: lit ? OPSSKILL_THEME.colors.emeraldGlow : OPSSKILL_THEME.colors.textMuted,
                  }}
                >
                  {step.num}
                </div>
                <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
                  <h2
                    style={{
                      margin: 0,
                      fontFamily: OPSSKILL_FONTS.display,
                      fontSize: 36,
                      color: OPSSKILL_THEME.colors.textPrimary,
                    }}
                  >
                    {step.title}
                  </h2>
                  <p
                    style={{
                      margin: 0,
                      fontFamily: OPSSKILL_FONTS.mono,
                      fontSize: 22,
                      color: lit ? OPSSKILL_THEME.colors.emeraldGlow : OPSSKILL_THEME.colors.textMuted,
                    }}
                  >
                    {step.detail}
                  </p>
                </div>
              </div>
            );
          })}
        </section>
      ) : null}

      {/* 3. VERTICAL BEFORE / AFTER OFFICE UPDATE DIFF */}
      {isDiff ? (
        <section
          aria-label="Live before and after office update rewrite"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
            opacity: interpolate(diffEnter, [0, 1], [0, 1], CLAMP),
          }}
        >
          {/* TOP RED CARD: BEFORE (DEFAULT AI) */}
          <div
            style={{
              backgroundColor: OPSSKILL_THEME.colors.surface,
              border: `2.5px solid ${OPSSKILL_THEME.colors.warningRed}`,
              borderRadius: 24,
              padding: '26px 30px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14,
              }}
            >
              <span
                style={{
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 22,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.warningRed,
                }}
              >
                BEFORE (DEFAULT AI)
              </span>
              <span
                style={{
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 18,
                  color: '#FCA5A5',
                }}
              >
                0 REAL FACTS
              </span>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: 30,
                lineHeight: 1.48,
                color: OPSSKILL_THEME.colors.textSecondary,
              }}
            >
              This week marked a{' '}
              <span
                style={{
                  color: '#FCA5A5',
                  textDecoration: strikeP > 0.2 ? 'line-through' : 'none',
                  textDecorationColor: OPSSKILL_THEME.colors.warningRed,
                  textDecorationThickness: 4,
                }}
              >
                significant milestone
              </span>{' '}
              by{' '}
              <span
                style={{
                  color: '#FCA5A5',
                  textDecoration: strikeP > 0.5 ? 'line-through' : 'none',
                  textDecorationColor: OPSSKILL_THEME.colors.warningRed,
                  textDecorationThickness: 4,
                }}
              >
                streamlining
              </span>{' '}
              core processes and{' '}
              <span
                style={{
                  color: '#FCA5A5',
                  textDecoration: strikeP > 0.8 ? 'line-through' : 'none',
                  textDecorationColor: OPSSKILL_THEME.colors.warningRed,
                  textDecorationThickness: 4,
                }}
              >
                fostering
              </span>{' '}
              cross-functional collaboration.
            </p>
          </div>

          {/* BOTTOM EMERALD CARD: AFTER (38 WORDS) */}
          <div
            style={{
              backgroundColor: OPSSKILL_THEME.colors.surface,
              border: `2.5px solid ${showAfter ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.border}`,
              borderRadius: 24,
              padding: '26px 30px',
              opacity: showAfter ? interpolate(afterEnter, [0, 1], [0, 1], CLAMP) : 0.35,
              transform: showAfter
                ? `translateY(${interpolate(afterEnter, [0, 1], [24, 0], CLAMP)}px)`
                : 'translateY(12px)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14,
              }}
            >
              <span
                style={{
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 22,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.emerald,
                }}
              >
                AFTER (38 WORDS)
              </span>
              <span
                style={{
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 18,
                  color: OPSSKILL_THEME.colors.emeraldGlow,
                }}
              >
                3 CONCRETE FACTS
              </span>
            </div>
            <p
              style={{
                margin: 0,
                fontSize: 30,
                lineHeight: 1.48,
                color: OPSSKILL_THEME.colors.textPrimary,
              }}
            >
              We patched the login bug on{' '}
              <span
                style={{
                  backgroundColor: OPSSKILL_THEME.colors.emeraldTint,
                  color: OPSSKILL_THEME.colors.emeraldGlow,
                  padding: '2px 10px',
                  borderRadius: 8,
                  fontWeight: 700,
                }}
              >
                Thursday
              </span>
              . Two items remain: mobile table fix tomorrow and legal sign-off by{' '}
              <span
                style={{
                  backgroundColor: OPSSKILL_THEME.colors.emeraldTint,
                  color: OPSSKILL_THEME.colors.emeraldGlow,
                  padding: '2px 10px',
                  borderRadius: 8,
                  fontWeight: 700,
                }}
              >
                Tuesday 2 PM
              </span>
              . Nothing else blocks the{' '}
              <span
                style={{
                  backgroundColor: OPSSKILL_THEME.colors.emeraldTint,
                  color: OPSSKILL_THEME.colors.emeraldGlow,
                  padding: '2px 10px',
                  borderRadius: 8,
                  fontWeight: 700,
                }}
              >
                May 1
              </span>{' '}
              launch.
            </p>
          </div>

          {/* PASS Badge */}
          {showPass ? (
            <div
              style={{
                alignSelf: 'center',
                padding: '14px 34px',
                borderRadius: 999,
                backgroundColor: OPSSKILL_THEME.colors.emerald,
                color: OPSSKILL_THEME.colors.background,
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 28,
                fontWeight: 700,
                letterSpacing: '0.06em',
                opacity: interpolate(passEnter, [0, 1], [0, 1], CLAMP),
                transform: `scale(${interpolate(passEnter, [0, 1], [0.82, 1], CLAMP)})`,
              }}
            >
              ✓ PASS • HUMAN RHYTHM
            </div>
          ) : null}
        </section>
      ) : null}

      {/* 4. FINAL 3s BRIDGE CARD */}
      {isBridge ? (
        <section
          aria-label="Copy free prompt in full video"
          style={{
            backgroundColor: OPSSKILL_THEME.colors.surface,
            border: `3.5px solid ${OPSSKILL_THEME.colors.emerald}`,
            borderRadius: 28,
            padding: '54px 44px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 24,
            opacity: interpolate(bridgeEnter, [0, 1], [0, 1], CLAMP),
            transform: `scale(${interpolate(bridgeEnter, [0, 1], [0.92, 1], CLAMP)})`,
          }}
        >
          <OpsSkillBrandMark size={50} opacity={1} />
          <h2
            style={{
              margin: 0,
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 58,
              lineHeight: 1.08,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            COPY FREE PROMPT IN
            <br />
            <span style={{color: OPSSKILL_THEME.colors.emerald}}>FULL VIDEO</span>
          </h2>
          <p
            style={{
              margin: 0,
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 24,
              color: OPSSKILL_THEME.colors.textMuted,
            }}
          >
            BLUEPRINT #02 • NO SIGN-UP
          </p>
          <div
            aria-hidden="true"
            style={{
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 72,
              lineHeight: 1,
              color: OPSSKILL_THEME.colors.emeraldGlow,
              transform: `translate(-28px, ${arrowBob}px) rotate(18deg)`,
            }}
          >
            ↓
          </div>
        </section>
      ) : null}
    </ShortsShell>
  );
};
