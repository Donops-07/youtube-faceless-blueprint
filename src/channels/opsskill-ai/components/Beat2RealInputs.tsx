import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {OPSSKILL_FONTS} from '../fonts';
import {OPSSKILL_THEME} from '../theme';

interface Beat2RealInputsProps {
  readonly ex1OffsetFrame: number;
  readonly ex2OffsetFrame: number;
  readonly ex3OffsetFrame: number;
  readonly summaryOffsetFrame: number;
}

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const EXAMPLES = [
  {
    id: 'student-essay',
    title: '1. STUDENT ESSAY',
    subtitle: 'Remote Work Intro',
    excerpt:
      '"In today\'s rapidly evolving digital landscape, remote work has emerged as a pivotal force, not just shifting offices..."',
    flag: '0 SOURCES',
  },
  {
    id: 'client-email',
    title: '2. CLIENT / JOB EMAIL',
    subtitle: 'Follow-Up Draft',
    excerpt:
      '"I hope this email finds you well. I am eager to leverage my diverse skill set to drive meaningful impact..."',
    flag: '0 SPECIFICS',
  },
  {
    id: 'office-update',
    title: '3. OFFICE UPDATE',
    subtitle: 'Friday Status',
    excerpt:
      '"This week marked a significant milestone by streamlining core processes, optimizing timelines, and fostering collaboration..."',
    flag: '0 NUMBERS',
  },
] as const;

export const Beat2RealInputs: React.FC<Beat2RealInputsProps> = ({
  ex1OffsetFrame,
  ex2OffsetFrame,
  ex3OffsetFrame,
  summaryOffsetFrame,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  let activeIdx = -1;
  if (frame >= ex1OffsetFrame && frame < ex2OffsetFrame) activeIdx = 0;
  else if (frame >= ex2OffsetFrame && frame < ex3OffsetFrame) activeIdx = 1;
  else if (frame >= ex3OffsetFrame && frame < summaryOffsetFrame) activeIdx = 2;

  const summaryProgress = interpolate(frame, [summaryOffsetFrame, summaryOffsetFrame + 18], [0, 1], CLAMP);

  return (
    <AbsoluteFill
      style={{
        padding: `${OPSSKILL_THEME.layout.paddingTop}px ${OPSSKILL_THEME.layout.paddingX}px ${OPSSKILL_THEME.layout.paddingBottom}px`,
        fontFamily: OPSSKILL_FONTS.sans,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      <header style={{textAlign: 'center', marginBottom: 48}}>
        <p
          style={{
            margin: '0 0 12px 0',
            fontFamily: OPSSKILL_FONTS.mono,
            fontSize: 28,
            letterSpacing: '0.18em',
            color: OPSSKILL_THEME.colors.emerald,
          }}
        >
          REAL DAILY AI OUTPUTS
        </p>
        <h1
          style={{
            margin: 0,
            fontFamily: OPSSKILL_FONTS.display,
            fontSize: 70,
            fontWeight: 700,
            color: OPSSKILL_THEME.colors.textPrimary,
          }}
        >
          Three Drafts. Same Robotic Fingerprint.
        </h1>
      </header>

      <ol
        style={{
          listStyle: 'none',
          display: 'flex',
          gap: 32,
          margin: 0,
          padding: 0,
          alignItems: 'stretch',
        }}
      >
        {EXAMPLES.map((ex, idx) => {
          const enter = spring({
            frame: Math.max(0, frame - idx * 10),
            fps,
            config: {damping: 15, stiffness: 135},
          });
          const isActive = activeIdx === idx;
          const isDimmed = activeIdx !== -1 && !isActive;
          const scale = isActive ? 1.04 : isDimmed ? 0.96 : 1.0;

          return (
            <li
              key={ex.id}
              style={{
                flex: 1,
                backgroundColor: OPSSKILL_THEME.colors.surface,
                border: `2px solid ${
                  isActive || frame >= summaryOffsetFrame
                    ? OPSSKILL_THEME.colors.warningRed
                    : OPSSKILL_THEME.colors.border
                }`,
                borderRadius: 20,
                padding: '36px 34px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: interpolate(enter, [0, 1], [0, 1], CLAMP) * (isDimmed ? 0.55 : 1),
                transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px) scale(${scale})`,
              }}
            >
              <div>
                <h2
                  style={{
                    margin: '0 0 8px 0',
                    fontFamily: OPSSKILL_FONTS.display,
                    fontSize: 36,
                    fontWeight: 700,
                    color: isActive ? OPSSKILL_THEME.colors.warningRed : OPSSKILL_THEME.colors.emerald,
                  }}
                >
                  {ex.title}
                </h2>
                <p
                  style={{
                    margin: '0 0 26px 0',
                    fontFamily: OPSSKILL_FONTS.mono,
                    fontSize: 24,
                    color: OPSSKILL_THEME.colors.textMuted,
                  }}
                >
                  {ex.subtitle}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: 31,
                    lineHeight: 1.48,
                    color: OPSSKILL_THEME.colors.textPrimary,
                  }}
                >
                  {ex.excerpt}
                </p>
              </div>

              <div
                style={{
                  marginTop: 32,
                  alignSelf: 'flex-start',
                  padding: '8px 18px',
                  borderRadius: 8,
                  border: `1px solid ${OPSSKILL_THEME.colors.warningRed}`,
                  backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
                  fontFamily: OPSSKILL_FONTS.mono,
                  fontSize: 24,
                  fontWeight: 700,
                  color: OPSSKILL_THEME.colors.warningRed,
                }}
              >
                {ex.flag}
              </div>
            </li>
          );
        })}
      </ol>

      <footer
        style={{
          marginTop: 48,
          display: 'flex',
          justifyContent: 'center',
          opacity: summaryProgress,
          transform: `translateY(${interpolate(summaryProgress, [0, 1], [20, 0])}px)`,
        }}
      >
        <div
          role="status"
          style={{
            padding: '18px 44px',
            borderRadius: 999,
            border: `2px solid ${OPSSKILL_THEME.colors.warningRed}`,
            backgroundColor: OPSSKILL_THEME.colors.warningRedTint,
            fontFamily: OPSSKILL_FONTS.mono,
            fontSize: 32,
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: OPSSKILL_THEME.colors.warningRed,
          }}
        >
          0 REAL FACTS • 100% AI FINGERPRINT
        </div>
      </footer>
    </AbsoluteFill>
  );
};
