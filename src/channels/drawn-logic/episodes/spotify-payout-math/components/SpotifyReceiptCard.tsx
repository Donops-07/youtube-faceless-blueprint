import React, {useMemo} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import rough from 'roughjs';
import {
  DIVERTED_FROM_YOU_CENTS,
  DIVERTED_PCT_OF_YOUR_POOL,
  EMINEM_PAYOUT_CENTS,
  EMINEM_STREAMS,
  SHAKIRA_PAYOUT_CENTS,
  SHAKIRA_STREAMS,
  SPOTIFY_CUT_CENTS,
  SUBSCRIPTION_CENTS,
  formatCents,
} from '../data';
import {CLAMP, INK_SHADOW, INK_SHADOW_SM, ROUGH_DEFAULTS, SPOTIFY_THEME, TABULAR_NUMS} from '../theme';
import {RoughSharpieCircle} from './RoughSketch';
import {SpotifyLogo} from './SpotifyLogo';

interface SpotifyReceiptCardProps {
  readonly mode?: 'preview' | 'final';
  readonly startFrame?: number;
  readonly row1Offset?: number;
  readonly row2Offset?: number;
  readonly row3Offset?: number;
  readonly row4Offset?: number;
  readonly width?: number;
  readonly title?: string;
}

interface ReceiptRowSpec {
  readonly id: string;
  readonly label: string;
  readonly sublabel: string;
  readonly amountCents: number;
  readonly color: string;
  readonly wash: string;
  readonly badge: string;
  readonly badgeBg: string;
  readonly badgeColor: string;
  readonly highlightRed?: boolean;
  readonly offset: number;
}

