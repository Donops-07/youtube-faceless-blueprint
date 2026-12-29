import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useVideoConfig} from 'remotion';
import {ErrorBoundary} from '../../../../components/ErrorBoundary';
import {Beat1Hook} from '../../components/Beat1Hook';
import {Beat2RealInputs} from '../../components/Beat2RealInputs';
import {Beat3FiveGiveaways} from '../../components/Beat3FiveGiveaways';
import {Beat4ThreeStepFilter} from '../../components/Beat4ThreeStepFilter';
import {Beat5VerdictEndCard} from '../../components/Beat5VerdictEndCard';
import {BlueprintBackground} from '../../components/BlueprintBackground';
import {EP01_FPS, EP01_TIMELINE} from './timeline';

const SFX_VOLUME = 0.22; // Crisp audible UI cues
const AMBIENT_BED_VOLUME = 0.28; // ~ -25 dBFS RMS under -11 dBFS speech (clearly audible on laptop speakers)

const SfxCue: React.FC<{
  readonly file: string;
  readonly atFrame: number;
  readonly volume?: number;
}> = ({file, atFrame, volume = SFX_VOLUME}) => (
  <Sequence from={Math.max(0, Math.round(atFrame))} durationInFrames={18}>
    <Audio src={staticFile(`opsskill-ai/ep01/${file}`)} volume={volume} />
  </Sequence>
);

