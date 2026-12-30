import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  BANK_END_BALANCE_CENTS,
  BANK_GROCERIES_CENTS,
  BANK_START_BALANCE_CENTS,
  BANK_TRANSIT_CENTS,
  SUBSCRIPTION_CENTS,
  formatCents,
} from '../data';
import {CLAMP, INK_SHADOW_SM, SPOTIFY_THEME, TABULAR_NUMS} from '../theme';
import {RoughPaperCard, RoughSharpieCircle} from './RoughSketch';
import {SpotifyLogo} from './SpotifyLogo';

interface BankAccountPhoneProps {
  readonly chargeOffset: number;
  readonly circleOffset: number;
  readonly nowPlayingOffset: number;
  readonly shakiraSwitchOffset: number;
}

const BANK_COFFEE_CENTS = -540;

const TRACKS = [
  {
    id: 'eminem',
    title: 'Lose Yourself',
    artist: 'Eminem',
    context: 'MORNING COMMUTE',
    duration: '5:26',
    elapsed: '2:14',
    progress: 0.41,
    accent: SPOTIFY_THEME.colors.slateBlue,
    wash: SPOTIFY_THEME.colors.slateBlueWash,
  },
  {
    id: 'shakira',
    title: "Hips Don't Lie",
    artist: 'Shakira',
    context: 'CLEANING THE HOUSE',
    duration: '3:38',
    elapsed: '1:49',
    progress: 0.5,
    accent: SPOTIFY_THEME.colors.forestGreen,
    wash: SPOTIFY_THEME.colors.spotifyGreenWash,
  },
] as const;

