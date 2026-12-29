import React from 'react';
import {AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {BookingTimeline} from '../components/BookingTimeline';
import {ComparisonBars} from '../components/ComparisonBars';
import {ErrorBoundary} from '../components/ErrorBoundary';
import {KineticQuote} from '../components/KineticQuote';
import {ProfitCounter} from '../components/ProfitCounter';
import {SeatGrid} from '../components/SeatGrid';
import {SubscribeOutroCard} from '../components/SubscribeOutroCard';
import {PaperBackground} from '../components/sketch/PaperBackground';
import {SfxCue} from '../components/sketch/SfxCue';
import {CLAMP, DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {SHORT_CAPTIONS} from '../data/airplaneTimeline';
import {
  FIXED_COST_CENTS,
  SOLD_SEATS,
  formatCents,
  getProfitAtSeatCount,
  getRevenueAtSeatCount,
} from '../data/flightMath';
import {getBoilSeed} from '../lib/drawnLogicAnimation';

const AirplaneSeatShortScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const boilSeed = getBoilSeed(frame);

  const activeCaption = SHORT_CAPTIONS.find((c) => frame >= c.startFrame && frame < c.endFrame);

  const stage =
    frame < 378
      ? 'hook'
      : frame < 660
        ? 'pause143'
        : frame < 1002
          ? 'flip149'
          : frame < 1290
            ? 'compare'
            : 'cta';

  let soldSeats = 143;
  let flash149 = 0;
  if (stage === 'flip149') {
    if (frame < 830) {
      soldSeats = Math.min(148, 143 + Math.floor(interpolate(frame, [690, 830], [0, 5], CLAMP)));
    } else if (frame < 906) {
      soldSeats = 148;
    } else if (frame < 975) {
      soldSeats = Math.min(SOLD_SEATS, 149 + Math.floor(interpolate(frame, [906, 975], [0, 4], CLAMP)));
      flash149 = interpolate(frame, [906, 922, 975], [0, 1, 0.35], CLAMP);
    } else {
      soldSeats = SOLD_SEATS;
      flash149 = 0.25;
    }
  }

  return (
    <AbsoluteFill>
      <main
        aria-label="Drawn Logic Short: Why Two Airplane Seats Cost $140 and $680"
        style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden'}}
      >
        <PaperBackground
          portrait
          showBrandLogo
          actTag="Seat-Map Math"
          episodeLabel="Drawn Logic"
          footerLabel="Illustrative 180-seat model"
          progress={frame / Math.max(1, durationInFrames - 1)}
          boilSeed={boilSeed}
        />

        <div
          style={{
            position: 'absolute',
            inset: '126px 56px 268px 56px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 26,
          }}
        >
          {stage === 'hook' ? (
            <>
              <div style={{textAlign: 'center'}}>
                <div style={{fontFamily: fonts.hand, fontSize: 28, letterSpacing: '0.1em', color: colors.inkMuted, marginBottom: 6}}>
                  SAME ROW · SAME FLIGHT
                </div>
                <h1 style={{margin: 0, fontFamily: fonts.number, fontSize: 78, fontWeight: 700, lineHeight: 1.04, color: colors.ink, ...TABULAR_NUMS}}>
                  <span style={{color: colors.skyPen}}>$140</span> vs. <span style={{color: colors.red}}>$680</span>
                </h1>
              </div>

              {frame < 240 ? (
                <SeatGrid
                  mode="hook-row14"
                  orientation="vertical"
                  soldSeats={0}
                  width={540}
                  height={980}
                  boilSeed={boilSeed}
                  zoomRow14Progress={interpolate(frame, [0, 36], [0.1, 1], {
                    ...CLAMP,
                    easing: Easing.out(Easing.cubic),
                  })}
                  seat140Opacity={interpolate(frame, [20, 42], [0, 1], CLAMP)}
                  seat680Opacity={interpolate(frame, [78, 100], [0, 1], CLAMP)}
                  gapBadgeOpacity={interpolate(frame, [140, 165], [0, 1], CLAMP)}
                />
              ) : (
                <KineticQuote
                  variant="myth-buster"
                  portrait
                  kicker="The Myth"
                  headline="Random price gouging?"
                  strikeProgress={interpolate(frame, [252, 280], [0, 1], CLAMP)}
                  revealText="SEAT-MAP MATH"
                  revealProgress={interpolate(frame, [294, 326], [0, 1], CLAMP)}
                  subtext="One cabin divided into 5 fare buckets."
                  boilSeed={boilSeed}
                  style={{width: '100%'}}
                />
              )}
            </>
          ) : stage === 'pause143' ? (
            <>
              <ProfitCounter
                label="Fixed Flight Cost"
                cents={FIXED_COST_CENTS}
                mode="red"
                showSign={false}
                size="md"
                boilSeed={boilSeed}
                statusOverride="SUNK UPFRONT"
                style={{width: '100%'}}
              />
              <SeatGrid mode="buckets" orientation="vertical" soldSeats={143} activeBucket="B" width={420} height={760} boilSeed={boilSeed} />
              <ProfitCounter
                label="143 Seats Sold (79% Full)"
                cents={getProfitAtSeatCount(143)}
                mode="pnl"
                size="lg"
                boilSeed={boilSeed}
                statusOverride="STILL RED!"
                sublabel={`Rev ${formatCents(getRevenueAtSeatCount(143), {showDecimals: false})} vs $32,400 cost`}
                style={{width: '100%'}}
              />
            </>
          ) : stage === 'flip149' ? (
            <>
              <BookingTimeline
                currentDay={interpolate(frame, [660, 990], [-3, 0], CLAMP)}
                activeBucket="Y"
                soldSeats={soldSeats}
                compact
                boilSeed={boilSeed}
                style={{width: '100%'}}
              />
              <SeatGrid
                mode="buckets"
                orientation="vertical"
                soldSeats={soldSeats}
                activeBucket={soldSeats >= SOLD_SEATS ? null : 'Y'}
                highlightSeat149Progress={soldSeats >= 149 ? Math.max(0.4, flash149) : 0}
                showUnsoldOverlay={soldSeats >= SOLD_SEATS}
                width={420}
                height={720}
                boilSeed={boilSeed}
              />
              <ProfitCounter
                label={`Seat #${soldSeats} Sold`}
                cents={getProfitAtSeatCount(soldSeats)}
                mode="pnl"
                size="lg"
                boilSeed={boilSeed}
                breakEvenFlash={flash149}
                statusOverride={soldSeats === 149 ? 'BREAK-EVEN!' : soldSeats >= SOLD_SEATS ? '8.0% MARGIN' : 'BUCKET Y · $680'}
                sublabel={`Revenue ${formatCents(getRevenueAtSeatCount(soldSeats), {showDecimals: false})}`}
                style={{width: '100%'}}
              />
            </>
          ) : stage === 'compare' ? (
            <ComparisonBars
              compact
              boilSeed={boilSeed}
              barProgress={interpolate(frame, [1002, 1085], [0, 1], {
                ...CLAMP,
                easing: Easing.out(Easing.cubic),
              })}
              deltaBadgeProgress={spring({
                frame: Math.max(0, frame - 1150),
                fps,
                config: {damping: 14, stiffness: 160, mass: 0.8},
              })}
              style={{width: '100%'}}
            />
          ) : (
            <SubscribeOutroCard
              frame={frame}
              startFrame={1290}
              fps={fps}
              boilSeed={boilSeed}
              portrait
            />
          )}
        </div>

        {/* High-contrast hand-boxed paper captions (3-5 words per chunk) */}
        {activeCaption ? (
          <div style={{position: 'absolute', left: 48, right: 48, bottom: 108, display: 'flex', justifyContent: 'center', pointerEvents: 'none'}}>
            <div
              style={{
                backgroundColor: colors.cardBg,
                border: `4px solid ${colors.ink}`,
                borderRadius: 12,
                padding: '16px 26px',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '4px 14px',
                maxWidth: 960,
              }}
            >
              {activeCaption.words.map((w, idx) => (
                <span
                  key={`${activeCaption.startFrame}-${idx}`}
                  style={{
                    fontFamily: fonts.number,
                    fontSize: 48,
                    fontWeight: 700,
                    lineHeight: 1.15,
                    color: colors.ink,
                    backgroundColor: idx === activeCaption.accentWordIndex ? colors.amberHighlight : 'transparent',
                    padding: idx === activeCaption.accentWordIndex ? '0 8px' : '0',
                    borderRadius: 6,
                    ...TABULAR_NUMS,
                  }}
                >
                  {w}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {/* Upbeat sketchbook background groove + key tactile SFX */}
        <Audio
          src={staticFile('drawn-logic/audio/bg_sketch_groove.wav')}
          loop
          volume={(f) => {
            const fadeIn = interpolate(f, [0, 12], [0, 1], CLAMP);
            const fadeOut = interpolate(f, [Math.max(0, durationInFrames - 30), durationInFrames], [1, 0], CLAMP);
            return 0.18 * fadeIn * fadeOut;
          }}
        />
        <SfxCue file="sfx_paper_whoosh.wav" from={0} volume={0.5} />
        <SfxCue file="sfx_pop.wav" from={20} volume={0.45} />
        <SfxCue file="sfx_pop.wav" from={78} volume={0.45} />
        <SfxCue file="sfx_stamp.wav" from={140} volume={0.55} />
        <SfxCue file="sfx_pencil_draw.wav" from={252} volume={0.45} />
        <SfxCue file="sfx_chime.wav" from={294} volume={0.5} />
        <SfxCue file="sfx_alert_red.wav" from={378} volume={0.55} />
        <SfxCue file="sfx_marker_swipe.wav" from={660} volume={0.45} />
        <SfxCue file="sfx_chime.wav" from={906} volume={0.62} />
        <SfxCue file="sfx_paper_whoosh.wav" from={1002} volume={0.48} />
        <SfxCue file="sfx_chime.wav" from={1150} volume={0.58} />
        <SfxCue file="sfx_paper_whoosh.wav" from={1290} volume={0.48} />
        <SfxCue file="sfx_pop.wav" from={1290 + 38} volume={0.5} />
        <SfxCue file="sfx_chime.wav" from={1290 + 42} volume={0.6} />
      </main>
    </AbsoluteFill>
  );
};

export const AirplaneSeatShort: React.FC = () => (
  <ErrorBoundary>
    <AirplaneSeatShortScene />
  </ErrorBoundary>
);
