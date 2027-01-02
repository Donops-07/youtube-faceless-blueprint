import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {OpsSkillBrandMark} from '../../../components/BrandMark';
import {OPSSKILL_FONTS} from '../../../fonts';
import {OPSSKILL_THEME} from '../../../theme';
import {ShortsShell} from './ShortsShell';
import {SHORT01_CUES, SHORT01_TIMELINE} from './shortsTimeline';

export interface Short01Props {
  readonly hasMusic?: boolean;
}

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const AI_BARS = [
  {id: 'ai-s1', label: 'S1', words: 18},
  {id: 'ai-s2', label: 'S2', words: 19},
  {id: 'ai-s3', label: 'S3', words: 17},
  {id: 'ai-s4', label: 'S4', words: 18},
] as const;

const HUMAN_BARS = [
  {id: 'hu-s1', label: 'S1', words: 5},
  {id: 'hu-s2', label: 'S2', words: 22},
  {id: 'hu-s3', label: 'S3', words: 9},
  {id: 'hu-s4', label: 'S4', words: 14},
  {id: 'hu-s5', label: 'S5', words: 4},
] as const;

const TYPED_PROMPT = 'Make it sound more human';
const MAX_WORDS = 24;

export const Short01RhythmGraph: React.FC<Short01Props> = ({hasMusic = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const isHook = frame < SHORT01_CUES.chartStartFrame;
  const isChart =
    frame >= SHORT01_CUES.chartStartFrame && frame < SHORT01_CUES.failCutStartFrame;
  const isFail =
    frame >= SHORT01_CUES.failCutStartFrame && frame < SHORT01_CUES.bridgeStartFrame;
  const isBridge = frame >= SHORT01_CUES.bridgeStartFrame;

  // 1. Hook Banner (0-3s)
  const hookEnter = spring({frame, fps, config: {damping: 12, stiffness: 175}});
  const scanX = interpolate(frame, [10, 78], [0, 860], CLAMP);

  // 2. Vertical Split Chart
  const chartLocal = Math.max(0, frame - SHORT01_CUES.chartStartFrame);
  const chartEnter = spring({frame: chartLocal, fps, config: {damping: 14, stiffness: 140}});
  const metronomeBeat = Math.floor(chartLocal / 15) % 2; // crisp 0.5s deterministic tick
  const aiActive = frame >= SHORT01_CUES.aiBarsStartFrame;
  const humanActive = frame >= SHORT01_CUES.humanBarsStartFrame;

  // Subtle retention zoom shift when human bars light up
  const chartFocusScale = humanActive
    ? interpolate(frame, [SHORT01_CUES.humanBarsStartFrame, SHORT01_CUES.humanBarsStartFrame + 16], [1, 1.02], CLAMP)
    : 1;

  // 3. Failed Workaround Cutaway
  const failLocal = Math.max(0, frame - SHORT01_CUES.failCutStartFrame);
  const failEnter = spring({frame: failLocal, fps, config: {damping: 14, stiffness: 140}});
  const typedLen = Math.min(
    TYPED_PROMPT.length,
    Math.floor(interpolate(failLocal, [14, 96], [0, TYPED_PROMPT.length], CLAMP))
  );
  const showReply = failLocal >= SHORT01_CUES.failReplyOffsetFrame;
  const replyEnter = spring({
    frame: Math.max(0, failLocal - SHORT01_CUES.failReplyOffsetFrame),
    fps,
    config: {damping: 13, stiffness: 160},
  });
  const showStamp = failLocal >= SHORT01_CUES.failStampOffsetFrame;
  const stampEnter = spring({
    frame: Math.max(0, failLocal - SHORT01_CUES.failStampOffsetFrame),
    fps,
    config: {damping: 10, stiffness: 210},
  });

  // 4. Bridge Card (final 3s)
  const bridgeLocal = Math.max(0, frame - SHORT01_CUES.bridgeStartFrame);
  const bridgeEnter = spring({frame: bridgeLocal, fps, config: {damping: 13, stiffness: 150}});
  const arrowBob = Math.sin((bridgeLocal / fps) * Math.PI * 2.5) * 10;

  return (
    <ShortsShell
      timeline={SHORT01_TIMELINE}
      accentColor={isBridge ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.warningRed}
      hasMusic={hasMusic}
    >
      {/* 1. 0–3s HOOK BANNER */}
      {isHook ? (
        <section
          aria-label="Hook: The Flat Rhythm Trap"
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
              backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
              border: `2.5px solid ${OPSSKILL_THEME.colors.warningRed}`,
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: OPSSKILL_THEME.colors.warningRed,
            }}
          >
            AI WRITING TELL #2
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
            THE FLAT
            <br />
            <span style={{color: OPSSKILL_THEME.colors.warningRed}}>RHYTHM</span> TRAP
          </h1>

          {/* Scanner line with explicit userSpaceOnUse gradient */}
          <svg width={860} height={18} viewBox="0 0 860 18" aria-hidden="true">
            <defs>
              <linearGradient
                id="short01-scan-grad"
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="9"
                x2="860"
                y2="9"
              >
                <stop offset="0%" stopColor={OPSSKILL_THEME.colors.warningRed} stopOpacity="0.2" />
                <stop offset="50%" stopColor={OPSSKILL_THEME.colors.warningRed} stopOpacity="1" />
                <stop offset="100%" stopColor={OPSSKILL_THEME.colors.emerald} stopOpacity="0.8" />
              </linearGradient>
            </defs>
            <line
              x1="0"
              y1="9"
              x2="860"
              y2="9"
              stroke="url(#short01-scan-grad)"
              strokeWidth={4}
              strokeLinecap="round"
            />
            <circle cx={scanX} cy={9} r={7} fill={OPSSKILL_THEME.colors.textPrimary} />
          </svg>

          <p
            style={{
              margin: 0,
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 26,
              color: OPSSKILL_THEME.colors.textMuted,
              letterSpacing: '0.06em',
            }}
          >
            18 • 19 • 17 • 18 WORDS = INSTANTLY SPOTTED
          </p>
        </section>
      ) : null}

      {/* 2. VERTICAL SPLIT BAR CHART */}
      {isChart ? (
        <section
          aria-label="Sentence length comparison: Default AI vs Real Human"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
            opacity: interpolate(chartEnter, [0, 1], [0, 1], CLAMP),
            transform: `scale(${chartFocusScale})`,
          }}
        >
          {/* Compact header pill */}
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <span
              style={{
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: OPSSKILL_THEME.colors.textMuted,
              }}
            >
              WORDS PER SENTENCE
            </span>
            <span
              style={{
                padding: '6px 16px',
                borderRadius: 999,
                backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
                border: `1.5px solid ${OPSSKILL_THEME.colors.warningRed}`,
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 18,
                fontWeight: 700,
                color: OPSSKILL_THEME.colors.warningRed,
              }}
            >
              {metronomeBeat === 0 ? 'TICK ●' : '● TOCK'}
            </span>
          </div>

          {/* TOP CARD: DEFAULT AI (Flat Red Metronome) */}
          <div
            style={{
              backgroundColor: OPSSKILL_THEME.colors.surface,
              border: `2.5px solid ${OPSSKILL_THEME.colors.warningRed}`,
              borderRadius: 24,
              padding: '26px 30px',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <span
                style={{
                  fontFamily: OPSSKILL_FONTS.display,
                  fontSize: 34,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.warningRed,
                }}
              >
                DEFAULT AI
              </span>
              <span
                style={{
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 22,
                  color: '#FCA5A5',
                }}
              >
                FLAT METRONOME
              </span>
            </div>

            {AI_BARS.map((bar, idx) => {
              const delay = aiActive ? SHORT01_CUES.aiBarsStartFrame + idx * 14 : SHORT01_CUES.chartStartFrame + idx * 10;
              const grow = spring({
                frame: Math.max(0, frame - delay),
                fps,
                config: {damping: 14, stiffness: 120},
              });
              const targetPct = (bar.words / MAX_WORDS) * 100;
              const basePct = aiActive ? targetPct : targetPct * 0.42;

              return (
                <div
                  key={bar.id}
                  style={{display: 'flex', alignItems: 'center', gap: 16}}
                >
                  <span
                    style={{
                      width: 46,
                      fontFamily: OPSSKILL_FONTS.mono,
                      fontSize: 22,
                      color: OPSSKILL_THEME.colors.textMuted,
                    }}
                  >
                    {bar.label}
                  </span>
                  <div
                    style={{
                      flex: 1,
                      height: 36,
                      borderRadius: 10,
                      backgroundColor: OPSSKILL_THEME.colors.surfaceDark,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${basePct * interpolate(grow, [0, 1], [0.15, 1], CLAMP)}%`,
                        borderRadius: 10,
                        backgroundColor: OPSSKILL_THEME.colors.warningRed,
                      }}
                    />
                  </div>
                  <span
                    style={{
                      width: 108,
                      textAlign: 'right',
                      fontFamily: OPSSKILL_FONTS.mono,
                      fontSize: 22,
                      fontWeight: 700,
                      color: OPSSKILL_THEME.colors.textPrimary,
                    }}
                  >
                    {aiActive ? `${bar.words} words` : '...'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* BOTTOM CARD: REAL HUMAN (Dynamic Emerald Bars) */}
          <div
            style={{
              backgroundColor: OPSSKILL_THEME.colors.surface,
              border: `2.5px solid ${humanActive ? OPSSKILL_THEME.colors.emerald : OPSSKILL_THEME.colors.border}`,
              borderRadius: 24,
              padding: '26px 30px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              opacity: humanActive ? 1 : 0.42,
            }}
          >
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <span
                style={{
                  fontFamily: OPSSKILL_FONTS.display,
                  fontSize: 34,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.emerald,
                }}
              >
                REAL HUMAN
              </span>
              <span
                style={{
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 22,
                  color: OPSSKILL_THEME.colors.emeraldGlow,
                }}
              >
                NATURAL SPIKES
              </span>
            </div>

            {HUMAN_BARS.map((bar, idx) => {
              const grow = humanActive
                ? spring({
                    frame: Math.max(0, frame - (SHORT01_CUES.humanBarsStartFrame + idx * 10)),
                    fps,
                    config: {damping: 12, stiffness: 140},
                  })
                : 0;
              const targetPct = (bar.words / MAX_WORDS) * 100;

              return (
                <div
                  key={bar.id}
                  style={{display: 'flex', alignItems: 'center', gap: 16}}
                >
                  <span
                    style={{
                      width: 46,
                      fontFamily: OPSSKILL_FONTS.mono,
                      fontSize: 22,
                      color: OPSSKILL_THEME.colors.textMuted,
                    }}
                  >
                    {bar.label}
                  </span>
                  <div
                    style={{
                      flex: 1,
                      height: 32,
                      borderRadius: 10,
                      backgroundColor: OPSSKILL_THEME.colors.surfaceDark,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${humanActive ? targetPct * interpolate(grow, [0, 1], [0.1, 1], CLAMP) : 8}%`,
                        borderRadius: 10,
                        backgroundColor: OPSSKILL_THEME.colors.emerald,
                      }}
                    />
                  </div>
                  <span
                    style={{
                      width: 108,
                      textAlign: 'right',
                      fontFamily: OPSSKILL_FONTS.mono,
                      fontSize: 22,
                      fontWeight: 700,
                      color: OPSSKILL_THEME.colors.textPrimary,
                    }}
                  >
                    {humanActive ? `${bar.words} words` : '...'}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 3. MID-CLIP CUTAWAY: "Make it sound more human" FAIL */}
      {isFail ? (
        <section
          aria-label="Why 'Make it sound more human' fails"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
            opacity: interpolate(failEnter, [0, 1], [0, 1], CLAMP),
            transform: `translateY(${interpolate(failEnter, [0, 1], [24, 0], CLAMP)}px)`,
          }}
        >
          <span
            style={{
              alignSelf: 'flex-start',
              padding: '8px 20px',
              borderRadius: 999,
              backgroundColor: OPSSKILL_THEME.colors.surface,
              border: `1.5px solid ${OPSSKILL_THEME.colors.border}`,
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 22,
              fontWeight: 700,
              color: OPSSKILL_THEME.colors.textMuted,
            }}
          >
            FAILED WORKAROUND
          </span>

          {/* User prompt bubble */}
          <div
            style={{
              alignSelf: 'flex-end',
              maxWidth: '90%',
              backgroundColor: OPSSKILL_THEME.colors.surface,
              border: `2px solid ${OPSSKILL_THEME.colors.border}`,
              borderRadius: '24px 24px 6px 24px',
              padding: '26px 32px',
            }}
          >
            <div
              style={{
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 18,
                color: OPSSKILL_THEME.colors.textMuted,
                marginBottom: 8,
              }}
            >
              YOU
            </div>
            <div
              style={{
                fontFamily: OPSSKILL_FONTS.display,
                fontSize: 40,
                fontWeight: 700,
                color: OPSSKILL_THEME.colors.textPrimary,
              }}
            >
              &ldquo;{TYPED_PROMPT.slice(0, typedLen)}
              <span style={{color: OPSSKILL_THEME.colors.emerald}}>|</span>&rdquo;
            </div>
          </div>

          {/* Cheesy AI output bubble */}
          {showReply ? (
            <div
              style={{
                alignSelf: 'flex-start',
                maxWidth: '92%',
                backgroundColor: '#1E1B24',
                border: `2.5px solid ${OPSSKILL_THEME.colors.warningRed}`,
                borderRadius: '24px 24px 24px 6px',
                padding: '28px 34px',
                opacity: interpolate(replyEnter, [0, 1], [0, 1], CLAMP),
                transform: `translateY(${interpolate(replyEnter, [0, 1], [18, 0], CLAMP)}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 18,
                  color: OPSSKILL_THEME.colors.warningRed,
                  marginBottom: 10,
                }}
              >
                AI REPLY
              </div>
              <div
                style={{
                  fontFamily: OPSSKILL_FONTS.display,
                  fontSize: 44,
                  fontWeight: 700,
                  color: '#FEE2E2',
                  lineHeight: 1.2,
                }}
              >
                &ldquo;Hey there! Let&rsquo;s dive in!&rdquo;
              </div>
            </div>
          ) : null}

          {/* Slammed FAIL stamp */}
          {showStamp ? (
            <div
              style={{
                alignSelf: 'center',
                marginTop: 18,
                padding: '20px 38px',
                borderRadius: 18,
                border: `5px solid ${OPSSKILL_THEME.colors.warningRed}`,
                backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
                transform: `rotate(-4deg) scale(${interpolate(stampEnter, [0, 1], [1.45, 1], CLAMP)})`,
                opacity: interpolate(stampEnter, [0, 1], [0, 1], CLAMP),
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 44,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.warningRed,
                  letterSpacing: '0.06em',
                }}
              >
                FAIL: STILL ROBOTIC
              </div>
              <div
                style={{
                  marginTop: 6,
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 20,
                  color: OPSSKILL_THEME.colors.textSecondary,
                }}
              >
                DIFFERENT COSTUME • SAME ROBOT
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* 4. FINAL 3s BRIDGE CARD */}
      {isBridge ? (
        <section
          aria-label="Full 3-step fix in full video"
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
              fontSize: 64,
              lineHeight: 1.08,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            3-STEP FIX IN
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
            TAP THE LINKED VIDEO BELOW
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