export const BankAccountPhone: React.FC<BankAccountPhoneProps> = ({
  chargeOffset,
  circleOffset,
  nowPlayingOffset,
  shakiraSwitchOffset,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Banking app animations
  const chargeActive = frame >= chargeOffset;
  const chargeSlide = chargeActive
    ? spring({
        frame: frame - chargeOffset,
        fps,
        config: {damping: 14, stiffness: 155},
      })
    : 0;

  const balanceTickT = interpolate(frame, [chargeOffset, chargeOffset + 20], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const currentBalanceCents = Math.round(
    BANK_START_BALANCE_CENTS - SUBSCRIPTION_CENTS * balanceTickT
  );
  const displayBalanceCents =
    frame >= chargeOffset + 20 ? BANK_END_BALANCE_CENTS : currentBalanceCents;

  const circleProgress = interpolate(frame, [circleOffset, circleOffset + 18], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });

  // View crossfade: Mobile Bank App -> Spotify Now Playing ONLY when artists are mentioned
  const viewSwitch = interpolate(frame, [nowPlayingOffset, nowPlayingOffset + 12], [0, 1], CLAMP);
  const bankOpacity = 1 - viewSwitch;
  const spotifyOpacity = viewSwitch;

  const activeTrackIdx = frame >= shakiraSwitchOffset ? 1 : 0;
  const activeTrack = TRACKS[activeTrackIdx] ?? TRACKS[0];
  const scrubberPct = Math.min(
    92,
    (activeTrack.progress + interpolate(frame, [nowPlayingOffset, nowPlayingOffset + 240], [0, 0.24], CLAMP)) *
      100
  );

  const mutedShiftY = interpolate(chargeSlide, [0, 1], [0, 114], CLAMP);

  return (
    <RoughPaperCard
      width={460}
      height={810}
      seed={101}
      borderRadius={40}
      strokeWidth={3}
      padding={20}
      fill={SPOTIFY_THEME.colors.paperCard}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 26,
          backgroundColor: SPOTIFY_THEME.colors.paperTint,
          border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
          padding: '18px 20px 20px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* Status bar + speaker notch */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: 28,
            marginBottom: 14,
            padding: '0 4px',
            flexShrink: 0,
            zIndex: 5,
          }}
        >
          <span
            style={{
              fontFamily: SPOTIFY_THEME.fonts.mono,
              fontSize: 18,
              fontWeight: 700,
              color: SPOTIFY_THEME.colors.ink,
              ...TABULAR_NUMS,
            }}
          >
            8:42
          </span>
          <div
            style={{
              width: 104,
              height: 22,
              borderRadius: 999,
              backgroundColor: SPOTIFY_THEME.colors.ink,
            }}
          />
          <span
            style={{
              fontFamily: SPOTIFY_THEME.fonts.mono,
              fontSize: 16,
              fontWeight: 700,
              color: SPOTIFY_THEME.colors.forestGreen,
            }}
          >
            5G
          </span>
        </div>

        {/* Content Stack */}
        <div style={{position: 'relative', flex: 1, minHeight: 0}}>
          {/* === VIEW A: MOBILE BANKING APP === */}
          {bankOpacity > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                opacity: bankOpacity,
                transform: `translateY(${interpolate(viewSwitch, [0, 1], [0, -24], CLAMP)}px)`,
              }}
            >
              {/* Header: MY BANK • CHECKING */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 14,
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                  <svg width={30} height={30} viewBox="0 0 32 32" aria-hidden="true">
                    <path
                      d="M4 13 L16 5 L28 13 Z"
                      fill={SPOTIFY_THEME.colors.yellowMarker}
                      stroke={SPOTIFY_THEME.colors.ink}
                      strokeWidth={2.4}
                      strokeLinejoin="round"
                    />
                    <rect x={6} y={14} width={4} height={11} fill={SPOTIFY_THEME.colors.paperCard} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2} />
                    <rect x={14} y={14} width={4} height={11} fill={SPOTIFY_THEME.colors.paperCard} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2} />
                    <rect x={22} y={14} width={4} height={11} fill={SPOTIFY_THEME.colors.paperCard} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2} />
                    <rect x={3} y={25} width={26} height={4} rx={1} fill={SPOTIFY_THEME.colors.ink} />
                  </svg>
                  <span
                    style={{
                      fontFamily: SPOTIFY_THEME.fonts.mono,
                      fontSize: 17,
                      fontWeight: 700,
                      color: SPOTIFY_THEME.colors.ink,
                      letterSpacing: '0.02em',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    MY BANK • CHECKING
                  </span>
                </div>
                <span
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: '50%',
                    backgroundColor: SPOTIFY_THEME.colors.spotifyGreen,
                    border: `1.5px solid ${SPOTIFY_THEME.colors.ink}`,
                    flexShrink: 0,
                  }}
                />
              </div>

              {/* Balance Card */}
              <div
                style={{
                  backgroundColor: SPOTIFY_THEME.colors.paperCard,
                  border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
                  boxShadow: INK_SHADOW_SM,
                  borderRadius: 16,
                  padding: '18px 18px 15px',
                  marginBottom: 20,
                }}
              >
                <div
                  style={{
                    fontFamily: SPOTIFY_THEME.fonts.mono,
                    fontSize: 14,
                    fontWeight: 700,
                    color: SPOTIFY_THEME.colors.inkMuted,
                    letterSpacing: '0.06em',
                    marginBottom: 6,
                  }}
                >
                  AVAILABLE BALANCE
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <span
                    style={{
                      fontFamily: SPOTIFY_THEME.fonts.mono,
                      fontSize: 44,
                      fontWeight: 700,
                      color: SPOTIFY_THEME.colors.ink,
                      lineHeight: 1.05,
                      ...TABULAR_NUMS,
                    }}
                  >
                    {formatCents(displayBalanceCents)}
                  </span>
                  {chargeActive ? (
                    <span
                      style={{
                        padding: '4px 9px',
                        borderRadius: 8,
                        backgroundColor: SPOTIFY_THEME.colors.crimsonWash,
                        border: `2px solid ${SPOTIFY_THEME.colors.crimson}`,
                        fontFamily: SPOTIFY_THEME.fonts.mono,
                        fontSize: 17,
                        fontWeight: 700,
                        color: SPOTIFY_THEME.colors.crimson,
                        whiteSpace: 'nowrap',
                        transform: `scale(${interpolate(chargeSlide, [0, 1], [0.7, 1], CLAMP)})`,
                        opacity: interpolate(chargeSlide, [0, 0.5], [0, 1], CLAMP),
                        ...TABULAR_NUMS,
                      }}
                    >
                      -{formatCents(SUBSCRIPTION_CENTS)}
                    </span>
                  ) : null}
                </div>
                <div
                  style={{
                    borderTop: '1.5px dashed rgba(24,24,27,0.22)',
                    marginTop: 14,
                    paddingTop: 9,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontFamily: SPOTIFY_THEME.fonts.mono,
                    fontSize: 14,
                    fontWeight: 500,
                    color: SPOTIFY_THEME.colors.inkMuted,
                  }}
                >
                  <span>•••• 4821</span>
                  <span>Checking</span>
                </div>
              </div>

              {/* Section Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                  padding: '0 2px',
                }}
              >
                <span
                  style={{
                    fontFamily: SPOTIFY_THEME.fonts.mono,
                    fontSize: 14,
                    fontWeight: 700,
                    color: SPOTIFY_THEME.colors.inkMuted,
                    letterSpacing: '0.07em',
                  }}
                >
                  RECENT ACTIVITY
                </span>
                {chargeActive ? (
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      backgroundColor: SPOTIFY_THEME.colors.yellowMarker,
                      border: `1.5px solid ${SPOTIFY_THEME.colors.ink}`,
                      fontFamily: SPOTIFY_THEME.fonts.mono,
                      fontSize: 12,
                      fontWeight: 700,
                      color: SPOTIFY_THEME.colors.ink,
                      opacity: interpolate(chargeSlide, [0, 0.5], [0, 1], CLAMP),
                    }}
                  >
                    1 NEW
                  </span>
                ) : null}
              </div>

              {/* Transaction List */}
              <div style={{position: 'relative', flex: 1, minHeight: 0}}>
                {/* New Spotify Debit Row (slides in on chargeOffset) */}
                {chargeActive ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 0,
                      height: 98,
                      backgroundColor: SPOTIFY_THEME.colors.paperCard,
                      border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
                      borderLeft: `7px solid ${SPOTIFY_THEME.colors.spotifyGreen}`,
                      boxShadow: INK_SHADOW_SM,
                      borderRadius: 14,
                      padding: '12px 14px',
                      boxSizing: 'border-box',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      transform: `translateY(${interpolate(chargeSlide, [0, 1], [-108, 0], CLAMP)}px)`,
                      opacity: interpolate(chargeSlide, [0, 0.35], [0, 1], CLAMP),
                      zIndex: 3,
                    }}
                  >
                    <SpotifyLogo size={42} animateEntrance={false} />
                    <div style={{flex: 1, minWidth: 0}}>
                      <div
                        style={{
                          fontFamily: SPOTIFY_THEME.fonts.sans,
                          fontSize: 18,
                          fontWeight: 800,
                          color: SPOTIFY_THEME.colors.ink,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Spotify Premium
                      </div>
                      <span
                        style={{
                          display: 'inline-block',
                          marginTop: 4,
                          padding: '2px 7px',
                          borderRadius: 5,
                          backgroundColor: SPOTIFY_THEME.colors.spotifyGreenWash,
                          border: `1.5px solid ${SPOTIFY_THEME.colors.forestGreen}`,
                          fontFamily: SPOTIFY_THEME.fonts.mono,
                          fontSize: 11,
                          fontWeight: 700,
                          color: SPOTIFY_THEME.colors.forestGreen,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Recurring Debit
                      </span>
                    </div>
                    <div style={{position: 'relative', flexShrink: 0, padding: '2px 2px'}}>
                      <span
                        style={{
                          fontFamily: SPOTIFY_THEME.fonts.mono,
                          fontSize: 21,
                          fontWeight: 700,
                          color: SPOTIFY_THEME.colors.crimson,
                          whiteSpace: 'nowrap',
                          ...TABULAR_NUMS,
                        }}
                      >
                        -{formatCents(SUBSCRIPTION_CENTS)}
                      </span>
                      <RoughSharpieCircle
                        width={126}
                        height={54}
                        seed={144}
                        color={SPOTIFY_THEME.colors.crimson}
                        strokeWidth={4}
                        progress={circleProgress}
                        style={{left: -17, top: -13}}
                      />
                    </div>
                  </div>
                ) : null}

                {/* Relatable Muted Everyday Transactions */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 11,
                    transform: `translateY(${mutedShiftY}px)`,
                  }}
                >
                  <MutedTransactionRow
                    title="Groceries"
                    subtitle="Yesterday"
                    amountCents={BANK_GROCERIES_CENTS}
                    icon="bag"
                  />
                  <MutedTransactionRow
                    title="Fuel / Transit"
                    subtitle="2 days ago"
                    amountCents={BANK_TRANSIT_CENTS}
                    icon="fuel"
                  />
                  <MutedTransactionRow
                    title="Coffee Shop"
                    subtitle="3 days ago"
                    amountCents={BANK_COFFEE_CENTS}
                    icon="cup"
                    dimmed
                  />
                </div>
              </div>
            </div>
          ) : null}

          {/* === VIEW B: SPOTIFY NOW PLAYING (ONLY AT ARTIST CUE) === */}
          {spotifyOpacity > 0.01 ? (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: spotifyOpacity,
                transform: `translateY(${interpolate(viewSwitch, [0, 1], [24, 0], CLAMP)}px)`,
              }}
            >
              {/* Mini header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 14,
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: 9}}>
                  <SpotifyLogo size={28} animateEntrance={false} />
                  <span
                    style={{
                      fontFamily: SPOTIFY_THEME.fonts.mono,
                      fontSize: 15,
                      fontWeight: 700,
                      color: SPOTIFY_THEME.colors.forestGreen,
                      letterSpacing: '0.04em',
                    }}
                  >
                    NOW PLAYING • {formatCents(SUBSCRIPTION_CENTS)}/MO
                  </span>
                </div>
              </div>

              {/* Hand-inked Album Card */}
              <div
                style={{
                  flex: 1,
                  borderRadius: 18,
                  backgroundColor: activeTrack.wash,
                  border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
                  boxShadow: INK_SHADOW_SM,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 18,
                  marginBottom: 18,
                  padding: 18,
                }}
              >
                {activeTrack.id === 'eminem' ? (
                  <svg width={128} height={128} viewBox="0 0 120 120" aria-hidden="true">
                    <circle cx={60} cy={60} r={50} fill={SPOTIFY_THEME.colors.paperCard} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={3} />
                    <path d="M28 66 V54 A32 32 0 0 1 92 54 V66" fill="none" stroke={SPOTIFY_THEME.colors.ink} strokeWidth={8} strokeLinecap="round" />
                    <rect x={20} y={58} width={18} height={32} rx={8} fill={activeTrack.accent} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={3} />
                    <rect x={82} y={58} width={18} height={32} rx={8} fill={activeTrack.accent} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={3} />
                  </svg>
                ) : (
                  <svg width={128} height={128} viewBox="0 0 120 120" aria-hidden="true">
                    <rect x={28} y={16} width={64} height={88} rx={12} fill={SPOTIFY_THEME.colors.paperCard} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={4} />
                    <circle cx={60} cy={36} r={9} fill={activeTrack.accent} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={2.5} />
                    <circle cx={60} cy={72} r={20} fill={SPOTIFY_THEME.colors.yellowMarker} stroke={SPOTIFY_THEME.colors.ink} strokeWidth={4} />
                    <circle cx={60} cy={72} r={7} fill={SPOTIFY_THEME.colors.ink} />
                  </svg>
                )}

                <div
                  style={{
                    padding: '5px 16px',
                    borderRadius: 999,
                    backgroundColor: SPOTIFY_THEME.colors.paperCard,
                    border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
                    fontFamily: SPOTIFY_THEME.fonts.mono,
                    fontSize: 16,
                    fontWeight: 700,
                    color: activeTrack.accent,
                    letterSpacing: '0.05em',
                  }}
                >
                  {activeTrack.context}
                </div>

                {/* Animated 5-bar Equalizer */}
                <div style={{display: 'flex', alignItems: 'flex-end', gap: 7, height: 34}}>
                  {[0, 1, 2, 3, 4].map((barIdx) => {
                    const h = 12 + Math.abs(Math.sin(frame * 0.28 + barIdx * 1.15)) * 22;
                    return (
                      <div
                        key={barIdx}
                        style={{
                          width: 10,
                          height: h,
                          borderRadius: 3,
                          backgroundColor: SPOTIFY_THEME.colors.spotifyGreen,
                          border: `1.5px solid ${SPOTIFY_THEME.colors.ink}`,
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Track Title + Green Heart */}
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14}}>
                <div>
                  <div
                    style={{
                      fontFamily: SPOTIFY_THEME.fonts.display,
                      fontSize: 30,
                      fontWeight: 700,
                      color: SPOTIFY_THEME.colors.ink,
                      lineHeight: 1.08,
                    }}
                  >
                    {activeTrack.title}
                  </div>
                  <div
                    style={{
                      fontFamily: SPOTIFY_THEME.fonts.sans,
                      fontSize: 22,
                      fontWeight: 600,
                      color: SPOTIFY_THEME.colors.inkMuted,
                      marginTop: 2,
                    }}
                  >
                    {activeTrack.artist}
                  </div>
                </div>
                <svg width={36} height={36} viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                    fill={SPOTIFY_THEME.colors.spotifyGreen}
                    stroke={SPOTIFY_THEME.colors.ink}
                    strokeWidth={1.6}
                  />
                </svg>
              </div>

              {/* Scrubber */}
              <div>
                <div
                  style={{
                    width: '100%',
                    height: 10,
                    borderRadius: 999,
                    backgroundColor: SPOTIFY_THEME.colors.paperCard,
                    border: `2px solid ${SPOTIFY_THEME.colors.ink}`,
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      width: `${scrubberPct}%`,
                      height: '100%',
                      borderRadius: 999,
                      backgroundColor: SPOTIFY_THEME.colors.spotifyGreen,
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: -6,
                      left: `calc(${scrubberPct}% - 10px)`,
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      backgroundColor: SPOTIFY_THEME.colors.paperCard,
                      border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
                    }}
                  />
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: 8,
                    fontFamily: SPOTIFY_THEME.fonts.mono,
                    fontSize: 17,
                    fontWeight: 700,
                    color: SPOTIFY_THEME.colors.inkSecondary,
                    ...TABULAR_NUMS,
                  }}
                >
                  <span>{activeTrack.elapsed}</span>
                  <span>{activeTrack.duration}</span>
                </div>
              </div>

              {/* Transport */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 38,
                  marginTop: 12,
                }}
              >
                <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" fill={SPOTIFY_THEME.colors.ink} />
                </svg>
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    backgroundColor: SPOTIFY_THEME.colors.spotifyGreen,
                    border: `2.5px solid ${SPOTIFY_THEME.colors.ink}`,
                    boxShadow: INK_SHADOW_SM,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
                    <rect x={6} y={5} width={4} height={14} rx={1} fill={SPOTIFY_THEME.colors.ink} />
                    <rect x={14} y={5} width={4} height={14} rx={1} fill={SPOTIFY_THEME.colors.ink} />
                  </svg>
                </div>
                <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" fill={SPOTIFY_THEME.colors.ink} />
                </svg>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </RoughPaperCard>
  );
};

