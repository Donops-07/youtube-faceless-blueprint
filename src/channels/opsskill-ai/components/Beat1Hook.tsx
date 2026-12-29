import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {OPSSKILL_FONTS} from '../fonts';
import {OPSSKILL_THEME} from '../theme';

interface Beat1HookProps {
  readonly stampOffsetFrame: number;
  readonly modelsOffsetFrame: number;
  readonly habitsOffsetFrame: number;
  readonly overviewOffsetFrame: number;
  readonly threeStepOffsetFrame: number;
}

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

// Popped tightly on spoken "ChatGPT, Gemini and Claude" (~11.2s, 12.2s, 13.2s)
const MODEL_CARDS = [
  {id: 'chatgpt', name: 'ChatGPT', tag: 'DEFAULT DRAFT', enterFrame: 336},
  {id: 'gemini', name: 'Gemini', tag: 'DEFAULT DRAFT', enterFrame: 366},
  {id: 'claude', name: 'Claude', tag: 'DEFAULT DRAFT', enterFrame: 396},
] as const;

const HOOK_HABITS = [
  '01 • Glossy Filler',
  '02 • Flat Rhythm',
  '03 • Rule of 3',
  '04 • Fake Contrast',
  '05 • Zero Facts',
] as const;

const THREE_STEPS = [
  {id: 'anchor', num: '1', label: 'ANCHOR', desc: '3 raw real facts'},
  {id: 'lock', num: '2', label: 'LOCK', desc: 'Voice & rhythm rules'},
  {id: 'polish', num: '3', label: 'POLISH', desc: '20-second cut'},
] as const;

const FLAG_CALLOUTS = [
  {id: 'cliche', label: 'CLICHÉ #1', triggerFrame: 27, top: 102, right: 44},
  {id: 'buzzword', label: 'AI BUZZWORD', triggerFrame: 57, top: 184, right: 44},
  {id: 'filler', label: 'ROBOTIC FILLER', triggerFrame: 87, top: 266, right: 44},
  {id: 'nofacts', label: '0 REAL FACTS', triggerFrame: 108, top: 348, right: 44},
] as const;

