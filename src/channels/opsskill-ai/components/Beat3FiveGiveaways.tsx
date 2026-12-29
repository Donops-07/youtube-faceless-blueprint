import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {OPSSKILL_FONTS} from '../fonts';
import {OPSSKILL_THEME} from '../theme';

interface Beat3FiveGiveawaysProps {
  readonly tell1OffsetFrame: number;
  readonly tell2OffsetFrame: number;
  readonly tell2AiBarsOffsetFrame: number;
  readonly tell2HumanBarsOffsetFrame: number;
  readonly tell3OffsetFrame: number;
  readonly tell4OffsetFrame: number;
  readonly tell5OffsetFrame: number;
  readonly failOffsetFrame: number;
}

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const AI_BARS = [18, 19, 17, 18] as const;
const HUMAN_BARS = [5, 22, 9, 14, 4] as const;

export const Beat3FiveGiveaways: React.FC<Beat3FiveGiveawaysProps> = ({
  tell1OffsetFrame,
  tell2OffsetFrame,
  tell2AiBarsOffsetFrame,
  tell2HumanBarsOffsetFrame,
  tell3OffsetFrame,
  tell4OffsetFrame,
  tell5OffsetFrame,
  failOffsetFrame,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  let activeGiveaway = 1;
  if (frame >= failOffsetFrame) activeGiveaway = 6;
  else if (frame >= tell5OffsetFrame) activeGiveaway = 5;
  else if (frame >= tell4OffsetFrame) activeGiveaway = 4;
  else if (frame >= tell3OffsetFrame) activeGiveaway = 3;
  else if (frame >= tell2OffsetFrame) activeGiveaway = 2;
  else if (frame >= tell1OffsetFrame) activeGiveaway = 1;

  return (
    <AbsoluteFill
      style={{
        padding: `84px ${OPSSKILL_THEME.layout.paddingX}px ${OPSSKILL_THEME.layout.paddingBottom}px`,
        fontFamily: OPSSKILL_FONTS.sans,
      }}
    >
      {/* Top Progress Pill: 1 • 2 • 3 • 4 • 5 */}
      <nav
        aria-label="Five AI giveaways progress"
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 18,
          marginBottom: 42,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 18,
            padding: '12px 32px',
            borderRadius: 999,
            backgroundColor: OPSSKILL_THEME.colors.surface,
            border: `1px solid ${OPSSKILL_THEME.colors.border}`,
            fontFamily: OPSSKILL_FONTS.mono,
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          {[1, 2, 3, 4, 5].map((num, idx) => {
            const isCurrent = activeGiveaway === num;
            const isPast = activeGiveaway > num;
            return (
              <React.Fragment key={num}>
                <span
                  style={{
                    color: isCurrent
                      ? OPSSKILL_THEME.colors.warningRed
                      : isPast
                        ? OPSSKILL_THEME.colors.emerald
                        : OPSSKILL_THEME.colors.textMuted,
                    padding: '4px 12px',
                    borderRadius: 8,
                    backgroundColor: isCurrent ? OPSSKILL_THEME.colors.warningRedTint : 'transparent',
                  }}
                >
                  {num}
                </span>
                {idx < 4 ? (
                  <span style={{color: OPSSKILL_THEME.colors.border}}>•</span>
                ) : null}
              </React.Fragment>
            );
          })}
        </div>
      </nav>

      {/* Tell #1: Glossy Filler */}
      {activeGiveaway === 1 ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <p
            style={{
              margin: '0 0 14px 0',
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              color: OPSSKILL_THEME.colors.warningRed,
              letterSpacing: '0.16em',
            }}
          >
            GIVEAWAY #1
          </p>
          <h1
            style={{
              margin: '0 0 56px 0',
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 78,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            Glossy Filler Phrases
          </h1>

          <div style={{display: 'flex', flexDirection: 'column', gap: 28, width: 1180}}>
            {['Rapidly evolving landscape', 'Pivotal force', 'Leverage'].map((chip, idx) => {
              const local = Math.max(0, frame - (tell1OffsetFrame + idx * 32));
              const enter = spring({frame: local, fps, config: {damping: 14, stiffness: 150}});
              const slash = interpolate(local, [24, 38], [0, 1], {
                ...CLAMP,
                easing: Easing.out(Easing.cubic),
              });
              return (
                <div
                  key={chip}
                  style={{
                    position: 'relative',
                    backgroundColor: OPSSKILL_THEME.colors.surface,
                    border: `2px solid ${slash > 0.2 ? OPSSKILL_THEME.colors.warningRed : OPSSKILL_THEME.colors.border}`,
                    borderRadius: 16,
                    padding: '30px 44px',
                    fontSize: 46,
                    fontWeight: 700,
                    color: OPSSKILL_THEME.colors.textPrimary,
                    opacity: interpolate(enter, [0, 1], [0, 1], CLAMP),
                    transform: `translateX(${interpolate(enter, [0, 1], [-40, 0])}px)`,
                    overflow: 'hidden',
                  }}
                >
                  <span>&ldquo;{chip}&rdquo;</span>
                  {slash > 0.01 ? (
                    <div
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: 28,
                        top: '50%',
                        height: 6,
                        width: `calc(${slash * 100}% - 56px)`,
                        backgroundColor: OPSSKILL_THEME.colors.warningRed,
                        transform: 'translateY(-50%) rotate(-1.5deg)',
                      }}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Tell #2: Flat Rhythm Horizontal Bar Chart */}
      {activeGiveaway === 2 ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <header style={{textAlign: 'center', marginBottom: 42}}>
            <p
              style={{
                margin: '0 0 12px 0',
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 28,
                color: OPSSKILL_THEME.colors.warningRed,
                letterSpacing: '0.16em',
              }}
            >
              GIVEAWAY #2 • WORDS PER SENTENCE
            </p>
            <h1
              style={{
                margin: 0,
                fontFamily: OPSSKILL_FONTS.display,
                fontSize: 72,
                color: OPSSKILL_THEME.colors.textPrimary,
              }}
            >
              Flat AI Metronome vs. Human Rhythm
            </h1>
          </header>

          <div style={{display: 'flex', gap: 40, alignItems: 'stretch'}}>
            {/* AI Side */}
            <div
              style={{
                flex: 1,
                backgroundColor: OPSSKILL_THEME.colors.surface,
                border: `2px solid ${OPSSKILL_THEME.colors.warningRed}`,
                borderRadius: 20,
                padding: '38px 40px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 32,
                }}
              >
                <h2
                  style={{
                    margin: 0,
                    fontFamily: OPSSKILL_FONTS.display,
                    fontSize: 40,
                    color: OPSSKILL_THEME.colors.warningRed,
                  }}
                >
                  DEFAULT AI
                </h2>
                <span
                  style={{
                    fontFamily: OPSSKILL_FONTS.mono,
                    fontSize: 24,
                    color: OPSSKILL_THEME.colors.warningRed,
                    backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
                    padding: '6px 16px',
                    borderRadius: 8,
                  }}
                >
                  FLAT METRONOME
                </span>
              </div>

              <div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
                {AI_BARS.map((words, idx) => {
                  const local = Math.max(0, frame - (tell2AiBarsOffsetFrame + idx * 32));
                  const p = interpolate(local, [0, 22], [0, 1], {
                    ...CLAMP,
                    easing: Easing.out(Easing.cubic),
                  });
                  const widthPct = (words / 24) * 100 * p;
                  return (
                    <div key={`ai-s-${idx + 1}`} style={{display: 'flex', alignItems: 'center', gap: 18}}>
                      <span
                        style={{
                          width: 56,
                          fontFamily: OPSSKILL_FONTS.mono,
                          fontSize: 28,
                          color: OPSSKILL_THEME.colors.textMuted,
                        }}
                      >
                        S{idx + 1}
                      </span>
                      <div
                        style={{
                          flex: 1,
                          height: 44,
                          backgroundColor: OPSSKILL_THEME.colors.background,
                          borderRadius: 10,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${widthPct}%`,
                            height: '100%',
                            backgroundColor: OPSSKILL_THEME.colors.warningRed,
                            borderRadius: 10,
                          }}
                        />
                      </div>
                      <span
                        style={{
                          width: 112,
                          textAlign: 'right',
                          fontFamily: OPSSKILL_FONTS.mono,
                          fontSize: 30,
                          fontWeight: 700,
                          color: OPSSKILL_THEME.colors.textPrimary,
                        }}
                      >
                        {words}w
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Human Side */}
            <div
              style={{
                flex: 1,
                backgroundColor: OPSSKILL_THEME.colors.surface,
                border: `2px solid ${OPSSKILL_THEME.colors.emerald}`,
                borderRadius: 20,
                padding: '38px 40px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 32,
                }}
              >
                <h2
                  style={{
                    margin: 0,
                    fontFamily: OPSSKILL_FONTS.display,
                    fontSize: 40,
                    color: OPSSKILL_THEME.colors.emerald,
                  }}
                >
                  HUMAN WRITER
                </h2>
                <span
                  style={{
                    fontFamily: OPSSKILL_FONTS.mono,
                    fontSize: 24,
                    color: OPSSKILL_THEME.colors.emerald,
                    backgroundColor: OPSSKILL_THEME.colors.emeraldTint,
                    padding: '6px 16px',
                    borderRadius: 8,
                  }}
                >
                  DYNAMIC CADENCE
                </span>
              </div>

              <div style={{display: 'flex', flexDirection: 'column', gap: 22}}>
                {HUMAN_BARS.map((words, idx) => {
                  const local = Math.max(0, frame - (tell2HumanBarsOffsetFrame + idx * 24));
                  const p = interpolate(local, [0, 22], [0, 1], {
                    ...CLAMP,
                    easing: Easing.out(Easing.cubic),
                  });
                  const widthPct = (words / 24) * 100 * p;
                  return (
                    <div key={`hu-s-${idx + 1}`} style={{display: 'flex', alignItems: 'center', gap: 18}}>
                      <span
                        style={{
                          width: 56,
                          fontFamily: OPSSKILL_FONTS.mono,
                          fontSize: 28,
                          color: OPSSKILL_THEME.colors.textMuted,
                        }}
                      >
                        S{idx + 1}
                      </span>
                      <div
                        style={{
                          flex: 1,
                          height: 38,
                          backgroundColor: OPSSKILL_THEME.colors.background,
                          borderRadius: 10,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${widthPct}%`,
                            height: '100%',
                            backgroundColor: OPSSKILL_THEME.colors.emerald,
                            borderRadius: 10,
                          }}
                        />
                      </div>
                      <span
                        style={{
                          width: 112,
                          textAlign: 'right',
                          fontFamily: OPSSKILL_FONTS.mono,
                          fontSize: 30,
                          fontWeight: 700,
                          color: OPSSKILL_THEME.colors.textPrimary,
                        }}
                      >
                        {words}w
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Tell #3: Rule of Three */}
      {activeGiveaway === 3 ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <p
            style={{
              margin: '0 0 12px 0',
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              color: OPSSKILL_THEME.colors.warningRed,
              letterSpacing: '0.16em',
            }}
          >
            GIVEAWAY #3
          </p>
          <h1
            style={{
              margin: '0 0 56px 0',
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 76,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            The Reflexive Rule of Three
          </h1>

          <div style={{display: 'flex', alignItems: 'center', gap: 28}}>
            {['streamlining processes,', 'optimizing timelines,', 'and fostering collaboration.'].map(
              (phrase, idx) => {
                const local = Math.max(0, frame - (tell3OffsetFrame + idx * 18));
                const enter = spring({frame: local, fps, config: {damping: 14, stiffness: 150}});
                const pulse = 0.72 + 0.28 * Math.sin(frame * 0.18 + idx);
                return (
                  <div
                    key={phrase}
                    style={{
                      width: 470,
                      backgroundColor: OPSSKILL_THEME.colors.surface,
                      border: `3px solid ${OPSSKILL_THEME.colors.warningRed}`,
                      borderRadius: 18,
                      padding: '44px 36px',
                      textAlign: 'center',
                      opacity: interpolate(enter, [0, 1], [0, 1], CLAMP) * pulse,
                      transform: `scale(${interpolate(enter, [0, 1], [0.9, 1], CLAMP)})`,
                    }}
                  >
                    <span
                      style={{
                        display: 'block',
                        fontFamily: OPSSKILL_FONTS.mono,
                        fontSize: 24,
                        color: OPSSKILL_THEME.colors.warningRed,
                        marginBottom: 16,
                      }}
                    >
                      [ ITEM {idx + 1} ]
                    </span>
                    <span
                      style={{
                        fontSize: 38,
                        fontWeight: 700,
                        color: OPSSKILL_THEME.colors.textPrimary,
                        lineHeight: 1.3,
                      }}
                    >
                      {phrase}
                    </span>
                  </div>
                );
              }
            )}
          </div>

          <div
            style={{
              marginTop: 48,
              padding: '14px 36px',
              borderRadius: 999,
              border: `2px solid ${OPSSKILL_THEME.colors.warningRed}`,
              backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 32,
              fontWeight: 700,
              color: OPSSKILL_THEME.colors.warningRed,
            }}
          >
            3x LOOP DETECTED
          </div>
        </section>
      ) : null}

      {/* Tell #4: Fake Contrast */}
      {activeGiveaway === 4 ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <p
            style={{
              margin: '0 0 12px 0',
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              color: OPSSKILL_THEME.colors.warningRed,
              letterSpacing: '0.16em',
            }}
          >
            GIVEAWAY #4
          </p>
          <h1
            style={{
              margin: '0 0 48px 0',
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 76,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            The Fake Contrast Template
          </h1>

          <div style={{display: 'flex', flexDirection: 'column', gap: 26, width: 1260}}>
            {[
              "Not just about speed — it's about clarity.",
              "This isn't merely a tool — it's transformation.",
              "Not just [X] — it's [Y].",
            ].map((tpl, idx) => {
              const local = Math.max(0, frame - (tell4OffsetFrame + idx * 24));
              const enter = spring({frame: local, fps, config: {damping: 15, stiffness: 140}});
              return (
                <div
                  key={tpl}
                  style={{
                    backgroundColor: OPSSKILL_THEME.colors.surface,
                    border: `2px solid ${OPSSKILL_THEME.colors.warningRed}`,
                    borderLeft: `10px solid ${OPSSKILL_THEME.colors.warningRed}`,
                    borderRadius: 16,
                    padding: '34px 48px',
                    fontFamily: idx === 2 ? OPSSKILL_FONTS.mono : OPSSKILL_FONTS.sans,
                    fontSize: 42,
                    fontWeight: 700,
                    color: idx === 2 ? OPSSKILL_THEME.colors.warningRed : OPSSKILL_THEME.colors.textPrimary,
                    opacity: interpolate(enter, [0, 1], [0, 1], CLAMP),
                    transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)`,
                  }}
                >
                  {tpl}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Tell #5: Zero Real Anchors */}
      {activeGiveaway === 5 ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <p
            style={{
              margin: '0 0 12px 0',
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              color: OPSSKILL_THEME.colors.warningRed,
              letterSpacing: '0.16em',
            }}
          >
            GIVEAWAY #5 • THE BIGGEST ONE
          </p>
          <h1
            style={{
              margin: '0 0 56px 0',
              fontFamily: OPSSKILL_FONTS.display,
              fontSize: 78,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            Zero Real Anchors
          </h1>

          <div style={{display: 'flex', gap: 36}}>
            {['NO DATE', 'NO NUMBER', 'NO REAL DETAIL'].map((slot, idx) => {
              const local = Math.max(0, frame - (tell5OffsetFrame + idx * 20));
              const enter = spring({frame: local, fps, config: {damping: 14, stiffness: 140}});
              return (
                <div
                  key={slot}
                  style={{
                    width: 480,
                    height: 260,
                    border: `4px dashed ${OPSSKILL_THEME.colors.warningRed}`,
                    borderRadius: 22,
                    backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: interpolate(enter, [0, 1], [0, 1], CLAMP),
                    transform: `scale(${interpolate(enter, [0, 1], [0.92, 1], CLAMP)})`,
                  }}
                >
                  <span
                    style={{
                      fontFamily: OPSSKILL_FONTS.mono,
                      fontSize: 64,
                      fontWeight: 700,
                      color: OPSSKILL_THEME.colors.warningRed,
                      marginBottom: 14,
                    }}
                  >
                    [ ]
                  </span>
                  <span
                    style={{
                      fontFamily: OPSSKILL_FONTS.mono,
                      fontSize: 34,
                      fontWeight: 700,
                      color: OPSSKILL_THEME.colors.textPrimary,
                    }}
                  >
                    {slot}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Failed Workaround Cut */}
      {activeGiveaway === 6 ? (
        <section
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <p
            style={{
              margin: '0 0 12px 0',
              fontFamily: OPSSKILL_FONTS.mono,
              fontSize: 28,
              color: OPSSKILL_THEME.colors.warningRed,
              letterSpacing: '0.16em',
            }}
          >
            WHY THE POPULAR FIX FAILS
          </p>
          <div
            style={{
              position: 'relative',
              width: 1220,
              backgroundColor: OPSSKILL_THEME.colors.surface,
              border: `2px solid ${OPSSKILL_THEME.colors.border}`,
              borderRadius: 22,
              padding: '48px 54px',
            }}
          >
            <div
              style={{
                backgroundColor: OPSSKILL_THEME.colors.background,
                borderRadius: 14,
                padding: '26px 34px',
                marginBottom: 28,
                fontFamily: OPSSKILL_FONTS.mono,
                fontSize: 34,
                color: OPSSKILL_THEME.colors.textPrimary,
              }}
            >
              &gt; {'"Make it sound more human"'.slice(
                0,
                Math.floor(interpolate(frame, [failOffsetFrame, failOffsetFrame + 48], [0, 27], CLAMP))
              )}
            </div>

            {frame >= failOffsetFrame + 60 ? (
              <div
                style={{
                  backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
                  border: `2px solid ${OPSSKILL_THEME.colors.warningRed}`,
                  borderRadius: 14,
                  padding: '30px 36px',
                  fontSize: 40,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.textPrimary,
                }}
              >
                &ldquo;Hey there! Let&rsquo;s dive in!&rdquo;
              </div>
            ) : null}

            {frame >= failOffsetFrame + 115 ? (
              <div
                role="status"
                style={{
                  position: 'absolute',
                  right: 48,
                  bottom: -28,
                  transform: 'rotate(-6deg)',
                  border: `5px solid ${OPSSKILL_THEME.colors.warningRed}`,
                  backgroundColor: OPSSKILL_THEME.colors.background,
                  color: OPSSKILL_THEME.colors.warningRed,
                  padding: '14px 34px',
                  borderRadius: 12,
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 36,
                  fontWeight: 700,
                }}
              >
                FAIL: STILL ROBOTIC
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </AbsoluteFill>
  );
};