const MutedTransactionRow: React.FC<{
  readonly title: string;
  readonly subtitle: string;
  readonly amountCents: number;
  readonly icon: 'bag' | 'fuel' | 'cup';
  readonly dimmed?: boolean;
}> = ({title, subtitle, amountCents, icon, dimmed = false}) => (
  <div
    style={{
      height: 78,
      borderRadius: 12,
      backgroundColor: '#E7E3D8',
      border: '1.5px solid rgba(24, 24, 27, 0.25)',
      padding: '10px 14px',
      boxSizing: 'border-box',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      opacity: dimmed ? 0.65 : 0.9,
    }}
  >
    <div
      style={{
        width: 38,
        height: 38,
        borderRadius: 10,
        backgroundColor: SPOTIFY_THEME.colors.paperCard,
        border: '1.5px solid rgba(24, 24, 27, 0.35)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {icon === 'bag' ? (
        <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 8h12l1 12H5L6 8z" fill="none" stroke={SPOTIFY_THEME.colors.inkMuted} strokeWidth={2.2} strokeLinejoin="round" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke={SPOTIFY_THEME.colors.inkMuted} strokeWidth={2.2} />
        </svg>
      ) : icon === 'fuel' ? (
        <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
          <rect x={4} y={5} width={11} height={15} rx={2} fill="none" stroke={SPOTIFY_THEME.colors.inkMuted} strokeWidth={2.2} />
          <path d="M15 9h3l2 3v6a1 1 0 0 1-2 0v-5" fill="none" stroke={SPOTIFY_THEME.colors.inkMuted} strokeWidth={2} strokeLinecap="round" />
        </svg>
      ) : (
        <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 9h11v6a5 5 0 0 1-11 0V9z" fill="none" stroke={SPOTIFY_THEME.colors.inkMuted} strokeWidth={2.2} />
          <path d="M16 10h2a2 2 0 0 1 0 4h-2" fill="none" stroke={SPOTIFY_THEME.colors.inkMuted} strokeWidth={2.2} />
        </svg>
      )}
    </div>
    <div style={{flex: 1, minWidth: 0}}>
      <div
        style={{
          fontFamily: SPOTIFY_THEME.fonts.sans,
          fontSize: 17,
          fontWeight: 700,
          color: SPOTIFY_THEME.colors.inkSecondary,
          whiteSpace: 'nowrap',
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontFamily: SPOTIFY_THEME.fonts.mono,
          fontSize: 12,
          color: SPOTIFY_THEME.colors.inkMuted,
        }}
      >
        {subtitle}
      </div>
    </div>
    <span
      style={{
        fontFamily: SPOTIFY_THEME.fonts.mono,
        fontSize: 18,
        fontWeight: 700,
        color: SPOTIFY_THEME.colors.inkSecondary,
        whiteSpace: 'nowrap',
        ...TABULAR_NUMS,
      }}
    >
      {formatCents(amountCents)}
    </span>
  </div>
);