export const Beat1Hook: React.FC<Beat1HookProps> = ({
  stampOffsetFrame,
  modelsOffsetFrame,
  habitsOffsetFrame,
  overviewOffsetFrame,
  threeStepOffsetFrame,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Sub-beat 1A & 1B: Scanner + Stamp Slam (0..modelsOffsetFrame)
  const cardEnter = spring({frame, fps, config: {damping: 15, stiffness: 150}});
  const eyebrowEnter = spring({frame, fps, config: {damping: 13, stiffness: 180}});
  const scannerZoom = interpolate(frame, [0, modelsOffsetFrame], [1.0, 1.045], CLAMP);

  const scanProgress = interpolate(frame, [8, stampOffsetFrame - 4], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const scanY = interpolate(scanProgress, [0, 1], [86, 405]);
  const showScannerBeam = frame >= 6 && frame < stampOffsetFrame + 18;

  const stopwatchSec = Math.min(3.2, interpolate(frame, [0, stampOffsetFrame], [0, 3.2], CLAMP));
  const aiPct = interpolate(frame, [8, stampOffsetFrame], [12.0, 99.4], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });

  const showStamp = frame >= stampOffsetFrame;
  const stampFrames = Math.max(0, frame - stampOffsetFrame);
  const stampSpring = spring({
    frame: stampFrames,
    fps,
    config: {damping: 10, stiffness: 240, mass: 0.65},
  });
  const stampScale = showStamp ? interpolate(stampSpring, [0, 1], [1.85, 1]) : 1.85;
  const shakeDecay = showStamp && stampFrames < 12 ? Math.exp(-stampFrames * 0.35) : 0;
  const shakeX = Math.sin(stampFrames * 2.9) * 7 * shakeDecay;
  const shakeY = Math.cos(stampFrames * 3.7) * 5 * shakeDecay;
  const edgeFlashOpacity =
    showStamp && stampFrames < 16 ? interpolate(stampFrames, [0, 2, 16], [0, 0.22, 0], CLAMP) : 0;

  const scannerOpacity = 1 - interpolate(frame, [modelsOffsetFrame - 10, modelsOffsetFrame + 10], [0, 1], CLAMP);

  // Sub-beat 1C: 3 Models -> Same 5 Robotic Habits Funnel
  const modelsFadeIn = interpolate(frame, [modelsOffsetFrame - 6, modelsOffsetFrame + 10], [0, 1], CLAMP);
  const modelsFadeOut = 1 - interpolate(frame, [overviewOffsetFrame - 10, overviewOffsetFrame + 10], [0, 1], CLAMP);
  const modelsOpacity = modelsFadeIn * modelsFadeOut;
  const lineDraw = interpolate(frame, [408, Math.max(430, habitsOffsetFrame - 4)], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.cubic),
  });
  const fingerprintSpring = spring({
    frame: Math.max(0, frame - habitsOffsetFrame),
    fps,
    config: {damping: 11, stiffness: 200},
  });

  // Sub-beat 1D: "5 giveaways across 3 real examples" bridge -> 3-step pipeline reveal
  const overviewOpacity =
    interpolate(frame, [overviewOffsetFrame - 6, overviewOffsetFrame + 10], [0, 1], CLAMP) *
    (1 - interpolate(frame, [threeStepOffsetFrame - 10, threeStepOffsetFrame + 8], [0, 1], CLAMP));

  const stepsOpacity = interpolate(frame, [threeStepOffsetFrame - 6, threeStepOffsetFrame + 12], [0, 1], CLAMP);
  const stepsSlideY = interpolate(frame, [threeStepOffsetFrame - 6, threeStepOffsetFrame + 12], [28, 0], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        padding: `84px ${OPSSKILL_THEME.layout.paddingX}px ${OPSSKILL_THEME.layout.paddingBottom}px`,
        fontFamily: OPSSKILL_FONTS.sans,
      }}
    >
      {edgeFlashOpacity > 0.005 ? (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            border: `14px solid ${OPSSKILL_THEME.colors.warningRed}`,
            backgroundColor: `rgba(239, 68, 68, ${edgeFlashOpacity * 0.4})`,
            opacity: edgeFlashOpacity * 4.5,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {/* SUB-BEAT 1A & 1B: LIVE THREAT SCANNER + STAMP IMPACT */}
      {scannerOpacity > 0.01 ? (
        <section
          aria-label="Live AI email detection hook"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: scannerOpacity,
            transform: `translate(${shakeX}px, ${shakeY}px) scale(${scannerZoom})`,
          }}
        >
          <header
            style={{
              textAlign: 'center',
              marginBottom: 30,
              opacity: interpolate(eyebrowEnter, [0, 1], [0, 1], CLAMP),
              transform: `translateY(${interpolate(eyebrowEnter, [0, 1], [-18, 0])}px)`,
            }}
          >
            <p
              style={{
                margin: '0 0 10px 0',
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 26,
                fontWeight: 700,
                letterSpacing: '0.2em',
                color: showStamp ? OPSSKILL_THEME.colors.warningRed : OPSSKILL_THEME.colors.emerald,
              }}
            >
              HIRING MANAGERS &amp; LECTURERS
            </p>
            <h1
              style={{
                margin: 0,
                fontFamily: OPSSKILL_FONTS.display,
                fontSize: 68,
                fontWeight: 700,
                color: OPSSKILL_THEME.colors.textPrimary,
                lineHeight: 1.08,
              }}
            >
              Don&rsquo;t Need an AI Detector to Catch You
            </h1>
          </header>

          <div
            style={{
              position: 'relative',
              width: 1520,
              backgroundColor: OPSSKILL_THEME.colors.surface,
              border: `2.5px solid ${showStamp ? OPSSKILL_THEME.colors.warningRed : OPSSKILL_THEME.colors.border}`,
              borderRadius: 22,
              overflow: 'hidden',
              opacity: interpolate(cardEnter, [0, 1], [0, 1], CLAMP),
              transform: `translateY(${interpolate(cardEnter, [0, 1], [32, 0])}px)`,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: OPSSKILL_THEME.colors.surfaceDark,
                borderBottom: `1px solid ${OPSSKILL_THEME.colors.border}`,
                padding: '18px 34px',
              }}
            >
              <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
                <div style={{display: 'flex', gap: 9}} aria-hidden="true">
                  <span style={{width: 14, height: 14, borderRadius: '50%', backgroundColor: '#EF4444'}} />
                  <span style={{width: 14, height: 14, borderRadius: '50%', backgroundColor: '#F59E0B'}} />
                  <span style={{width: 14, height: 14, borderRadius: '50%', backgroundColor: '#10B981'}} />
                </div>
                <span
                  style={{
                    fontFamily: OPSSKILL_FONTS.mono,
                    fontSize: 24,
                    color: OPSSKILL_THEME.colors.textMuted,
                  }}
                >
                  From: Applicant &nbsp;•&nbsp; Subject: Following Up
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '6px 18px',
                  borderRadius: 8,
                  border: `1.5px solid ${OPSSKILL_THEME.colors.warningRed}`,
                  backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 26,
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                  color: OPSSKILL_THEME.colors.warningRed,
                }}
              >
                <span>{showStamp ? 'LOCKED' : 'SCAN'}</span>
                <span>0{stopwatchSec.toFixed(1)}s</span>
              </div>
            </div>

            <div style={{position: 'relative', padding: '42px 48px 46px 48px'}}>
              <div
                style={{
                  width: 1080,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 20,
                  fontSize: 38,
                  lineHeight: 1.42,
                  color: OPSSKILL_THEME.colors.textPrimary,
                }}
              >
                <p style={{margin: 0}}>
                  &ldquo;I{' '}
                  <span
                    style={{
                      color: frame >= 27 ? OPSSKILL_THEME.colors.warningRed : OPSSKILL_THEME.colors.textPrimary,
                      backgroundColor: frame >= 27 ? OPSSKILL_THEME.colors.warningRedTint : 'transparent',
                      padding: '2px 10px',
                      borderRadius: 6,
                    }}
                  >
                    hope this email finds you well.
                  </span>
                </p>
                <p style={{margin: 0}}>
                  In today&rsquo;s{' '}
                  <span
                    style={{
                      color: frame >= 57 ? OPSSKILL_THEME.colors.warningRed : OPSSKILL_THEME.colors.textPrimary,
                      backgroundColor: frame >= 57 ? OPSSKILL_THEME.colors.warningRedTint : 'transparent',
                      padding: '2px 10px',
                      borderRadius: 6,
                    }}
                  >
                    rapidly evolving landscape,
                  </span>
                </p>
                <p style={{margin: 0}}>
                  I want to{' '}
                  <span
                    style={{
                      color: frame >= 87 ? OPSSKILL_THEME.colors.warningRed : OPSSKILL_THEME.colors.textPrimary,
                      backgroundColor: frame >= 87 ? OPSSKILL_THEME.colors.warningRedTint : 'transparent',
                      padding: '2px 10px',
                      borderRadius: 6,
                    }}
                  >
                    leverage my diverse skill set
                  </span>
                </p>
                <p style={{margin: 0}}>
                  and{' '}
                  <span
                    style={{
                      color: frame >= 108 ? OPSSKILL_THEME.colors.warningRed : OPSSKILL_THEME.colors.textPrimary,
                      backgroundColor: frame >= 108 ? OPSSKILL_THEME.colors.warningRedTint : 'transparent',
                      padding: '2px 10px',
                      borderRadius: 6,
                    }}
                  >
                    seamlessly align with your innovative vision.&rdquo;
                  </span>
                </p>
              </div>

              {FLAG_CALLOUTS.map((chip) => {
                if (frame < chip.triggerFrame) {
                  return null;
                }
                const s = spring({
                  frame: Math.max(0, frame - chip.triggerFrame),
                  fps,
                  config: {damping: 12, stiffness: 220},
                });
                return (
                  <div
                    key={chip.id}
                    style={{
                      position: 'absolute',
                      top: chip.top - 58,
                      right: chip.right,
                      padding: '8px 20px',
                      borderRadius: 8,
                      border: `2px solid ${OPSSKILL_THEME.colors.warningRed}`,
                      backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
                      fontFamily: OPSSKILL_FONTS.mono,
                      fontSize: 22,
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      color: OPSSKILL_THEME.colors.warningRed,
                      transform: `scale(${interpolate(s, [0, 1], [0.75, 1], CLAMP)})`,
                    }}
                  >
                    ✕ {chip.label}
                  </div>
                );
              })}

              {showScannerBeam ? (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: scanY - 76,
                    height: 80,
                    background:
                      'linear-gradient(180deg, rgba(239,68,68,0) 0%, rgba(239,68,68,0.16) 90%, rgba(239,68,68,0.95) 100%)',
                    borderBottom: `4px solid ${OPSSKILL_THEME.colors.warningRed}`,
                    pointerEvents: 'none',
                  }}
                />
              ) : null}

              {showStamp ? (
                <div
                  role="status"
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    transform: `translate(-50%, -50%) rotate(-7deg) scale(${stampScale})`,
                    border: `6px solid ${OPSSKILL_THEME.colors.warningRed}`,
                    backgroundColor: 'rgba(17, 24, 39, 0.94)',
                    color: OPSSKILL_THEME.colors.warningRed,
                    padding: '22px 48px',
                    borderRadius: 16,
                    fontFamily: OPSSKILL_FONTS.mono,
                    fontSize: 48,
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  INSTANTLY SPOTTED — 3.2s
                </div>
              ) : null}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                backgroundColor: OPSSKILL_THEME.colors.surfaceDark,
                borderTop: `1px solid ${OPSSKILL_THEME.colors.border}`,
                padding: '20px 34px',
              }}
            >
              <span
                style={{
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 24,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.textMuted,
                  width: 240,
                }}
              >
                AI PROBABILITY
              </span>
              <div
                style={{
                  flex: 1,
                  height: 22,
                  backgroundColor: OPSSKILL_THEME.colors.background,
                  borderRadius: 999,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${aiPct}%`,
                    backgroundColor: aiPct > 50 ? OPSSKILL_THEME.colors.warningRed : OPSSKILL_THEME.colors.emerald,
                    borderRadius: 999,
                  }}
                />
              </div>
              <span
                style={{
                  width: 240,
                  textAlign: 'right',
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 28,
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                  color: OPSSKILL_THEME.colors.warningRed,
                }}
              >
                {aiPct.toFixed(1)}% {showStamp ? 'DETECTED' : 'SYNTH'}
              </span>
            </div>
          </div>
        </section>
      ) : null}

      {/* SUB-BEAT 1C: 3 MODELS -> SAME 5 ROBOTIC HABITS FUNNEL */}
      {modelsOpacity > 0.01 ? (
        <section
          aria-label="Three AI models sharing five robotic habits"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: modelsOpacity,
            padding: `72px ${OPSSKILL_THEME.layout.paddingX}px`,
          }}
        >
          <p
            style={{
              margin: '0 0 12px 0',
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: OPSSKILL_THEME.colors.warningRed,
            }}
          >
            NOT ONE MAGIC WORD
          </p>
          <h1
            style={{
              margin: '0 0 46px 0',
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 70,
              color: OPSSKILL_THEME.colors.textPrimary,
              textAlign: 'center',
            }}
          >
            Every Default Draft Shares 5 Robotic Habits
          </h1>

          <div style={{display: 'flex', gap: 56, position: 'relative', zIndex: 2}}>
            {MODEL_CARDS.map((model) => {
              const s = spring({
                frame: Math.max(0, frame - model.enterFrame),
                fps,
                config: {damping: 13, stiffness: 170},
              });
              return (
                <div
                  key={model.id}
                  style={{
                    width: 360,
                    backgroundColor: OPSSKILL_THEME.colors.surface,
                    border: `2px solid ${OPSSKILL_THEME.colors.border}`,
                    borderTop: `6px solid ${OPSSKILL_THEME.colors.warningRed}`,
                    borderRadius: 18,
                    padding: '30px 32px',
                    textAlign: 'center',
                    opacity: interpolate(s, [0, 1], [0, 1], CLAMP),
                    transform: `translateY(${interpolate(s, [0, 1], [28, 0])}px) scale(${interpolate(s, [0, 1], [0.9, 1], CLAMP)})`,
                  }}
                >
                  <h2
                    style={{
                      margin: '0 0 8px 0',
                      fontFamily: OPSSKILL_FONTS.display,
                      fontSize: 44,
                      color: OPSSKILL_THEME.colors.textPrimary,
                    }}
                  >
                    {model.name}
                  </h2>
                  <span
                    style={{
                      fontFamily: OPSSKILL_FONTS.mono,
                      fontSize: 22,
                      color: OPSSKILL_THEME.colors.textMuted,
                    }}
                  >
                    {model.tag}
                  </span>
                </div>
              );
            })}
          </div>

          <svg width={1192} height={116} viewBox="0 0 1192 116" aria-hidden="true" style={{display: 'block'}}>
            <defs>
              <linearGradient
                id="funnel-line-grad"
                gradientUnits="userSpaceOnUse"
                x1={0}
                y1={0}
                x2={0}
                y2={116}
              >
                <stop offset="0%" stopColor={OPSSKILL_THEME.colors.border} />
                <stop offset="100%" stopColor={OPSSKILL_THEME.colors.warningRed} />
              </linearGradient>
            </defs>
            <path
              d="M 180 0 L 180 50 L 596 112"
              fill="none"
              stroke="url(#funnel-line-grad)"
              strokeWidth={4}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - lineDraw}
            />
            <path
              d="M 596 0 L 596 112"
              fill="none"
              stroke="url(#funnel-line-grad)"
              strokeWidth={4}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - lineDraw}
            />
            <path
              d="M 1012 0 L 1012 50 L 596 112"
              fill="none"
              stroke="url(#funnel-line-grad)"
              strokeWidth={4}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - lineDraw}
            />
          </svg>

          <div
            style={{
              padding: '22px 54px',
              borderRadius: 16,
              border: `3px solid ${OPSSKILL_THEME.colors.warningRed}`,
              backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 38,
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: OPSSKILL_THEME.colors.warningRed,
              opacity: interpolate(fingerprintSpring, [0, 1], [0, 1], CLAMP),
              transform: `scale(${interpolate(fingerprintSpring, [0, 1], [0.82, 1], CLAMP)})`,
            }}
          >
            COPY-PASTE FINGERPRINT
          </div>

          <ul
            style={{
              listStyle: 'none',
              display: 'flex',
              gap: 18,
              margin: '42px 0 0 0',
              padding: 0,
              flexWrap: 'wrap',
              justifyContent: 'center',
            }}
          >
            {HOOK_HABITS.map((habit, idx) => {
              const s = spring({
                frame: Math.max(0, frame - (habitsOffsetFrame + 12 + idx * 10)),
                fps,
                config: {damping: 12, stiffness: 200},
              });
              return (
                <li
                  key={habit}
                  style={{
                    opacity: interpolate(s, [0, 1], [0, 1], CLAMP),
                    transform: `translateY(${interpolate(s, [0, 1], [18, 0])}px)`,
                    padding: '12px 24px',
                    borderRadius: 999,
                    border: `1.5px solid ${OPSSKILL_THEME.colors.warningRed}`,
                    backgroundColor: OPSSKILL_THEME.colors.surface,
                    fontFamily: OPSSKILL_FONTS.mono,
                    fontSize: 26,
                    fontWeight: 700,
                    color: OPSSKILL_THEME.colors.textPrimary,
                  }}
                >
                  {habit}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* SUB-BEAT 1D BRIDGE: "5 Giveaways Across 3 Real Examples" */}
      {overviewOpacity > 0.01 ? (
        <section
          aria-label="Episode roadmap preview"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: overviewOpacity,
          }}
        >
          <p
            style={{
              margin: '0 0 18px 0',
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              letterSpacing: '0.2em',
              color: OPSSKILL_THEME.colors.emerald,
            }}
          >
            TODAY&rsquo;S BREAKDOWN
          </p>
          <h1
            style={{
              margin: '0 0 42px 0',
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 82,
              color: OPSSKILL_THEME.colors.textPrimary,
              textAlign: 'center',
            }}
          >
            5 Giveaways &nbsp;•&nbsp; 3 Real Examples
          </h1>
          <div style={{display: 'flex', gap: 28}}>
            {['STUDENT ESSAY', 'JOB / CLIENT EMAIL', 'OFFICE UPDATE'].map((label, idx) => {
              const s = spring({
                frame: Math.max(0, frame - (overviewOffsetFrame + 20 + idx * 14)),
                fps,
                config: {damping: 14, stiffness: 160},
              });
              return (
                <div
                  key={label}
                  style={{
                    padding: '22px 38px',
                    borderRadius: 14,
                    backgroundColor: OPSSKILL_THEME.colors.surface,
                    border: `2px solid ${OPSSKILL_THEME.colors.emerald}`,
                    fontFamily: OPSSKILL_FONTS.mono,
                    fontSize: 28,
                    fontWeight: 700,
                    color: OPSSKILL_THEME.colors.textPrimary,
                    opacity: interpolate(s, [0, 1], [0, 1], CLAMP),
                    transform: `translateY(${interpolate(s, [0, 1], [18, 0])}px)`,
                  }}
                >
                  {idx + 1}. {label}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* SUB-BEAT 1E: EMERALD 3-STEP PIPELINE REVEAL */}
      {stepsOpacity > 0.01 ? (
        <section
          aria-label="Three-step fix preview"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: stepsOpacity,
            transform: `translateY(${stepsSlideY}px)`,
          }}
        >
          <p
            style={{
              margin: '0 0 16px 0',
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              letterSpacing: '0.18em',
              color: OPSSKILL_THEME.colors.emerald,
            }}
          >
            THE $0 ANTI-SLOP PIPELINE
          </p>
          <h1
            style={{
              margin: '0 0 60px 0',
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 78,
              fontWeight: 700,
              color: OPSSKILL_THEME.colors.textPrimary,
              textAlign: 'center',
            }}
          >
            3 Steps To Sound Unmistakably Human
          </h1>

          <ol
            style={{
              listStyle: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 36,
              margin: 0,
              padding: 0,
            }}
          >
            {THREE_STEPS.map((step, idx) => {
              const s = spring({
                frame: Math.max(0, frame - (threeStepOffsetFrame + idx * 14)),
                fps,
                config: {damping: 14, stiffness: 150},
              });
              return (
                <React.Fragment key={step.id}>
                  <li
                    style={{
                      width: 440,
                      backgroundColor: OPSSKILL_THEME.colors.surface,
                      border: `2px solid ${OPSSKILL_THEME.colors.emerald}`,
                      borderRadius: 20,
                      padding: '40px 36px',
                      opacity: interpolate(s, [0, 1], [0, 1], CLAMP),
                      transform: `scale(${interpolate(s, [0, 1], [0.9, 1], CLAMP)})`,
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        width: 56,
                        height: 56,
                        borderRadius: '50%',
                        backgroundColor: OPSSKILL_THEME.colors.emeraldDeep,
                        border: `2px solid ${OPSSKILL_THEME.colors.emerald}`,
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: OPSSKILL_FONTS.mono,
                        fontSize: 30,
                        fontWeight: 700,
                        color: OPSSKILL_THEME.colors.textPrimary,
                        marginBottom: 22,
                      }}
                    >
                      {step.num}
                    </span>
                    <h2
                      style={{
                        margin: '0 0 12px 0',
                        fontFamily: OPSSKILL_FONTS.display,
                        fontSize: 48,
                        fontWeight: 700,
                        color: OPSSKILL_THEME.colors.emerald,
                      }}
                    >
                      {step.num}. {step.label}
                    </h2>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 32,
                        color: OPSSKILL_THEME.colors.textSecondary,
                      }}
                    >
                      {step.desc}
                    </p>
                  </li>
                  {idx < THREE_STEPS.length - 1 ? (
                    <span
                      aria-hidden="true"
                      style={{
                        fontFamily: OPSSKILL_FONTS.mono,
                        fontSize: 48,
                        fontWeight: 700,
                        color: OPSSKILL_THEME.colors.emeraldGlow,
                      }}
                    >
                      →
                    </span>
                  ) : null}
                </React.Fragment>
              );
            })}
          </ol>

          <div
            style={{
              marginTop: 52,
              padding: '14px 36px',
              borderRadius: 999,
              border: `2px solid ${OPSSKILL_THEME.colors.emerald}`,
              backgroundColor: OPSSKILL_THEME.colors.emeraldTint,
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              fontWeight: 700,
              color: OPSSKILL_THEME.colors.emeraldGlow,
            }}
          >
            SOUNDS UNMISTAKABLY LIKE YOU
          </div>
        </section>
      ) : null}
    </AbsoluteFill>
  );
};
