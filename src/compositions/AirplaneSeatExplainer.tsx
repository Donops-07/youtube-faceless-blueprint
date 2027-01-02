import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {BookingTimeline} from '../components/BookingTimeline';
import {BreakEvenBars} from '../components/BreakEvenBars';
import {CruisingJetSimulation} from '../components/CabinPassengerSimulation';
import {ComparisonBars} from '../components/ComparisonBars';
import {ErrorBoundary} from '../components/ErrorBoundary';
import {FlightReceipt} from '../components/FlightReceipt';
import {KeywordArtifactPop} from '../components/KeywordArtifactPop';
import {KineticQuote} from '../components/KineticQuote';
import {ProfitCounter} from '../components/ProfitCounter';
import {SeatGrid} from '../components/SeatGrid';
import {SketchHook} from '../components/SketchHook';
import {SpoilageDilutionFlow} from '../components/SpoilageDilutionFlow';
import {SubscribeOutroCard} from '../components/SubscribeOutroCard';
import {PaperBackground} from '../components/sketch/PaperBackground';
import {SfxCue} from '../components/sketch/SfxCue';
import {SketchCard} from '../components/sketch/SketchCard';
import {SketchText} from '../components/sketch/SketchText';
import {CLAMP, DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {EXPLAINER_TIMELINE, TRANSCRIPT} from '../data/airplaneTimeline';
import {
  AVG_COST_PER_SEAT_CENTS,
  FIXED_COST_CENTS,
  SOLD_SEATS,
  UNSOLD_SEATS,
  formatCents,
  getBucketForSeatIndex,
  getProfitAtSeatCount,
  getRevenueAtSeatCount,
  type FareBucketCode,
} from '../data/flightMath';
import {drawProgress} from '../lib/drawEngine';
import {getBoilSeed} from '../lib/drawnLogicAnimation';

function getActInfo(frame: number): {
  readonly act: 1 | 2 | 3 | 4;
  readonly tag: string;
  readonly startFrame: number;
} {
  const {acts} = EXPLAINER_TIMELINE;
  if (frame < acts.act2.startFrame) {
    return {act: 1, tag: 'Act 1 · The $540 Paradox', startFrame: acts.act1.startFrame};
  }
  if (frame < acts.act3.startFrame) {
    return {act: 2, tag: 'Act 2 · The $32,400 Wall', startFrame: acts.act2.startFrame};
  }
  if (frame < acts.act4.startFrame) {
    return {act: 3, tag: 'Act 3 · Seat-Map Math', startFrame: acts.act3.startFrame};
  }
  return {act: 4, tag: 'Act 4 · The Revenue Twist', startFrame: acts.act4.startFrame};
}

function computeAct3BookingState(frame: number): {
  readonly soldSeats: number;
  readonly soldSeatsExact: number;
  readonly currentDay: number;
  readonly activeBucket: FareBucketCode | null;
  readonly isDramaticPause143: boolean;
  readonly isBreakEvenFlash: number;
  readonly showUnsoldOverlay: boolean;
} {
  const {cues} = EXPLAINER_TIMELINE;

  if (frame < cues.bucketQStart) {
    return {
      soldSeats: 0,
      soldSeatsExact: 0,
      currentDay: -90,
      activeBucket: 'Q',
      isDramaticPause143: false,
      isBreakEvenFlash: 0,
      showUnsoldOverlay: false,
    };
  }
  if (frame < cues.bucketKStart) {
    const t = interpolate(frame, [cues.bucketQStart, cues.bucketQLock], [0, 1], {
      ...CLAMP,
      easing: Easing.out(Easing.cubic),
    });
    const exact = t * 45;
    return {
      soldSeats: Math.round(exact),
      soldSeatsExact: exact,
      currentDay: interpolate(frame, [cues.bucketQStart, cues.bucketKStart], [-90, -45], CLAMP),
      activeBucket: 'Q',
      isDramaticPause143: false,
      isBreakEvenFlash: 0,
      showUnsoldOverlay: false,
    };
  }
  if (frame < cues.bucketMStart) {
    const t = interpolate(frame, [cues.bucketKStart, cues.bucketMStart - 30], [0, 1], {
      ...CLAMP,
      easing: Easing.out(Easing.cubic),
    });
    const exact = 45 + t * 50;
    return {
      soldSeats: Math.round(exact),
      soldSeatsExact: exact,
      currentDay: interpolate(frame, [cues.bucketKStart, cues.bucketMStart], [-45, -21], CLAMP),
      activeBucket: 'K',
      isDramaticPause143: false,
      isBreakEvenFlash: 0,
      showUnsoldOverlay: false,
    };
  }
  if (frame < cues.bucketBStart) {
    const t = interpolate(frame, [cues.bucketMStart, cues.bucketBStart - 30], [0, 1], {
      ...CLAMP,
      easing: Easing.out(Easing.cubic),
    });
    const exact = 95 + t * 30;
    return {
      soldSeats: Math.round(exact),
      soldSeatsExact: exact,
      currentDay: interpolate(frame, [cues.bucketMStart, cues.bucketBStart], [-21, -10], CLAMP),
      activeBucket: 'M',
      isDramaticPause143: false,
      isBreakEvenFlash: 0,
      showUnsoldOverlay: false,
    };
  }
  if (frame < cues.pause143Start) {
    const t = interpolate(frame, [cues.bucketBStart, cues.pause143Start - 15], [0, 1], {
      ...CLAMP,
      easing: Easing.out(Easing.cubic),
    });
    const exact = 125 + t * 18;
    return {
      soldSeats: Math.round(exact),
      soldSeatsExact: exact,
      currentDay: interpolate(frame, [cues.bucketBStart, cues.pause143Start], [-10, -3], CLAMP),
      activeBucket: 'B',
      isDramaticPause143: false,
      isBreakEvenFlash: 0,
      showUnsoldOverlay: false,
    };
  }
  if (frame < cues.bucketYStart) {
    return {
      soldSeats: 143,
      soldSeatsExact: 143,
      currentDay: -3,
      activeBucket: 'B',
      isDramaticPause143: true,
      isBreakEvenFlash: 0,
      showUnsoldOverlay: false,
    };
  }

  let soldSeats = 143;
  let soldSeatsExact = 143;
  if (frame < cues.seat148Frame) {
    const step = interpolate(frame, [cues.bucketYStart, cues.seat148Frame], [0, 5], CLAMP);
    soldSeats = Math.min(148, 143 + Math.min(5, Math.floor(step) + (step > 0.2 ? 1 : 0)));
    soldSeatsExact = Math.min(148, 143 + step);
  } else if (frame < cues.seat149Frame) {
    soldSeats = 148;
    soldSeatsExact = 148;
  } else if (frame < cues.seat153Frame) {
    const afterFlip = interpolate(frame, [cues.seat149Frame, cues.seat153Frame - 18], [0, 4], CLAMP);
    soldSeats = Math.min(SOLD_SEATS, 149 + Math.floor(afterFlip));
    soldSeatsExact = Math.min(SOLD_SEATS, 149 + afterFlip);
  } else {
    soldSeats = SOLD_SEATS;
    soldSeatsExact = SOLD_SEATS;
  }

  const breakEvenFlash =
    frame >= cues.seat149Frame && frame < cues.seat149Frame + 55
      ? interpolate(frame, [cues.seat149Frame, cues.seat149Frame + 14, cues.seat149Frame + 55], [0, 1, 0.35], CLAMP)
      : frame >= cues.seat149Frame
        ? 0.25
        : 0;

  return {
    soldSeats,
    soldSeatsExact,
    currentDay: interpolate(frame, [cues.bucketYStart, cues.seat153Frame], [-3, 0], CLAMP),
    activeBucket: soldSeats >= SOLD_SEATS ? null : getBucketForSeatIndex(Math.min(SOLD_SEATS, soldSeats + 1)),
    isDramaticPause143: false,
    isBreakEvenFlash: breakEvenFlash,
    showUnsoldOverlay: frame >= cues.seat153Frame,
  };
}

const AirplaneSeatExplainerScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const {acts, cues} = EXPLAINER_TIMELINE;
  const actInfo = getActInfo(frame);
  const boilSeed = getBoilSeed(frame);
  const overallProgress = frame / Math.max(1, durationInFrames - 1);

  return (
    <AbsoluteFill>
      <main
        aria-label="Drawn Logic: Why Two Identical Airplane Seats Cost $140 and $680"
        style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden'}}
      >
        {actInfo.act === 1 ? (
          <PaperBackground boilSeed={boilSeed} />
        ) : (
          <PaperBackground
            showBrandLogo
            actTag={actInfo.tag}
            actTagDrawProgress={drawProgress(frame, actInfo.startFrame, 18)}
            episodeLabel="Drawn Logic · 180-Seat Math"
            progress={overallProgress}
            boilSeed={boilSeed}
            footerLabel="Illustrative 180-seat model"
          />
        )}

        {/* ==================== ACT 1: HIGH-RETENTION PAPER SKETCH HOOK ==================== */}
        {actInfo.act === 1 ? (
          <SketchHook frame={frame} fps={fps} boilSeed={boilSeed} cues={cues} />
        ) : null}

        {/* ==================== ACT 2: FIXED COST WALL & TWO ENEMIES ==================== */}
        {actInfo.act === 2 ? (
          <div style={{position: 'absolute', inset: '90px 84px 72px 84px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 26}}>
            {frame < cues.receiptStart ? (
              <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24}}>
                <div style={{textAlign: 'center'}}>
                  <SketchText
                    progress={drawProgress(frame, acts.act2.startFrame, 18)}
                    style={{fontFamily: fonts.hand, fontSize: 26, letterSpacing: '0.08em', color: colors.inkMuted}}
                  >
                    SINGLE-AISLE NARROWBODY · 30 ROWS × 6 SEATS
                  </SketchText>
                  <SketchText
                    as="h2"
                    progress={drawProgress(frame, acts.act2.startFrame + 4, 20)}
                    style={{margin: '6px 0 0', fontFamily: fonts.headline, fontSize: 78, fontWeight: 700, color: colors.ink}}
                  >
                    Imagine Running One <span style={{color: colors.skyPen, fontFamily: fonts.number, fontSize: 64}}>180-Seat</span> Flight Yourself
                  </SketchText>
                </div>
                {frame < acts.act2.startFrame + 136 ? (
                  <CruisingJetSimulation frame={Math.max(0, frame - acts.act2.startFrame)} boilSeed={boilSeed} />
                ) : (
                  <SeatGrid
                    mode="wireframe"
                    soldSeats={0}
                    orientation="horizontal"
                    width={1500}
                    height={460}
                    boilSeed={boilSeed}
                    drawProgress={drawProgress(frame, acts.act2.startFrame + 136, 26)}
                  />
                )}
              </div>
            ) : frame < cues.flatStressStart ? (
              <div style={{display: 'grid', gridTemplateColumns: '1.15fr 0.85fr', gap: 40, alignItems: 'center'}}>
                <FlightReceipt
                  revealCount={interpolate(frame, [cues.receiptStart, cues.receiptTotal - 10], [0.5, 5], CLAMP)}
                  showTotal={frame >= cues.receiptStart + 45}
                  showPerSeat={frame >= cues.avg180Start}
                  drawProgress={drawProgress(frame, cues.receiptStart, 22)}
                  totalProgress={drawProgress(frame, cues.receiptStart + 45, 16)}
                  perSeatProgress={drawProgress(frame, cues.avg180Start, 16)}
                  boilSeed={boilSeed}
                />

                <div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
                  <ProfitCounter
                    label="Fixed Cost Before Takeoff"
                    cents={FIXED_COST_CENTS}
                    mode="red"
                    showSign={false}
                    size="lg"
                    boilSeed={boilSeed}
                    drawProgress={drawProgress(frame, cues.receiptStart + 6, 22)}
                    statusOverride="DUE REGARDLESS"
                    sublabel="Locked in before passenger #1 boards"
                  />

                  <ProfitCounter
                    label="Break-Even Per Seat (180)"
                    cents={AVG_COST_PER_SEAT_CENTS}
                    mode="gold"
                    showSign={false}
                    size="lg"
                    boilSeed={boilSeed}
                    drawProgress={drawProgress(frame, cues.avg180Start, 22)}
                    statusOverride="$32,400 ÷ 180"
                    sublabel="Every $140 seat sits $40 below avg cost"
                  />
                </div>
              </div>
            ) : frame < cues.spoilageStart ? (
              <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18}}>
                <div style={{textAlign: 'center'}}>
                  <SketchText
                    progress={drawProgress(frame, cues.flatStressStart, 18)}
                    style={{fontFamily: fonts.hand, fontSize: 24, letterSpacing: '0.1em', color: colors.red}}
                  >
                    FLAT-PRICE STRESS TEST
                  </SketchText>
                  <SketchText
                    as="h2"
                    progress={drawProgress(frame, cues.flatStressStart + 4, 20)}
                    style={{margin: '4px 0 0', fontFamily: fonts.headline, fontSize: 72, fontWeight: 700, color: colors.ink}}
                  >
                    Why Charging Everyone <span style={{color: colors.skyPen, fontFamily: fonts.number, fontSize: 58}}>$140</span> Loses Money
                  </SketchText>
                </div>

                <BreakEvenBars
                  mode="flat-stress"
                  width={1540}
                  height={560}
                  boilSeed={boilSeed}
                  drawProgress={drawProgress(frame, cues.flatStressStart, 24)}
                  show180Bar={interpolate(frame, [cues.flat180Bar - 20, cues.flat180Bar + 25], [0, 1], {
                    ...CLAMP,
                    easing: Easing.out(Easing.cubic),
                  })}
                  show153Bar={interpolate(frame, [cues.flat153Bar - 15, cues.flat153Bar + 30], [0, 1], {
                    ...CLAMP,
                    easing: Easing.out(Easing.cubic),
                  })}
                  showBreakEven211={interpolate(frame, [cues.breakEven211Bar - 10, cues.breakEven211Bar + 30], [0, 1], {
                    ...CLAMP,
                    easing: Easing.out(Easing.cubic),
                  })}
                />
              </div>
            ) : (
              <div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
                <div style={{textAlign: 'center'}}>
                  <SketchText
                    progress={drawProgress(frame, cues.spoilageStart, 18)}
                    style={{fontFamily: fonts.hand, fontSize: 24, letterSpacing: '0.1em', color: colors.orangePen}}
                  >
                    THE PRICING DILEMMA
                  </SketchText>
                  <SketchText
                    as="h2"
                    progress={drawProgress(frame, cues.spoilageStart + 4, 20)}
                    style={{margin: '4px 0 0', fontFamily: fonts.headline, fontSize: 72, fontWeight: 700, color: colors.ink}}
                  >
                    Two Opposite Enemies Every Flight Must Balance
                  </SketchText>
                </div>

                <SpoilageDilutionFlow
                  activeFocus={frame >= cues.bothTrapsStart ? 'both' : frame >= cues.dilutionStart ? 'dilution' : 'spoilage'}
                  leftDrawProgress={drawProgress(frame, cues.spoilageStart, 24)}
                  rightDrawProgress={drawProgress(frame, cues.dilutionStart, 24)}
                  boilSeed={boilSeed}
                />
              </div>
            )}
          </div>
        ) : null}

        {/* ==================== ACT 3: BUCKETS Q -> K -> M -> B -> Y ==================== */}
        {actInfo.act === 3 ? (
          (() => {
            const bk = computeAct3BookingState(frame);
            const cumRev = getRevenueAtSeatCount(bk.soldSeats);
            const pnl = getProfitAtSeatCount(bk.soldSeats);
            const statusOverride = bk.isDramaticPause143
              ? 'STILL UNDERWATER!'
              : bk.soldSeats === 148
                ? '5 Y SEATS IN'
                : bk.soldSeats === 149
                  ? 'EXACT BREAK-EVEN!'
                  : bk.soldSeats >= SOLD_SEATS
                    ? 'MARGIN ~8.0%'
                    : undefined;
            const boardDrawP = drawProgress(frame, acts.act3.startFrame + 6, 22);

            return (
              <div style={{position: 'absolute', inset: '82px 76px 66px 76px', display: 'flex', flexDirection: 'column', gap: 18}}>
                <BookingTimeline
                  currentDay={bk.currentDay}
                  activeBucket={bk.activeBucket}
                  soldSeats={bk.soldSeats}
                  boilSeed={boilSeed}
                  drawProgress={drawProgress(frame, acts.act3.startFrame, 24)}
                />

                <div style={{flex: 1, display: 'grid', gridTemplateColumns: '1.22fr 0.78fr', gap: 26, alignItems: 'stretch'}}>
                  <SketchCard
                    id="act3-seat-board"
                    width={1060}
                    height={690}
                    responsive
                    borderRadius={8}
                    backgroundColor={colors.cardBg}
                    strokeColor={bk.isDramaticPause143 ? colors.red : bk.soldSeats >= 149 ? colors.green : colors.ink}
                    strokeWidth={3.2}
                    roughness={1.0}
                    progress={boardDrawP}
                    boilSeed={boilSeed}
                    style={{display: 'flex', flexDirection: 'column'}}
                    contentStyle={{
                      flex: 1,
                      padding: '18px 22px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    {(contentP) => (
                      <>
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                          <SketchText
                            as="span"
                            progress={contentP}
                            style={{fontFamily: fonts.hand, fontSize: 26, color: colors.ink, ...TABULAR_NUMS}}
                          >
                            SEATS SOLD: <span style={{color: colors.skyPen, fontFamily: fonts.number, fontWeight: 700}}>{bk.soldSeats}</span> / 180
                          </SketchText>
                          {bk.showUnsoldOverlay ? (
                            <span
                              style={{
                                fontFamily: fonts.hand,
                                fontSize: 22,
                                color: colors.red,
                                backgroundColor: colors.redTint,
                                border: `2px solid ${colors.red}`,
                                borderRadius: 6,
                                padding: '2px 12px',
                                ...TABULAR_NUMS,
                              }}
                            >
                              {UNSOLD_SEATS} EMPTY SEATS SPOILED ($0)
                            </span>
                          ) : bk.isDramaticPause143 ? (
                            <span
                              style={{
                                fontFamily: fonts.hand,
                                fontSize: 22,
                                color: colors.red,
                                backgroundColor: colors.redTint,
                                border: `2px solid ${colors.red}`,
                                borderRadius: 6,
                                padding: '2px 12px',
                              }}
                            >
                              79% FULL · STILL -$3,970
                            </span>
                          ) : (
                            <SketchText
                              as="span"
                              progress={contentP}
                              style={{fontFamily: fonts.number, fontSize: 20, fontWeight: 700, color: colors.ink, ...TABULAR_NUMS}}
                            >
                              REV: {formatCents(cumRev, {showDecimals: false})}
                            </SketchText>
                          )}
                        </div>

                        <SeatGrid
                          mode="buckets"
                          soldSeats={bk.soldSeatsExact}
                          activeBucket={bk.activeBucket}
                          highlightSeat149Progress={bk.soldSeats >= 149 ? Math.max(0.4, bk.isBreakEvenFlash) : 0}
                          showUnsoldOverlay={bk.showUnsoldOverlay}
                          orientation="horizontal"
                          width={960}
                          height={318}
                          boilSeed={boilSeed}
                          drawProgress={drawProgress(frame, acts.act3.startFrame + 8, 26)}
                          style={{margin: '0 auto'}}
                        />

                        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16}}>
                          <ProfitCounter
                            label="Flight P&L vs $32,400"
                            cents={pnl}
                            mode="pnl"
                            size="md"
                            boilSeed={boilSeed}
                            drawProgress={drawProgress(frame, acts.act3.startFrame + 14, 22)}
                            breakEvenFlash={bk.isBreakEvenFlash}
                            {...(statusOverride ? {statusOverride} : {})}
                            sublabel={`Rev ${formatCents(cumRev, {showDecimals: false})} − Cost $32,400`}
                          />
                          <ProfitCounter
                            label="Cumulative Revenue"
                            cents={cumRev}
                            mode="gold"
                            showSign={false}
                            size="md"
                            boilSeed={boilSeed}
                            drawProgress={drawProgress(frame, acts.act3.startFrame + 14, 22)}
                            statusOverride={bk.activeBucket ? `BUCKET ${bk.activeBucket}` : 'CLOSED'}
                            sublabel={
                              bk.soldSeats >= SOLD_SEATS
                                ? 'Final: 153 sold, 27 empty (8.0% margin)'
                                : 'Target break-even: Seat #149'
                            }
                          />
                        </div>
                      </>
                    )}
                  </SketchCard>

                  <SketchCard
                    id="act3-bars-board"
                    width={680}
                    height={690}
                    responsive
                    borderRadius={8}
                    backgroundColor={colors.cardBg}
                    strokeColor={colors.ink}
                    strokeWidth={3.2}
                    roughness={1.0}
                    progress={boardDrawP}
                    boilSeed={boilSeed}
                    style={{display: 'flex', flexDirection: 'column'}}
                    contentStyle={{
                      flex: 1,
                      padding: '12px 10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {() => (
                      <BreakEvenBars
                        mode="bucket-stack"
                        soldSeats={bk.soldSeats}
                        width={660}
                        height={600}
                        boilSeed={boilSeed}
                        drawProgress={drawProgress(frame, acts.act3.startFrame + 10, 24)}
                      />
                    )}
                  </SketchCard>
                </div>
              </div>
            );
          })()
        ) : null}

        {/* ==================== ACT 4: SHOCK REVEAL, RULE & BNPL TEASER ==================== */}
        {actInfo.act === 4 ? (
          <div style={{position: 'absolute', inset: '90px 84px 72px 84px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30}}>
            {frame < cues.payoffStart ? (
              <ComparisonBars
                drawProgress={drawProgress(frame, cues.comparisonStart, 22)}
                barProgress={interpolate(frame, [cues.comparisonStart, cues.comparisonStart + 65], [0, 1], {
                  ...CLAMP,
                  easing: Easing.out(Easing.cubic),
                })}
                deltaBadgeProgress={drawProgress(frame, cues.delta500Frame, 16)}
                boilSeed={boilSeed}
                style={{width: '100%', maxWidth: 1480}}
              />
            ) : frame < cues.teaserStart ? (
              <KineticQuote
                variant="takeaway"
                kicker="The Seat-Map Rule"
                headline="14A isn't kindness. 14B isn't random greed."
                revealText="Base + Margin = Flight Flies"
                drawProgress={drawProgress(frame, cues.payoffStart, 20)}
                revealProgress={interpolate(frame, [cues.payoffStart + 18, cues.payoffStart + 46], [0, 1], {
                  ...CLAMP,
                  easing: Easing.out(Easing.cubic),
                })}
                subtext="Early Bucket Q flyers cover fixed base costs so the plane can fly. Late Bucket Y flyers absorb empty-seat risk and push it green."
                boilSeed={boilSeed}
                style={{width: '100%', maxWidth: 1440}}
              />
            ) : frame < cues.subscribeStart ? (
              <KineticQuote
                variant="teaser"
                kicker="Up Next · Invisible Pricing"
                headline="When Buy Now, Pay Later Charges..."
                revealText='"0% Interest" BNPL'
                drawProgress={drawProgress(frame, cues.teaserStart, 20)}
                revealProgress={interpolate(frame, [cues.teaserStart + 8, cues.teaserStart + 32], [0, 1], {
                  ...CLAMP,
                  easing: Easing.out(Easing.cubic),
                })}
                subtext="The exact same quiet margin game running right behind your checkout screen."
                boilSeed={boilSeed}
                style={{width: '100%', maxWidth: 1440}}
              />
            ) : (
              <SubscribeOutroCard
                frame={frame}
                startFrame={cues.subscribeStart}
                fps={fps}
                boilSeed={boilSeed}
              />
            )}
          </div>
        ) : null}

        {/* Keyword-synced bottom-left sketchbook artifact badges (safe margin, zero chart overlap) */}
        <KeywordArtifactPop
          frame={frame}
          triggerFrame={cues.receiptStart + 90}
          fps={fps}
          icon="fuel"
          label="SUNK COST"
          subtitle="Paid even if plane flies empty"
          accentColor={colors.red}
          bgTint="#FEF2F2"
        />
        <KeywordArtifactPop
          frame={frame}
          triggerFrame={cues.avg180Start}
          fps={fps}
          icon="calculator"
          label="$32,400 ÷ 180"
          subtitle="$180 average break-even per seat"
          accentColor={colors.orangePen}
          bgTint="#FEF3C7"
        />
        <KeywordArtifactPop
          frame={frame}
          triggerFrame={cues.spoilageStart + 65}
          fps={fps}
          icon="hourglass"
          label="SPOILAGE = $0"
          subtitle="Empty seat expires at pushback"
          accentColor={colors.red}
          bgTint="#FEF2F2"
        />
        <KeywordArtifactPop
          frame={frame}
          triggerFrame={cues.dilutionStart + 45}
          fps={fps}
          icon="leak"
          label="DILUTION: -$540"
          subtitle="Cheap fare cannibalizes full fare"
          accentColor={colors.orangePen}
          bgTint="#FEF3C7"
        />
        <KeywordArtifactPop
          frame={frame}
          triggerFrame={cues.bucketQLock}
          fps={fps}
          icon="padlock"
          label="BUCKET Q LOCKED"
          subtitle="45 promo seats hit the cap"
          accentColor={colors.red}
          bgTint="#FEF2F2"
        />
        <KeywordArtifactPop
          frame={frame}
          triggerFrame={cues.pause143Start + 60}
          fps={fps}
          icon="warning"
          label="79% FULL · STILL RED"
          subtitle="143 sold seats ≠ profit yet"
          accentColor={colors.red}
          bgTint="#FEF2F2"
        />
        <KeywordArtifactPop
          frame={frame}
          triggerFrame={cues.seat149Frame}
          fps={fps}
          icon="star"
          label="SEAT #149 FLIP!"
          subtitle="First dollar of pure profit (+$110)"
          accentColor={colors.green}
          bgTint="#ECFDF5"
        />
        <KeywordArtifactPop
          frame={frame}
          triggerFrame={cues.teaserStart + 18}
          fps={fps}
          icon="checkout"
          label="0% APR CHECKOUT?"
          subtitle="Next Drawn Logic breakdown"
          accentColor={colors.skyPen}
          bgTint="#E0F2FE"
        />

        {TRANSCRIPT.hasAudio && TRANSCRIPT.audioFile !== null ? (
          <Audio
            src={staticFile(TRANSCRIPT.audioFile)}
            volume={(f) => {
              const fadeIn = interpolate(f, [0, 8], [0, 1], CLAMP);
              const fadeOut = interpolate(
                f,
                [Math.max(0, acts.act4.endFrame - 24), acts.act4.endFrame],
                [1, 0],
                CLAMP
              );
              return fadeIn * fadeOut;
            }}
          />
        ) : null}

        {/* Lively Drawn-Logic background groove ducked smoothly under Miles voiceover */}
        <Audio
          src={staticFile('drawn-logic/audio/bg_sketch_groove.wav')}
          loop
          volume={(f) => {
            const fadeIn = interpolate(f, [0, 12], [0, 1], CLAMP);
            const fadeOut = interpolate(
              f,
              [Math.max(0, acts.act4.endFrame - 36), acts.act4.endFrame],
              [1, 0],
              CLAMP
            );
            const act2Dip = interpolate(f, [acts.act2.startFrame - 10, acts.act2.startFrame + 10], [0.15, 0.11], CLAMP);
            const act4Lift = interpolate(f, [acts.act4.startFrame - 10, acts.act4.startFrame + 12], [0, 0.03], CLAMP);
            const bed = f < acts.act4.startFrame - 10 ? act2Dip : 0.11 + act4Lift;
            return bed * fadeIn * fadeOut;
          }}
        />

        {/* Act 1 tactile sketchbook SFX cues */}
        <SfxCue file="sfx_paper_whoosh.wav" from={cues.beat1Start} volume={0.42} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.beat1Start + 2} volume={0.30} />
        <SfxCue file="sfx_pop.wav" from={cues.seat14BPricePop} volume={0.48} />
        <SfxCue file="sfx_pop.wav" from={cues.seat14APricePop} volume={0.48} />
        <SfxCue file="sfx_alert_red.wav" from={cues.seat14APricePop + 6} volume={0.34} />
        <SfxCue file="sfx_marker_swipe.wav" from={cues.sameTagFrame} volume={0.40} />
        <SfxCue file="sfx_paper_whoosh.wav" from={cues.beat2Start} volume={0.42} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.theyreNotStampFrame - 6} volume={0.46} />
        <SfxCue file="sfx_stamp.wav" from={cues.theyreNotStampFrame} volume={0.52} />
        <SfxCue file="sfx_paper_whoosh.wav" from={cues.beat3Start} volume={0.42} />
        <SfxCue file="sfx_alert_red.wav" from={cues.losingMoneyStampFrame} volume={0.52} />
        <SfxCue file="sfx_stamp.wav" from={cues.losingMoneyStampFrame + 2} volume={0.50} />

        {/* Acts 2-4 transitions, pencil draw-ons, and math milestones */}
        <SfxCue file="sfx_paper_whoosh.wav" from={acts.act2.startFrame} volume={0.4} />
        <SfxCue file="sfx_pencil_draw.wav" from={acts.act2.startFrame + 2} volume={0.28} />
        <SfxCue file="sfx_paper_whoosh.wav" from={acts.act2.startFrame + 136} volume={0.38} />
        <SfxCue file="sfx_pencil_draw.wav" from={acts.act2.startFrame + 136} volume={0.26} />
        <SfxCue file="sfx_paper_whoosh.wav" from={cues.receiptStart} volume={0.38} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.receiptStart + 2} volume={0.30} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.receiptStart + 90} volume={0.30} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.avg180Start} volume={0.30} />
        <SfxCue file="sfx_paper_whoosh.wav" from={cues.flatStressStart} volume={0.38} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.flatStressStart + 2} volume={0.28} />
        <SfxCue file="sfx_alert_red.wav" from={cues.flat180Bar} volume={0.42} />
        <SfxCue file="sfx_alert_red.wav" from={cues.flat153Bar} volume={0.44} />
        <SfxCue file="sfx_paper_whoosh.wav" from={cues.spoilageStart} volume={0.38} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.spoilageStart + 2} volume={0.28} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.dilutionStart + 2} volume={0.28} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.spoilageStart + 65} volume={0.30} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.dilutionStart + 45} volume={0.30} />
        <SfxCue file="sfx_paper_whoosh.wav" from={acts.act3.startFrame} volume={0.4} />
        <SfxCue file="sfx_pencil_draw.wav" from={acts.act3.startFrame + 4} volume={0.30} />
        <SfxCue file="sfx_marker_swipe.wav" from={cues.bucketQStart} volume={0.38} />
        <SfxCue file="sfx_stamp.wav" from={cues.bucketQLock} volume={0.42} />
        <SfxCue file="sfx_marker_swipe.wav" from={cues.bucketKStart} volume={0.38} />
        <SfxCue file="sfx_marker_swipe.wav" from={cues.bucketMStart} volume={0.38} />
        <SfxCue file="sfx_marker_swipe.wav" from={cues.bucketBStart} volume={0.38} />
        <SfxCue file="sfx_alert_red.wav" from={cues.pause143Start} volume={0.48} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.pause143Start + 60} volume={0.30} />
        <SfxCue file="sfx_marker_swipe.wav" from={cues.bucketYStart} volume={0.4} />
        <SfxCue file="sfx_chime.wav" from={cues.seat149Frame} volume={0.52} />
        <SfxCue file="sfx_paper_whoosh.wav" from={acts.act4.startFrame} volume={0.4} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.comparisonStart + 2} volume={0.28} />
        <SfxCue file="sfx_chime.wav" from={cues.delta500Frame} volume={0.5} />
        <SfxCue file="sfx_stamp.wav" from={cues.payoffStart} volume={0.44} />
        <SfxCue file="sfx_pencil_draw.wav" from={cues.teaserStart + 18} volume={0.30} />

        {/* Subscribe outro click & ringing bell cues */}
        <SfxCue file="sfx_paper_whoosh.wav" from={cues.subscribeStart} volume={0.42} />
        <SfxCue file="sfx_pop.wav" from={cues.subscribeStart + 38} volume={0.48} />
        <SfxCue file="sfx_chime.wav" from={cues.subscribeStart + 42} volume={0.54} />
      </main>
    </AbsoluteFill>
  );
};

export const AirplaneSeatExplainer: React.FC = () => (
  <ErrorBoundary>
    <AirplaneSeatExplainerScene />
  </ErrorBoundary>
);