const Episode01Scene: React.FC = () => {
  const {beats, cues} = EP01_TIMELINE;
  const {durationInFrames} = useVideoConfig();

  const b3Start = beats.beat3FiveGiveaways.startFrame;
  const b4Start = beats.beat4ThreeStepFilter.startFrame;
  const b5Start = beats.beat5VerdictEndCard.startFrame;

  return (
    <AbsoluteFill>
      <main
        aria-label="OpsSkill AI Episode 1: Why everyone can spot your AI emails and essays"
        style={{position: 'relative', width: '100%', height: '100%'}}
      >
        <BlueprintBackground />

        <Sequence from={beats.beat1Hook.startFrame} durationInFrames={beats.beat1Hook.durationInFrames}>
          <Beat1Hook
            stampOffsetFrame={cues.b1StampOffsetFrame}
            modelsOffsetFrame={cues.b1ModelsOffsetFrame}
            habitsOffsetFrame={cues.b1HabitsOffsetFrame}
            overviewOffsetFrame={cues.b1OverviewOffsetFrame}
            threeStepOffsetFrame={cues.b1ThreeStepOffsetFrame}
          />
        </Sequence>

        <Sequence
          from={beats.beat2RealInputs.startFrame}
          durationInFrames={beats.beat2RealInputs.durationInFrames}
        >
          <Beat2RealInputs
            ex1OffsetFrame={cues.b2Ex1OffsetFrame}
            ex2OffsetFrame={cues.b2Ex2OffsetFrame}
            ex3OffsetFrame={cues.b2Ex3OffsetFrame}
            summaryOffsetFrame={cues.b2SummaryOffsetFrame}
          />
        </Sequence>

        <Sequence
          from={beats.beat3FiveGiveaways.startFrame}
          durationInFrames={beats.beat3FiveGiveaways.durationInFrames}
        >
          <Beat3FiveGiveaways
            tell1OffsetFrame={cues.b3Tell1OffsetFrame}
            tell2OffsetFrame={cues.b3Tell2OffsetFrame}
            tell2AiBarsOffsetFrame={cues.b3Tell2AiBarsOffsetFrame}
            tell2HumanBarsOffsetFrame={cues.b3Tell2HumanBarsOffsetFrame}
            tell3OffsetFrame={cues.b3Tell3OffsetFrame}
            tell4OffsetFrame={cues.b3Tell4OffsetFrame}
            tell5OffsetFrame={cues.b3Tell5OffsetFrame}
            failOffsetFrame={cues.b3FailOffsetFrame}
          />
        </Sequence>

        <Sequence
          from={beats.beat4ThreeStepFilter.startFrame}
          durationInFrames={beats.beat4ThreeStepFilter.durationInFrames}
        >
          <Beat4ThreeStepFilter
            step1OffsetFrame={cues.b4Step1OffsetFrame}
            step2OffsetFrame={cues.b4Step2OffsetFrame}
            step2RuleOffsets={[
              cues.b4Step2Rule1OffsetFrame,
              cues.b4Step2Rule2OffsetFrame,
              cues.b4Step2Rule3OffsetFrame,
              cues.b4Step2Rule4OffsetFrame,
            ]}
            diff1OffsetFrame={cues.b4Diff1OffsetFrame}
            diff1AfterOffsetFrame={cues.b4Diff1AfterOffsetFrame}
            diff1CheckOffsetFrame={cues.b4Diff1CheckOffsetFrame}
            diff2OffsetFrame={cues.b4Diff2OffsetFrame}
            diff2AfterOffsetFrame={cues.b4Diff2AfterOffsetFrame}
            step3OffsetFrame={cues.b4Step3OffsetFrame}
            step3TickOffsets={[
              cues.b4Step3Tick1OffsetFrame,
              cues.b4Step3Tick2OffsetFrame,
              cues.b4Step3Tick3OffsetFrame,
            ]}
          />
        </Sequence>

        <Sequence
          from={beats.beat5VerdictEndCard.startFrame}
          durationInFrames={beats.beat5VerdictEndCard.durationInFrames}
        >
          <Beat5VerdictEndCard
            row2OffsetFrame={cues.b5Row2OffsetFrame}
            row3OffsetFrame={cues.b5Row3OffsetFrame}
            blueprintOffsetFrame={cues.b5BlueprintOffsetFrame}
            nextVidOffsetFrame={cues.b5NextVidOffsetFrame}
            subscribeOffsetFrame={cues.b5SubscribeOffsetFrame}
          />
        </Sequence>

        {/* Audible, seamless dark-tech chord/groove background loop (Dm9-Bbmaj7-Fmaj7-C6) */}
        <Audio
          src={staticFile('opsskill-ai/ep01/bg_ambient_loop.wav')}
          loop
          volume={(f) => {
            const fadeIn = interpolate(f, [0, 18], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const fadeOut = interpolate(
              f,
              [Math.max(0, durationInFrames - 50), durationInFrames],
              [1, 0],
              {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
            );
            return AMBIENT_BED_VOLUME * fadeIn * fadeOut;
          }}
        />

        {/* Speech-leveled cleaned master voiceover (zero timestamp drift) */}
        <Audio src={staticFile('opsskill-ai/ep01/voiceover_leveled.wav')} volume={1} />

        {/* Synced Hook SFX */}
        <SfxCue file="sfx_scan.wav" atFrame={0.3 * EP01_FPS} volume={0.2} />
        <SfxCue file="sfx_flag.wav" atFrame={27} volume={0.18} />
        <SfxCue file="sfx_flag.wav" atFrame={57} volume={0.18} />
        <SfxCue file="sfx_flag.wav" atFrame={87} volume={0.19} />
        <SfxCue file="sfx_flag.wav" atFrame={108} volume={0.2} />
        <SfxCue file="sfx_stamp.wav" atFrame={cues.b1StampOffsetFrame} volume={0.26} />
        <SfxCue file="sfx_whoosh.wav" atFrame={cues.b1ModelsOffsetFrame} volume={0.2} />
        <SfxCue file="sfx_pop.wav" atFrame={336} volume={0.18} />
        <SfxCue file="sfx_pop.wav" atFrame={366} volume={0.18} />
        <SfxCue file="sfx_pop.wav" atFrame={396} volume={0.18} />
        <SfxCue file="sfx_flag.wav" atFrame={cues.b1HabitsOffsetFrame} volume={0.2} />
        <SfxCue file="sfx_chime.wav" atFrame={cues.b1ThreeStepOffsetFrame} volume={0.2} />

        {/* Beats 2–5 transition & keyword artifact SFX */}
        <SfxCue file="sfx_whoosh.wav" atFrame={beats.beat2RealInputs.startFrame} volume={0.18} />
        <SfxCue file="sfx_whoosh.wav" atFrame={b3Start} volume={0.18} />
        <SfxCue file="sfx_flag.wav" atFrame={b3Start + cues.b3Tell1OffsetFrame} volume={0.17} />
        <SfxCue file="sfx_flag.wav" atFrame={b3Start + cues.b3Tell2OffsetFrame} volume={0.17} />
        <SfxCue file="sfx_flag.wav" atFrame={b3Start + cues.b3Tell3OffsetFrame} volume={0.17} />
        <SfxCue file="sfx_flag.wav" atFrame={b3Start + cues.b3Tell4OffsetFrame} volume={0.17} />
        <SfxCue file="sfx_flag.wav" atFrame={b3Start + cues.b3Tell5OffsetFrame} volume={0.17} />
        <SfxCue file="sfx_stamp.wav" atFrame={b3Start + cues.b3FailOffsetFrame + 115} volume={0.22} />
        <SfxCue file="sfx_whoosh.wav" atFrame={b4Start} volume={0.18} />
        <SfxCue file="sfx_chime.wav" atFrame={b4Start + cues.b4Diff1CheckOffsetFrame} volume={0.2} />
        <SfxCue file="sfx_chime.wav" atFrame={b5Start + cues.b5Row3OffsetFrame} volume={0.2} />
        <SfxCue file="sfx_chime.wav" atFrame={b5Start + cues.b5BlueprintOffsetFrame} volume={0.2} />
        <SfxCue file="sfx_whoosh.wav" atFrame={b5Start + cues.b5SubscribeOffsetFrame} volume={0.2} />
        <SfxCue file="sfx_pop.wav" atFrame={b5Start + cues.b5SubscribeOffsetFrame + 63} volume={0.26} />
      </main>
    </AbsoluteFill>
  );
};

export const Episode01: React.FC = () => {
  return (
    <ErrorBoundary>
      <Episode01Scene />
    </ErrorBoundary>
  );
};
