import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ErrorBoundary} from '../../../../components/ErrorBoundary';
import {FinalPunchlineOutro} from './components/FinalPunchlineOutro';
import {PaperCanvas} from './components/PaperCanvas';
import {ProRataBucketFlow} from './components/ProRataBucketFlow';
import {Scene01Hook} from './components/Scene01Hook';
import {SongLengthRace} from './components/SongLengthRace';
import {ThousandStreamWall} from './components/ThousandStreamWall';
import {TipJarIllusion} from './components/TipJarIllusion';
import {assertSpotifyMathValid} from './data';
import {SPOTIFY_TIMELINE} from './timeline';

assertSpotifyMathValid();

const BASE_MUSIC_VOL = 0.14; // ~4 dB ducked under deepened Miles narration for punchier clarity
const SWELL_MUSIC_VOL = 0.19; // Subtle warm lift during transitions and outro

const SfxCue: React.FC<{
  readonly file: string;
  readonly atFrame: number;
  readonly volume?: number;
}> = ({file, atFrame, volume = 0.28}) => (
  <Sequence from={Math.max(0, Math.round(atFrame))} durationInFrames={24}>
    <Audio src={staticFile(`drawn-logic/spotify-payout-math/${file}`)} volume={volume} />
  </Sequence>
);

const DynamicPaperChrome: React.FC = () => {
  const frame = useCurrentFrame();
  const {scenes} = SPOTIFY_TIMELINE;
  const all = [
    scenes.scene1Hook,
    scenes.scene2TipJar,
    scenes.scene3SplitBucket,
    scenes.scene4YouVsMarcus,
    scenes.scene5Hijack,
    scenes.scene6SongLength,
    scenes.scene7WallAndLabels,
    scenes.scene8FinalReceipt,
  ];
  let active = scenes.scene1Hook;
  for (const s of all) {
    if (frame >= s.startFrame) {
      active = s;
    }
  }
  return <PaperCanvas sceneBadge={active.label} />;
};