export const SpotifyReceiptCard: React.FC<SpotifyReceiptCardProps> = ({
  mode = 'final',
  startFrame = 0,
  row1Offset = 0,
  row2Offset = 8,
  row3Offset = 18,
  row4Offset = 32,
  width = 1240,
  title = 'YOUR REAL SPOTIFY RECEIPT',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = Math.max(0, frame - startFrame);

  const cardEnter = spring({frame: local, fps, config: {damping: 16, stiffness: 130}});

  const receiptHeight = mode === 'preview' ? 768 : 792;
  const outlinePaths = useMemo(() => {
    const gen = rough.generator();
    const d = gen.rectangle(3, 3, width - 6, receiptHeight - 6, {
      stroke: SPOTIFY_THEME.colors.ink,
      strokeWidth: ROUGH_DEFAULTS.strokeWidth + 0.5,
      roughness: ROUGH_DEFAULTS.roughness,
      bowing: 0.9,
      seed: 401,
    });
    return gen
      .toPaths(d)
      .filter((p) => p.stroke !== 'none')
      .map((p, i) => ({key: `rc-${i}`, d: p.d, stroke: p.stroke, sw: p.strokeWidth}));
  }, [width, receiptHeight]);

  const rows: readonly ReceiptRowSpec[] = [
    {
      id: 'spotify',
      label: 'Spotify App & Servers',
      sublabel: '30% platform cut • hosting & engineers',
      amountCents: SPOTIFY_CUT_CENTS,
      color: SPOTIFY_THEME.colors.forestGreen,
      wash: SPOTIFY_THEME.colors.spotifyGreenWash,
      badge: '30%',
      badgeBg: SPOTIFY_THEME.colors.spotifyGreenWash,
      badgeColor: SPOTIFY_THEME.colors.forestGreen,
      offset: row1Offset,
    },
    {
      id: 'eminem',
      label: `Eminem (${EMINEM_STREAMS} plays)`,
      sublabel: 'Morning commute • 1.5% streamshare',
      amountCents: EMINEM_PAYOUT_CENTS,
      color: SPOTIFY_THEME.colors.slateBlue,
      wash: SPOTIFY_THEME.colors.slateBlueWash,
      badge: 'PLAYED',
      badgeBg: SPOTIFY_THEME.colors.slateBlueWash,
      badgeColor: SPOTIFY_THEME.colors.slateBlue,
      offset: row2Offset,
    },
    {
      id: 'shakira',
      label: `Shakira (${SHAKIRA_STREAMS} plays)`,
      sublabel: 'Cleaning the house • 1.5% streamshare',
      amountCents: SHAKIRA_PAYOUT_CENTS,
      color: SPOTIFY_THEME.colors.slateBlue,
      wash: SPOTIFY_THEME.colors.slateBlueWash,
      badge: 'PLAYED',
      badgeBg: SPOTIFY_THEME.colors.slateBlueWash,
      badgeColor: SPOTIFY_THEME.colors.slateBlue,
      offset: row3Offset,
    },
    {
      id: 'superstar',
      label: 'Superstar You Never Played',
      sublabel: `${DIVERTED_PCT_OF_YOUR_POOL}% of your artist pool diverted`,
      amountCents: DIVERTED_FROM_YOU_CENTS,
      color: SPOTIFY_THEME.colors.crimson,
      wash: SPOTIFY_THEME.colors.crimsonWash,
      badge: '0 PLAYS',
      badgeBg: SPOTIFY_THEME.colors.crimson,
      badgeColor: '#FFFFFF',
      highlightRed: true,
      offset: row4Offset,
    },
  ];

  const redCircleProgress = interpolate(local, [row4Offset + 6, row4Offset + 26], [0, 1], CLAMP);

  const toothW = 30;
  const teethCount = Math.ceil(width / toothW);
  const toothPoints = Array.from({length: teethCount})
    .map((_, i) => {
      const x = i * toothW;
      return `${x},0 ${x + toothW / 2},15 ${x + toothW},0`;
    })
    .join(' ');

  return (
    <div
      style={{
        width,
        transform: `translateY(${interpolate(cardEnter, [0, 1], [32, 0], CLAMP)}px) scale(${interpolate(
          cardEnter,
          [0, 1],
          [0.95, 1],
          CLAMP
        )})`,
        opacity: interpolate(cardEnter, [0, 0.35], [0, 1], CLAMP),
      }}
    >
      <div
        style={{
          position: 'relative',
          backgroundColor: SPOTIFY_THEME.colors.paperCard,
          boxShadow: INK_SHADOW,
          borderRadius: 6,
          padding: mode === 'preview' ? '30px 48px 26px' : '36px 54px 32px',
          boxSizing: 'border-box',
        }}
      >
        {/* Hand-drawn Rough.js Charcoal Ink Border */}
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${receiptHeight}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            overflow: 'visible',
            zIndex: 5,
          }}
        >
          {outlinePaths.map((p) => (
            <path
              key={p.key}
              d={p.d}
              stroke={p.stroke}
              strokeWidth={p.sw}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}
        </svg>

        {/* Header */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: 24,
            borderBottom: `2.5px dashed rgba(24, 24, 27, 0.35)`,
            marginBottom: 24,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 22}}>
            <SpotifyLogo size={68} startFrame={startFrame} animateEntrance={false} />
            <div>
              <div
                style={{
                  fontFamily: SPOTIFY_THEME.fonts.display,
                  fontSize: 40,
                  fontWeight: 700,
                  letterSpacing: '0.01em',
                  color: SPOTIFY_THEME.colors.ink,
                  lineHeight: 1.05,
                }}
              >
                {title}
              </div>
              <div
                style={{
                  fontFamily: SPOTIFY_THEME.fonts.mono,
                  fontSize: 28,
                  fontWeight: 500,
                  color: SPOTIFY_THEME.colors.inkMuted,
                  marginTop: 4,
                }}
              >
                MONTHLY BREAKDOWN • 2-LISTENER PROOF
              </div>
            </div>
          </div>

          <div
            style={{
              padding: '10px 26px',
              borderRadius: 10,
              backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
              border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
              boxShadow: INK_SHADOW_SM,
              fontFamily: SPOTIFY_THEME.fonts.mono,
              fontSize: 42,
              fontWeight: 700,
              color: SPOTIFY_THEME.colors.ink,
              ...TABULAR_NUMS,
            }}
          >
            {formatCents(SUBSCRIPTION_CENTS)}
          </div>
        </div>

        {/* Line Items */}
        <div style={{position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 16}}>
          {rows.map((row) => {
            const rLocal = Math.max(0, local - row.offset);
            const rEnter = spring({frame: rLocal, fps, config: {damping: 15, stiffness: 150}});
            const countProgress = interpolate(rLocal, [0, 18], [0, 1], CLAMP);
            const shownCents = Math.round(row.amountCents * countProgress);
            const isRed = Boolean(row.highlightRed);

            return (
              <div
                key={row.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: isRed ? '22px 28px' : '15px 24px',
                  borderRadius: 10,
                  backgroundColor: isRed ? SPOTIFY_THEME.colors.crimsonWash : SPOTIFY_THEME.colors.paper,
                  border: `2.5px solid ${
                    isRed ? SPOTIFY_THEME.colors.crimson : SPOTIFY_THEME.colors.ink
                  }`,
                  boxShadow: isRed ? '3px 3px 0 #DC2626' : undefined,
                  opacity: interpolate(rEnter, [0, 0.3], [0, 1], CLAMP),
                  transform: `translateX(${interpolate(rEnter, [0, 1], [24, 0], CLAMP)}px)`,
                }}
              >
                <div style={{display: 'flex', flexDirection: 'column', gap: 4}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        backgroundColor: row.color,
                        border: `1.5px solid ${SPOTIFY_THEME.colors.ink}`,
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontFamily: SPOTIFY_THEME.fonts.sans,
                        fontSize: isRed ? 36 : 34,
                        fontWeight: 800,
                        color: SPOTIFY_THEME.colors.ink,
                      }}
                    >
                      {row.label}
                    </span>
                    <span
                      style={{
                        padding: '3px 14px',
                        borderRadius: 6,
                        backgroundColor: row.badgeBg,
                        border: `2px solid ${isRed ? SPOTIFY_THEME.colors.crimson : SPOTIFY_THEME.colors.ink}`,
                        fontFamily: SPOTIFY_THEME.fonts.mono,
                        fontSize: 28,
                        fontWeight: 700,
                        color: row.badgeColor,
                        letterSpacing: '0.03em',
                      }}
                    >
                      {row.badge}
                    </span>
                  </div>
                  <span
                    style={{
                      fontFamily: SPOTIFY_THEME.fonts.sans,
                      fontSize: 28,
                      fontWeight: 500,
                      color: isRed ? '#991B1B' : SPOTIFY_THEME.colors.inkMuted,
                      paddingLeft: 28,
                    }}
                  >
                    {row.sublabel}
                  </span>
                </div>

                {/* Amount with Red Sharpie Circle on $7.89 */}
                <div
                  style={{
                    position: 'relative',
                    fontFamily: SPOTIFY_THEME.fonts.mono,
                    fontSize: isRed ? 52 : 44,
                    fontWeight: 700,
                    color: row.color,
                    ...TABULAR_NUMS,
                    minWidth: 192,
                    textAlign: 'center',
                    padding: isRed ? '6px 14px' : '0 8px',
                  }}
                >
                  {formatCents(shownCents)}
                  {isRed ? (
                    <RoughSharpieCircle
                      width={210}
                      height={90}
                      seed={789}
                      color={SPOTIFY_THEME.colors.crimson}
                      strokeWidth={4.5}
                      progress={redCircleProgress}
                      style={{left: -6, top: -10}}
                    />
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {/* Proportional $11.99 Breakdown Strip */}
        <div style={{position: 'relative', zIndex: 2, marginTop: 20}}>
          <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontFamily: SPOTIFY_THEME.fonts.mono, fontSize: 22, fontWeight: 700}}>
            <span style={{color: SPOTIFY_THEME.colors.forestGreen}}>30% Spotify ({formatCents(SPOTIFY_CUT_CENTS)})</span>
            <span style={{color: SPOTIFY_THEME.colors.slateBlue}}>4% Your Artists ({formatCents(EMINEM_PAYOUT_CENTS + SHAKIRA_PAYOUT_CENTS)})</span>
            <span style={{color: SPOTIFY_THEME.colors.crimson}}>66% Never Played ({formatCents(DIVERTED_FROM_YOU_CENTS)})</span>
          </div>
          <div
            style={{
              width: '100%',
              height: 26,
              borderRadius: 8,
              overflow: 'hidden',
              display: 'flex',
              border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
              backgroundColor: SPOTIFY_THEME.colors.paperTint,
            }}
          >
            <div style={{width: `${(SPOTIFY_CUT_CENTS / SUBSCRIPTION_CENTS) * 100}%`, height: '100%', backgroundColor: SPOTIFY_THEME.colors.spotifyGreenWash, borderRight: `2px solid ${SPOTIFY_THEME.colors.ink}`}} />
            <div style={{width: `${((EMINEM_PAYOUT_CENTS + SHAKIRA_PAYOUT_CENTS) / SUBSCRIPTION_CENTS) * 100}%`, height: '100%', backgroundColor: SPOTIFY_THEME.colors.slateBlue, borderRight: `2px solid ${SPOTIFY_THEME.colors.ink}`}} />
            <div style={{flex: 1, height: '100%', backgroundColor: SPOTIFY_THEME.colors.crimson}} />
          </div>
        </div>

        {/* Exact Sum Footer */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            marginTop: 18,
            paddingTop: 18,
            borderTop: `2.5px dashed rgba(24, 24, 27, 0.35)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span
            style={{
              fontFamily: SPOTIFY_THEME.fonts.mono,
              fontSize: 28,
              fontWeight: 700,
              color: SPOTIFY_THEME.colors.inkSecondary,
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap',
            }}
          >
            TOTAL ({formatCents(SPOTIFY_CUT_CENTS)} + {formatCents(EMINEM_PAYOUT_CENTS)} +{' '}
            {formatCents(SHAKIRA_PAYOUT_CENTS)} + {formatCents(DIVERTED_FROM_YOU_CENTS)})
          </span>
          <span
            style={{
              fontFamily: SPOTIFY_THEME.fonts.mono,
              fontSize: 48,
              fontWeight: 700,
              color: SPOTIFY_THEME.colors.ink,
              backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
              padding: '2px 16px',
              borderRadius: 6,
              border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
              ...TABULAR_NUMS,
              whiteSpace: 'nowrap',
            }}
          >
            {formatCents(SUBSCRIPTION_CENTS)}
          </span>
        </div>
      </div>

      {/* Crisp ink-drawn perforated bottom edge */}
      <svg
        width={width}
        height={18}
        viewBox={`0 0 ${width} 18`}
        aria-hidden="true"
        style={{display: 'block', marginTop: -2}}
      >
        <polygon
          points={`0,0 ${toothPoints} ${width},0`}
          fill={SPOTIFY_THEME.colors.paperCard}
          stroke={SPOTIFY_THEME.colors.ink}
          strokeWidth={2.5}
        />
        <line x1={2} y1={0} x2={width - 2} y2={0} stroke={SPOTIFY_THEME.colors.paperCard} strokeWidth={5} />
      </svg>
    </div>
  );
};
