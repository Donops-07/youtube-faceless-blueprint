import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {OPSSKILL_FONTS} from '../fonts';
import {OPSSKILL_THEME} from '../theme';

interface Beat4ThreeStepFilterProps {
  readonly step1OffsetFrame: number;
  readonly step2OffsetFrame: number;
  readonly step2RuleOffsets: readonly [number, number, number, number];
  readonly diff1OffsetFrame: number;
  readonly diff1AfterOffsetFrame: number;
  readonly diff1CheckOffsetFrame: number;
  readonly diff2OffsetFrame: number;
  readonly diff2AfterOffsetFrame: number;
  readonly step3OffsetFrame: number;
  readonly step3TickOffsets: readonly [number, number, number];
}

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const LOCK_RULES = [
  '01  BAN filler words: delve, landscape, leverage, testament',
  '02  BAN "Not just X — it\'s Y" contrast & cap rule-of-3 to 1',
  '03  FORCE varied rhythm: mix 5-word lines with 20-word detail',
  '04  START with the main point in sentence 1 (no throat-clearing)',
] as const;

export const Beat4ThreeStepFilter: React.FC<Beat4ThreeStepFilterProps> = ({
  step1OffsetFrame,
  step2OffsetFrame,
  step2RuleOffsets,
  diff1OffsetFrame,
  diff1AfterOffsetFrame,
  diff1CheckOffsetFrame,
  diff2OffsetFrame,
  diff2AfterOffsetFrame,
  step3OffsetFrame,
  step3TickOffsets,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  let stage: 'intro' | 'step1' | 'step2' | 'diff1' | 'diff2' | 'step3' = 'intro';
  if (frame >= step3OffsetFrame) stage = 'step3';
  else if (frame >= diff2OffsetFrame) stage = 'diff2';
  else if (frame >= diff1OffsetFrame) stage = 'diff1';
  else if (frame >= step2OffsetFrame) stage = 'step2';
  else if (frame >= step1OffsetFrame) stage = 'step1';

  const activeStep = stage === 'step1' ? 1 : stage === 'step2' || stage === 'diff1' || stage === 'diff2' ? 2 : stage === 'step3' ? 3 : 0;

  return (
    <AbsoluteFill
      style={{
        padding: `84px ${OPSSKILL_THEME.layout.paddingX}px ${OPSSKILL_THEME.layout.paddingBottom}px`,
        fontFamily: OPSSKILL_FONTS.sans,
      }}
    >
      {/* Top 3-node emerald pipeline */}
      <nav
        aria-label="Three-step anti-slop filter pipeline"
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 20,
          marginBottom: 42,
        }}
      >
        {[
          {n: 1, label: 'STEP 1: 3 RAW ANCHORS'},
          {n: 2, label: 'STEP 2: VOICE & RHYTHM LOCK'},
          {n: 3, label: 'STEP 3: 20-SECOND CUT'},
        ].map((item, idx) => {
          const lit = activeStep === item.n || stage === 'intro';
          return (
            <React.Fragment key={item.n}>
              <div
                style={{
                  padding: '12px 26px',
                  borderRadius: 12,
                  border: `2px solid ${lit ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.border}`,
                  backgroundColor: lit ? OPSSKILL_THEME.colors.emeraldTint : OPSSKILL_THEME.colors.surface,
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 22,
                  fontWeight: 700,
                  color: lit ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.textMuted,
                }}
              >
                {item.label}
              </div>
              {idx < 2 ? (
                <span style={{color: OPSSKILL_THEME.colors.emerald, fontSize: 28, fontWeight: 700}}>→</span>
              ) : null}
            </React.Fragment>
          );
        })}
      </nav>

      {/* Intro */}
      {stage === 'intro' ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: '0 0 18px 0',
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              color: OPSSKILL_THEME.colors.emerald,
              letterSpacing: '0.18em',
            }}
          >
            $0 • WORKS ON CHATGPT, CLAUDE &amp; GEMINI
          </p>
          <h1
            style={{
              margin: 0,
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 88,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            The 3-Step Anti-Slop Filter
          </h1>
        </section>
      ) : null}

      {/* Step 1: 3 Raw Anchors */}
      {stage === 'step1' ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <h1
            style={{
              margin: '0 0 48px 0',
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 70,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            Feed 3 Raw Anchors First (15 Seconds)
          </h1>
          <div style={{display: 'flex', flexDirection: 'column', gap: 26, width: 1220}}>
            {[
              '1. One concrete number or date',
              '2. One real friction point or honest observation',
              '3. One exact next step or blocker',
            ].map((pin, idx) => {
              const local = Math.max(0, frame - (step1OffsetFrame + idx * 35));
              const enter = spring({frame: local, fps, config: {damping: 14, stiffness: 150}});
              return (
                <div
                  key={pin}
                  style={{
                    backgroundColor: OPSSKILL_THEME.colors.surface,
                    border: `2px solid ${OPSSKILL_THEME.colors.emerald}`,
                    borderRadius: 16,
                    padding: '32px 44px',
                    fontSize: 40,
                    fontWeight: 700,
                    color: OPSSKILL_THEME.colors.textPrimary,
                    opacity: interpolate(enter, [0, 1], [0, 1], CLAMP),
                    transform: `translateX(${interpolate(enter, [0, 1], [-32, 0])}px)`,
                  }}
                >
                  <span style={{color: OPSSKILL_THEME.colors.emerald, marginRight: 18}}>●</span>
                  {pin}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Step 2: Voice & Rhythm Lock Terminal */}
      {stage === 'step2' ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <h1
            style={{
              margin: '0 0 40px 0',
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 66,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            Paste These 4 Structural Rules Below Your Facts
          </h1>
          <div
            style={{
              width: 1480,
              backgroundColor: OPSSKILL_THEME.colors.surfaceDark,
              border: `2px solid ${OPSSKILL_THEME.colors.emerald}`,
              borderRadius: 20,
              padding: '44px 52px',
              fontFamily: OPSSKILL_FONTS.mono,
            }}
          >
            <div
              style={{
                fontSize: 24,
                color: OPSSKILL_THEME.colors.textMuted,
                marginBottom: 28,
                borderBottom: `1px solid ${OPSSKILL_THEME.colors.border}`,
                paddingBottom: 16,
              }}
            >
              voice-and-rhythm-lock.prompt
            </div>
            <div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
              {LOCK_RULES.map((rule, idx) => {
                const trigger = step2RuleOffsets[idx] ?? step2OffsetFrame + 40 + idx * 110;
                const lit = frame >= trigger;
                return (
                  <div
                    key={rule}
                    style={{
                      fontSize: 32,
                      lineHeight: 1.4,
                      color: lit ? OPSSKILL_THEME.colors.emeraldGlow : OPSSKILL_THEME.colors.textMuted,
                      opacity: lit ? 1 : 0.35,
                      backgroundColor: lit ? OPSSKILL_THEME.colors.emeraldTint : 'transparent',
                      padding: '16px 24px',
                      borderRadius: 10,
                    }}
                  >
                    {rule}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* Side-by-Side Diff #1 (Office Update) */}
      {stage === 'diff1' ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <header style={{textAlign: 'center', marginBottom: 38}}>
            <p
              style={{
                margin: '0 0 10px 0',
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 26,
                color: OPSSKILL_THEME.colors.emerald,
                letterSpacing: '0.16em',
              }}
            >
              LIVE SIDE-BY-SIDE DIFF #1 • FRIDAY OFFICE UPDATE
            </p>
            <h1
              style={{
                margin: 0,
                fontFamily: OPSSKILL_FONTS.display,
                fontSize: 66,
                color: OPSSKILL_THEME.colors.textPrimary,
              }}
            >
              Default AI vs. 3-Step Filter
            </h1>
          </header>

          <div style={{display: 'flex', gap: 36, alignItems: 'stretch'}}>
            <div
              style={{
                flex: 1,
                backgroundColor: OPSSKILL_THEME.colors.surface,
                border: `2px solid ${OPSSKILL_THEME.colors.warningRed}`,
                borderRadius: 20,
                padding: '40px 42px',
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  padding: '8px 18px',
                  borderRadius: 8,
                  backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 26,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.warningRed,
                  marginBottom: 28,
                }}
              >
                DEFAULT AI
              </span>
              <p
                style={{
                  margin: 0,
                  fontSize: 34,
                  lineHeight: 1.55,
                  color: OPSSKILL_THEME.colors.textSecondary,
                }}
              >
                &ldquo;This week marked a significant milestone by streamlining our core processes,
                optimizing timelines, and fostering cross-functional collaboration, positioning us
                well for success.&rdquo;
              </p>
            </div>

            <div
              style={{
                flex: 1,
                backgroundColor: OPSSKILL_THEME.colors.surface,
                border: `3px solid ${OPSSKILL_THEME.colors.emerald}`,
                borderRadius: 20,
                padding: '40px 42px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: interpolate(frame, [diff1AfterOffsetFrame - 4, diff1AfterOffsetFrame + 14], [0.18, 1], CLAMP),
              }}
            >
              <div>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '8px 18px',
                    borderRadius: 8,
                    backgroundColor: OPSSKILL_THEME.colors.emeraldTint,
                    fontFamily: OPSSKILL_FONTS.mono,
                    fontSize: 26,
                    fontWeight: 700,
                    color: OPSSKILL_THEME.colors.emerald,
                    marginBottom: 28,
                  }}
                >
                  3-STEP FILTER
                </span>
                <p
                  style={{
                    margin: 0,
                    fontSize: 34,
                    lineHeight: 1.55,
                    color: OPSSKILL_THEME.colors.textPrimary,
                  }}
                >
                  &ldquo;We fixed the onboarding timeout bug on Thursday. Two items remain open:
                  Priya is adjusting the mobile table layout tomorrow, and we need legal sign-off
                  before Tuesday at 2 PM. Nothing else blocks the May 1 launch.&rdquo;
                </p>
              </div>
              <div
                style={{
                  marginTop: 28,
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 26,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.emeraldGlow,
                  opacity: interpolate(frame, [diff1CheckOffsetFrame - 6, diff1CheckOffsetFrame + 12], [0, 1], CLAMP),
                }}
              >
                ✓ 3 CONCRETE FACTS • VARIED RHYTHM
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Side-by-Side Diff #2 (Student Essay Intro) */}
      {stage === 'diff2' ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <header style={{textAlign: 'center', marginBottom: 38}}>
            <p
              style={{
                margin: '0 0 10px 0',
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 26,
                color: OPSSKILL_THEME.colors.emerald,
                letterSpacing: '0.16em',
              }}
            >
              LIVE SIDE-BY-SIDE DIFF #2 • STUDENT ESSAY INTRO
            </p>
            <h1
              style={{
                margin: 0,
                fontFamily: OPSSKILL_FONTS.display,
                fontSize: 66,
                color: OPSSKILL_THEME.colors.textPrimary,
              }}
            >
              Same Filter. Real Academic Voice.
            </h1>
          </header>

          <div style={{display: 'flex', gap: 36, alignItems: 'stretch'}}>
            <div
              style={{
                flex: 1,
                backgroundColor: OPSSKILL_THEME.colors.surface,
                border: `2px solid ${OPSSKILL_THEME.colors.warningRed}`,
                borderRadius: 20,
                padding: '40px 42px',
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  padding: '8px 18px',
                  borderRadius: 8,
                  backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 26,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.warningRed,
                  marginBottom: 28,
                }}
              >
                DEFAULT AI
              </span>
              <p
                style={{
                  margin: 0,
                  fontSize: 34,
                  lineHeight: 1.55,
                  color: OPSSKILL_THEME.colors.textSecondary,
                }}
              >
                &ldquo;In today&rsquo;s rapidly evolving digital landscape, remote work has emerged
                as a pivotal force, not just shifting offices, but transforming balance, autonomy,
                and accountability.&rdquo;
              </p>
            </div>

            <div
              style={{
                flex: 1,
                backgroundColor: OPSSKILL_THEME.colors.surface,
                border: `3px solid ${OPSSKILL_THEME.colors.emerald}`,
                borderRadius: 20,
                padding: '40px 42px',
                opacity: interpolate(frame, [diff2AfterOffsetFrame - 4, diff2AfterOffsetFrame + 14], [0.18, 1], CLAMP),
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  padding: '8px 18px',
                  borderRadius: 8,
                  backgroundColor: OPSSKILL_THEME.colors.emeraldTint,
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 26,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.emerald,
                  marginBottom: 28,
                }}
              >
                3-STEP FILTER
              </span>
              <p
                style={{
                  margin: 0,
                  fontSize: 34,
                  lineHeight: 1.55,
                  color: OPSSKILL_THEME.colors.textPrimary,
                }}
              >
                &ldquo;Remote work cuts commute time, yet it doesn&rsquo;t automatically make teams
                faster. In Bloom&rsquo;s 2022 hybrid study, coordination delays rose whenever teams
                skipped overlap hours. Productivity depends less on location than on handoffs.&rdquo;
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* Step 3: 20-Second Read-Aloud Cut */}
      {stage === 'step3' ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <h1
            style={{
              margin: '0 0 48px 0',
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 74,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            20-Second Read-Aloud Cut
          </h1>
          <div style={{display: 'flex', flexDirection: 'column', gap: 26, width: 1220}}>
            {[
              'Delete the opening line if it only warms up the topic',
              'Swap any word you would never say out loud to a friend',
              'Cut one extra adjective per paragraph',
            ].map((item, idx) => {
              const tickTrigger = step3TickOffsets[idx] ?? step3OffsetFrame + 40 + idx * 60;
              const checked = frame >= tickTrigger;
              return (
                <div
                  key={item}
                  style={{
                    backgroundColor: OPSSKILL_THEME.colors.surface,
                    border: `2px solid ${checked ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.border}`,
                    borderRadius: 16,
                    padding: '32px 44px',
                    fontSize: 38,
                    fontWeight: 600,
                    color: OPSSKILL_THEME.colors.textPrimary,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 24,
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      width: 50,
                      height: 50,
                      borderRadius: 12,
                      backgroundColor: checked ? OPSSKILL_THEME.colors.emerald : 'transparent',
                      border: `2px solid ${OPSSKILL_THEME.colors.emerald}`,
                      color: OPSSKILL_THEME.colors.background,
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: OPSSKILL_FONTS.mono,
                      fontSize: 30,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {checked ? '✓' : ''}
                  </span>
                  <span>{item}</span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </AbsoluteFill>
  );
};