const SpotifyPayoutMathScene: React.FC = () => {
  const {scenes, cues} = SPOTIFY_TIMELINE;
  const {durationInFrames} = useVideoConfig();

  const s1 = scenes.scene1Hook.startFrame;
  const s2 = scenes.scene2TipJar.startFrame;
  const s3 = scenes.scene3SplitBucket.startFrame;
  const s4 = scenes.scene4YouVsMarcus.startFrame;
  const s5 = scenes.scene5Hijack.startFrame;
  const s6 = scenes.scene6SongLength.startFrame;
  const s7 = scenes.scene7WallAndLabels.startFrame;
  const s8 = scenes.scene8FinalReceipt.startFrame;

  const sceneBoundaries = [s2, s3, s4, s5, s6, s7, s8];

  return (
    <AbsoluteFill>
      <main
        aria-label="Drawn Logic: How Your Spotify Subscription Pays Artists You Never Listened To"
        style={{position: 'relative', width: '100%', height: '100%'}}
      >
        <DynamicPaperChrome />

        {/* Scene 1: Progressive Mobile Bank App -> Artist Expectation -> $7.89 Hijack */}
        <Sequence from={s1} durationInFrames={scenes.scene1Hook.durationInFrames}>
          <Scene01Hook
            chargeOffset={cues.s1SpotifyChargeOffset}
            circleOffset={cues.s1BankCircleOffset}
            expectationOffset={cues.s1ExpectationOffset}
            artistsOffset={cues.s1ArtistsOffset}
            listenOffset={cues.s1ListenOffset}
            itDoesNotOffset={cues.s1ItDoesNotOffset}
            superstarOffset={cues.s1SuperstarOffset}
            zeroPlaysOffset={cues.s1ZeroPlaysOffset}
            hereIsProofOffset={cues.s1HereIsProofOffset}
          />
        </Sequence>

        {/* Scene 2: The Tip Jar Illusion */}
        <Sequence from={s2} durationInFrames={scenes.scene2TipJar.durationInFrames}>
          <TipJarIllusion
            userCentricOffset={cues.s2UserCentricOffset}
            redXOffset={cues.s2RedXOffset}
          />
        </Sequence>

        {/* Scene 3: The 70/30 Split & Giant Shared Bucket */}
        <Sequence from={s3} durationInFrames={scenes.scene3SplitBucket.durationInFrames}>
          <ProRataBucketFlow
            mode="split-bucket"
            thirtyPctOffset={cues.s3ThirtyPctOffset}
            seventyPctOffset={cues.s3SeventyPctOffset}
            bypassOffset={cues.s3BypassOffset}
            bucketFillOffset={cues.s3BucketFillOffset}
          />
        </Sequence>

        {/* Scene 4: You vs. Marcus + 100-Dot Streamshare Proof */}
        <Sequence from={s4} durationInFrames={scenes.scene4YouVsMarcus.durationInFrames}>
          <ProRataBucketFlow
            mode="you-vs-marcus"
            potRevealOffset={cues.s4PotOffset}
            youStreamsOffset={cues.s4YouStreamsOffset}
            marcusStreamsOffset={cues.s4MarcusStreamsOffset}
            streamCountOffset={cues.s4TotalCountOffset}
            shareBarOffset={cues.s4ShareBarOffset}
            drainOffset={cues.s4DrainLeftOffset}
            superstarDrainOffset={cues.s4DrainRightOffset}
          />
        </Sequence>

        {/* Scene 5: The $7.89 Hijack + Subtraction Proof */}
        <Sequence from={s5} durationInFrames={scenes.scene5Hijack.durationInFrames}>
          <ProRataBucketFlow
            mode="hijack"
            marcusDeltaOffset={cues.s5MarcusDeltaOffset}
            redArcOffset={cues.s5RedArcOffset}
            ninetyFourOffset={cues.s5NinetyFourOffset}
          />
        </Sequence>

        {/* Scene 6: 60-Minute Scaled Brick Ruler Song-Length Race */}
        <Sequence from={s6} durationInFrames={scenes.scene6SongLength.durationInFrames}>
          <SongLengthRace
            thresholdOffset={cues.s6ThresholdOffset}
            eminemOffset={cues.s6EminemOffset}
            viralOffset={cues.s6ViralOffset}
            badgeOffset={cues.s6BadgeOffset}
          />
        </Sequence>

        {/* Scene 7: The 1,000-Stream Wall & Label Cuts */}
        <Sequence from={s7} durationInFrames={scenes.scene7WallAndLabels.durationInFrames}>
          <ThousandStreamWall
            wallOffset={cues.s7WallOffset}
            friendOffset={cues.s7FriendOffset}
            labelsOffset={cues.s7LabelsOffset}
          />
        </Sequence>

        {/* Scene 8: Final Receipt, Punchline & End Card */}
        <Sequence from={s8} durationInFrames={scenes.scene8FinalReceipt.durationInFrames}>
          <FinalPunchlineOutro
            punchlineOffset={cues.s8PunchlineOffset}
            subsidizeOffset={cues.s8SubsidizeOffset}
            endCardOffset={cues.s8EndCardOffset}
          />
        </Sequence>

        {/* Upbeat 120 BPM Drawn Logic Sketchbook Groove with Remotion-native fades & transition swells */}
        <Audio
          src={staticFile('drawn-logic/spotify-payout-math/bg_sketch_groove.wav')}
          loop
          volume={(f) => {
            const fadeIn = interpolate(f, [0, 18], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const fadeOut = interpolate(
              f,
              [Math.max(0, durationInFrames - 45), durationInFrames],
              [1, 0],
              {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
            );
            const inTransition = sceneBoundaries.some((b) => f >= b - 10 && f <= b + 20);
            const inEndCard = f >= s8 + cues.s8EndCardOffset;
            const target = inEndCard || inTransition ? SWELL_MUSIC_VOL : BASE_MUSIC_VOL;
            const itDoesNotFrame = s1 + cues.s1ItDoesNotOffset;
            const punchDrop = interpolate(
              f,
              [itDoesNotFrame - 6, itDoesNotFrame - 1, itDoesNotFrame + 22, itDoesNotFrame + 34],
              [1, 0.18, 0.18, 1],
              {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
            );
            return target * fadeIn * fadeOut * punchDrop;
          }}
        />

        {/* Deepened, calmed Miles master voiceover */}
        <Audio src={staticFile('drawn-logic/spotify-payout-math/voiceover_clean.wav')} volume={1} />

        {/* === 35+ Tactile Drawn Logic Foley & Math SFX Cues === */}
        {/* Scene 1: tight 5-line hook */}
        <SfxCue file="sfx_bank_ping.wav" atFrame={cues.s1SpotifyChargeOffset} volume={0.34} />
        <SfxCue file="sfx_pencil_draw.wav" atFrame={cues.s1BankCircleOffset} volume={0.28} />
        <SfxCue file="sfx_paper_whoosh.wav" atFrame={cues.s1ExpectationOffset} volume={0.28} />
        <SfxCue file="sfx_pop.wav" atFrame={cues.s1ArtistsOffset} volume={0.26} />
        <SfxCue file="sfx_pop.wav" atFrame={cues.s1ListenOffset} volume={0.26} />
        <SfxCue file="sfx_stamp.wav" atFrame={cues.s1ItDoesNotOffset} volume={0.42} />
        <SfxCue file="sfx_alert_red.wav" atFrame={cues.s1ItDoesNotOffset + 3} volume={0.34} />
        <SfxCue file="sfx_pencil_draw.wav" atFrame={cues.s1SuperstarOffset} volume={0.28} />
        <SfxCue file="sfx_coin_clink.wav" atFrame={cues.s1SuperstarOffset + 10} volume={0.26} />
        <SfxCue file="sfx_stamp.wav" atFrame={cues.s1ZeroPlaysOffset} volume={0.4} />
        <SfxCue file="sfx_alert_red.wav" atFrame={cues.s1ZeroPlaysOffset + 3} volume={0.32} />
        <SfxCue file="sfx_marker_swipe.wav" atFrame={cues.s1HereIsProofOffset} volume={0.28} />

        {/* Scene 2 */}
        <SfxCue file="sfx_paper_whoosh.wav" atFrame={s2} volume={0.3} />
        <SfxCue file="sfx_pencil_draw.wav" atFrame={s2 + 24} volume={0.24} />
        <SfxCue file="sfx_coin_clink.wav" atFrame={s2 + 120} volume={0.24} />
        <SfxCue file="sfx_marker_swipe.wav" atFrame={s2 + cues.s2UserCentricOffset} volume={0.26} />
        <SfxCue file="sfx_stamp.wav" atFrame={s2 + cues.s2RedXOffset} volume={0.4} />
        <SfxCue file="sfx_alert_red.wav" atFrame={s2 + cues.s2RedXOffset + 4} volume={0.32} />

        {/* Scene 3 */}
        <SfxCue file="sfx_paper_whoosh.wav" atFrame={s3} volume={0.3} />
        <SfxCue file="sfx_marker_swipe.wav" atFrame={s3 + cues.s3ThirtyPctOffset} volume={0.26} />
        <SfxCue file="sfx_coin_clink.wav" atFrame={s3 + cues.s3SeventyPctOffset} volume={0.28} />
        <SfxCue file="sfx_stamp.wav" atFrame={s3 + cues.s3BypassOffset} volume={0.32} />
        <SfxCue file="sfx_coin_clink.wav" atFrame={s3 + cues.s3BucketFillOffset} volume={0.28} />
        <SfxCue file="sfx_coin_clink.wav" atFrame={s3 + cues.s3BucketFillOffset + 26} volume={0.24} />

        {/* Scene 4 */}
        <SfxCue file="sfx_paper_whoosh.wav" atFrame={s4} volume={0.3} />
        <SfxCue file="sfx_coin_clink.wav" atFrame={s4 + cues.s4PotOffset} volume={0.28} />
        <SfxCue file="sfx_pop.wav" atFrame={s4 + cues.s4YouStreamsOffset} volume={0.26} />
        <SfxCue file="sfx_pop.wav" atFrame={s4 + cues.s4MarcusStreamsOffset} volume={0.26} />
        <SfxCue file="sfx_marker_swipe.wav" atFrame={s4 + cues.s4TotalCountOffset} volume={0.26} />
        <SfxCue file="sfx_pencil_draw.wav" atFrame={s4 + cues.s4ShareBarOffset} volume={0.26} />
        <SfxCue file="sfx_coin_clink.wav" atFrame={s4 + cues.s4DrainLeftOffset} volume={0.26} />
        <SfxCue file="sfx_coin_clink.wav" atFrame={s4 + cues.s4DrainRightOffset} volume={0.28} />
        <SfxCue file="sfx_chime.wav" atFrame={s4 + cues.s4DrainRightOffset + 6} volume={0.26} />

        {/* Scene 5 */}
        <SfxCue file="sfx_paper_whoosh.wav" atFrame={s5} volume={0.3} />
        <SfxCue file="sfx_pencil_draw.wav" atFrame={s5 + cues.s5MarcusDeltaOffset} volume={0.28} />
        <SfxCue file="sfx_alert_red.wav" atFrame={s5 + cues.s5RedArcOffset} volume={0.36} />
        <SfxCue file="sfx_stamp.wav" atFrame={s5 + cues.s5RedArcOffset + 12} volume={0.34} />
        <SfxCue file="sfx_stamp.wav" atFrame={s5 + cues.s5NinetyFourOffset} volume={0.4} />

        {/* Scene 6 */}
        <SfxCue file="sfx_paper_whoosh.wav" atFrame={s6} volume={0.3} />
        <SfxCue file="sfx_pop.wav" atFrame={s6 + cues.s6ThresholdOffset} volume={0.28} />
        <SfxCue file="sfx_counter_tick.wav" atFrame={s6 + cues.s6EminemOffset + 20} volume={0.24} />
        <SfxCue file="sfx_counter_tick.wav" atFrame={s6 + cues.s6EminemOffset + 65} volume={0.24} />
        <SfxCue file="sfx_counter_tick.wav" atFrame={s6 + cues.s6ViralOffset + 20} volume={0.24} />
        <SfxCue file="sfx_counter_tick.wav" atFrame={s6 + cues.s6ViralOffset + 65} volume={0.24} />
        <SfxCue file="sfx_chime.wav" atFrame={s6 + cues.s6BadgeOffset} volume={0.3} />
        <SfxCue file="sfx_marker_swipe.wav" atFrame={s6 + cues.s6BadgeOffset + 4} volume={0.25} />

        {/* Scene 7 */}
        <SfxCue file="sfx_paper_whoosh.wav" atFrame={s7} volume={0.3} />
        <SfxCue file="sfx_stamp.wav" atFrame={s7 + cues.s7WallOffset} volume={0.32} />
        <SfxCue file="sfx_alert_red.wav" atFrame={s7 + cues.s7FriendOffset} volume={0.3} />
        <SfxCue file="sfx_coin_clink.wav" atFrame={s7 + cues.s7FriendOffset + 32} volume={0.24} />
        <SfxCue file="sfx_pencil_draw.wav" atFrame={s7 + cues.s7LabelsOffset} volume={0.26} />

        {/* Scene 8 */}
        <SfxCue file="sfx_paper_whoosh.wav" atFrame={s8} volume={0.3} />
        <SfxCue file="sfx_chime.wav" atFrame={s8 + 14} volume={0.3} />
        <SfxCue file="sfx_marker_swipe.wav" atFrame={s8 + cues.s8SubsidizeOffset} volume={0.28} />
        <SfxCue file="sfx_chime.wav" atFrame={s8 + cues.s8EndCardOffset} volume={0.32} />
      </main>
    </AbsoluteFill>
  );
};

export const SpotifyPayoutMath: React.FC = () => {
  return (
    <ErrorBoundary>
      <SpotifyPayoutMathScene />
    </ErrorBoundary>
  );
};
