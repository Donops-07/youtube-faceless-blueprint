import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {CLAMP, INK_SHADOW, INK_SHADOW_SM, SPOTIFY_THEME} from '../theme';
import {RoughMarkerHighlight, RoughPaperCard} from './RoughSketch';
import {SpotifyReceiptCard} from './SpotifyReceiptCard';

interface FinalPunchlineOutroProps {
  readonly punchlineOffset: number;
  readonly subsidizeOffset: number;
  readonly endCardOffset: number;
}

export const FinalPunchlineOutro: React.FC<FinalPunchlineOutroProps> = ({
  punchlineOffset,
  subsidizeOffset,
  endCardOffset,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const showPunchline = frame >= punchlineOffset;
  const showEndCard = frame >= endCardOffset;

  const punchEnter = showPunchline
    ? spring({frame: frame - punchlineOffset, fps, config: {damping: 14, stiffness: 135}})
    : 0;
  const subEnter =
    frame >= subsidizeOffset
      ? spring({frame: frame - subsidizeOffset, fps, config: {damping: 12, stiffness: 150}})
      : 0;
  const endEnter = showEndCard
    ? spring({frame: frame - endCardOffset, fps, config: {damping: 14, stiffness: 130}})
    : 0;

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '72px 96px 52px',
      }}
    >
      {/* Beat A: Locked Warm Paper Spotify Receipt */}
      {!showPunchline ? (
        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
          <div
            style={{
              padding: '8px 26px',
              borderRadius: 999,
              backgroundColor: SPOTIFY_THEME.colors.spotifyGreenWash,
              border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
              boxShadow: INK_SHADOW_SM,
              fontFamily: SPOTIFY_THEME.fonts.mono,
              fontSize: 28,
              fontWeight: 700,
              color: SPOTIFY_THEME.colors.forestGreen,
              letterSpacing: '0.05em',
            }}
          >
            THE REAL MATH • EVERY MONTH
          </div>
          <SpotifyReceiptCard
            mode="final"
            width={1260}
            startFrame={0}
            row1Offset={0}
            row2Offset={8}
            row3Offset={16}
            row4Offset={24}
          />
        </div>
      ) : null}

      {/* Beat B: Kinetic Closer Punchline on Paper */}
      {showPunchline && !showEndCard ? (
        <div
          style={{
            maxWidth: 1460,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 36,
            opacity: interpolate(punchEnter, [0, 0.35], [0, 1], CLAMP),
            transform: `translateY(${interpolate(punchEnter, [0, 1], [30, 0], CLAMP)}px)`,
          }}
        >
          <div style={{fontFamily: SPOTIFY_THEME.fonts.sans, fontSize: 48, fontWeight: 700, color: SPOTIFY_THEME.colors.inkSecondary, lineHeight: 1.25}}>
            You are{' '}
            <span style={{color: SPOTIFY_THEME.colors.crimson, fontWeight: 800, textDecoration: 'underline', textDecorationThickness: 5}}>
              not
            </span>{' '}
            paying for what is in your headphones.
          </div>

          <div
            style={{
              fontFamily: SPOTIFY_THEME.fonts.display,
              fontSize: 84,
              fontWeight: 700,
              color: SPOTIFY_THEME.colors.ink,
              lineHeight: 1.08,
              opacity: interpolate(subEnter, [0, 1], [0.2, 1], CLAMP),
              transform: `scale(${interpolate(subEnter, [0, 1], [0.92, 1], CLAMP)})`,
            }}
          >
            You&rsquo;re subsidizing whoever hits{' '}
            <RoughMarkerHighlight color={SPOTIFY_THEME.colors.spotifyGreenWash} seed={909}>
              repeat
            </RoughMarkerHighlight>{' '}
            the loudest.
          </div>

          <div
            style={{
              width: 380,
              height: 10,
              borderRadius: 999,
              backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
              border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
            }}
          />
        </div>
      ) : null}

      {/* Beat C: Clean Drawn Logic Warm Paper End Card */}
      {showEndCard ? (
        <div
          style={{
            opacity: interpolate(endEnter, [0, 1], [0, 1], CLAMP),
            transform: `scale(${interpolate(endEnter, [0, 1], [0.94, 1], CLAMP)})`,
          }}
        >
          <RoughPaperCard width={1180} height={540} seed={999} padding="48px 56px">
            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 24, height: '100%'}}>
              <div
                style={{
                  width: 144,
                  height: 144,
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: `3.5px solid ${SPOTIFY_THEME.colors.ink}`,
                  boxShadow: INK_SHADOW_SM,
                  backgroundColor: SPOTIFY_THEME.colors.paper,
                }}
              >
                <Img
                  src={staticFile('drawn-logic/brand/drawn-logic-logo.png')}
                  alt="Drawn Logic logo"
                  style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}}
                />
              </div>

              <div style={{fontFamily: SPOTIFY_THEME.fonts.display, fontSize: 78, fontWeight: 700, color: SPOTIFY_THEME.colors.ink, letterSpacing: '0.03em'}}>
                DRAWN LOGIC
              </div>

              <div style={{fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 30, fontWeight: 700, color: SPOTIFY_THEME.colors.slateBlue}}>
                @drawnlogiclab • The Real Math Behind Everyday Systems
              </div>

              <div
                style={{
                  marginTop: 8,
                  padding: '18px 46px',
                  borderRadius: 999,
                  backgroundColor: SPOTIFY_THEME.colors.spotifyGreen,
                  border: `3px solid ${SPOTIFY_THEME.colors.ink}`,
                  boxShadow: INK_SHADOW,
                  fontFamily: SPOTIFY_THEME.fonts.display,
                  fontSize: 36,
                  fontWeight: 700,
                  color: SPOTIFY_THEME.colors.ink,
                  letterSpacing: '0.03em',
                }}
              >
                SUBSCRIBE FOR THE NEXT BREAKDOWN
              </div>
            </div>
          </RoughPaperCard>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
