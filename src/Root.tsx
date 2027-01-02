import React from 'react';
import {Composition, Folder} from 'remotion';
import {
  DEFAULT_DRAWN_LOGIC_CHANNEL_INTRO_PROPS,
  DRAWN_LOGIC_CHANNEL_INTRO_SPEC,
  DrawnLogicChannelIntroComposition,
  validateDrawnLogicChannelIntroProps,
} from './channels/drawn-logic/components/DrawnLogicChannelIntro';
import {
  DEFAULT_DRAWN_LOGIC_SUBSCRIBE_OUTRO_PROPS,
  DRAWN_LOGIC_SUBSCRIBE_OUTRO_SPEC,
  DrawnLogicSubscribeOutroComposition,
  validateDrawnLogicSubscribeOutroProps,
} from './channels/drawn-logic/components/DrawnLogicSubscribeOutro';
import {Episode01} from './channels/opsskill-ai/episodes/ep01/Episode01';
import {Short01RhythmGraph} from './channels/opsskill-ai/episodes/ep01/shorts/Short01RhythmGraph';
import {Short02AntiSlopFix} from './channels/opsskill-ai/episodes/ep01/shorts/Short02AntiSlopFix';
import {
  SHORT01_ID,
  SHORT01_TIMELINE,
  SHORT02_ID,
  SHORT02_TIMELINE,
  SHORTS_FPS,
  SHORTS_HEIGHT,
  SHORTS_WIDTH,
} from './channels/opsskill-ai/episodes/ep01/shorts/shortsTimeline';
import {
  EP01_DURATION_IN_FRAMES,
  EP01_FPS,
  EP01_HEIGHT,
  EP01_ID,
  EP01_WIDTH,
} from './channels/opsskill-ai/episodes/ep01/timeline';
import {
  ChannelIntroComposition,
  DEFAULT_CHANNEL_INTRO_PROPS,
  OPSSKILL_CHANNEL_INTRO_SPEC,
  validateChannelIntroProps,
} from './channels/opsskill-ai/components/ChannelIntro';
import {
  DEFAULT_OPSSKILL_STARTER_PROPS,
  OPSSKILL_STARTER_SPEC,
  OpsSkillStarter,
  validateOpsSkillStarterProps,
} from './channels/opsskill-ai/components/OpsSkillStarter';
import {
  DEFAULT_SUBSCRIBE_OUTRO_PROPS,
  OPSSKILL_SUBSCRIBE_OUTRO_SPEC,
  SubscribeOutroComposition,
  validateSubscribeOutroProps,
} from './channels/opsskill-ai/components/SubscribeOutro';
import {
  DEFAULT_DRAWN_LOGIC_PROPS,
  DRAWN_LOGIC_VIDEO_SPEC,
  validateDrawnLogicProps,
  validateDrawnLogicVideoSpec,
} from './config/drawnLogic';
import {
  DEFAULT_MONEY_FLOW_PROPS,
  VIDEO_SPEC,
  validateMoneyFlowProps,
  validateVideoSpec,
} from './config/moneyFlow';
import {DrawnLogicSketchTest} from './compositions/DrawnLogicSketchTest';
import {MoneyFlowTest} from './compositions/MoneyFlowTest';
import {AirplaneSeatExplainer} from './compositions/AirplaneSeatExplainer';
import {AirplaneSeatShort} from './compositions/AirplaneSeatShort';
import {
  EXPLAINER_DURATION_IN_FRAMES,
  EXPLAINER_FPS,
  EXPLAINER_HEIGHT,
  EXPLAINER_WIDTH,
} from './data/airplaneTimeline';
import {
  SHORT_DURATION_IN_FRAMES,
  SHORT_FPS,
  SHORT_HEIGHT,
  SHORT_WIDTH,
  assertShortShowdownMathValid,
} from './data/airplaneShortTimeline';
import {assertFlightMathValid} from './data/flightMath';
import {SpotifyPayoutMath} from './channels/drawn-logic/episodes/spotify-payout-math/SpotifyPayoutMath';
import {assertSpotifyMathValid} from './channels/drawn-logic/episodes/spotify-payout-math/data';
import {
  SPOTIFY_COMPOSITION_ID,
  SPOTIFY_DURATION_IN_FRAMES,
  SPOTIFY_FPS,
  SPOTIFY_HEIGHT,
  SPOTIFY_WIDTH,
} from './channels/drawn-logic/episodes/spotify-payout-math/timeline';

validateVideoSpec(VIDEO_SPEC);
validateMoneyFlowProps(DEFAULT_MONEY_FLOW_PROPS);
validateDrawnLogicVideoSpec(DRAWN_LOGIC_VIDEO_SPEC);
validateDrawnLogicProps(DEFAULT_DRAWN_LOGIC_PROPS);
validateDrawnLogicChannelIntroProps(DEFAULT_DRAWN_LOGIC_CHANNEL_INTRO_PROPS);
validateDrawnLogicSubscribeOutroProps(DEFAULT_DRAWN_LOGIC_SUBSCRIBE_OUTRO_PROPS);
validateOpsSkillStarterProps(DEFAULT_OPSSKILL_STARTER_PROPS);
validateChannelIntroProps(DEFAULT_CHANNEL_INTRO_PROPS);
validateSubscribeOutroProps(DEFAULT_SUBSCRIBE_OUTRO_PROPS);
assertFlightMathValid();
assertShortShowdownMathValid();
assertSpotifyMathValid();

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Drawn-Logic">
        <Composition
          id={SPOTIFY_COMPOSITION_ID}
          component={SpotifyPayoutMath}
          durationInFrames={SPOTIFY_DURATION_IN_FRAMES}
          fps={SPOTIFY_FPS}
          width={SPOTIFY_WIDTH}
          height={SPOTIFY_HEIGHT}
        />
        <Composition
          id="AirplaneSeatExplainer"
          component={AirplaneSeatExplainer}
          durationInFrames={EXPLAINER_DURATION_IN_FRAMES}
          fps={EXPLAINER_FPS}
          width={EXPLAINER_WIDTH}
          height={EXPLAINER_HEIGHT}
        />
        <Composition
          id="AirplaneSeatShort"
          component={AirplaneSeatShort}
          durationInFrames={SHORT_DURATION_IN_FRAMES}
          fps={SHORT_FPS}
          width={SHORT_WIDTH}
          height={SHORT_HEIGHT}
          defaultProps={{showSafeZones: false}}
        />
        <Composition
          id={VIDEO_SPEC.id}
          component={MoneyFlowTest}
          durationInFrames={VIDEO_SPEC.durationInFrames}
          fps={VIDEO_SPEC.fps}
          width={VIDEO_SPEC.width}
          height={VIDEO_SPEC.height}
          defaultProps={DEFAULT_MONEY_FLOW_PROPS}
        />
        <Composition
          id={DRAWN_LOGIC_VIDEO_SPEC.id}
          component={DrawnLogicSketchTest}
          durationInFrames={DRAWN_LOGIC_VIDEO_SPEC.durationInFrames}
          fps={DRAWN_LOGIC_VIDEO_SPEC.fps}
          width={DRAWN_LOGIC_VIDEO_SPEC.width}
          height={DRAWN_LOGIC_VIDEO_SPEC.height}
          defaultProps={DEFAULT_DRAWN_LOGIC_PROPS}
        />
        <Composition
          id={DRAWN_LOGIC_CHANNEL_INTRO_SPEC.id}
          component={DrawnLogicChannelIntroComposition}
          durationInFrames={DRAWN_LOGIC_CHANNEL_INTRO_SPEC.durationInFrames}
          fps={DRAWN_LOGIC_CHANNEL_INTRO_SPEC.fps}
          width={DRAWN_LOGIC_CHANNEL_INTRO_SPEC.width}
          height={DRAWN_LOGIC_CHANNEL_INTRO_SPEC.height}
          defaultProps={DEFAULT_DRAWN_LOGIC_CHANNEL_INTRO_PROPS}
        />
        <Composition
          id={DRAWN_LOGIC_SUBSCRIBE_OUTRO_SPEC.id}
          component={DrawnLogicSubscribeOutroComposition}
          durationInFrames={DRAWN_LOGIC_SUBSCRIBE_OUTRO_SPEC.durationInFrames}
          fps={DRAWN_LOGIC_SUBSCRIBE_OUTRO_SPEC.fps}
          width={DRAWN_LOGIC_SUBSCRIBE_OUTRO_SPEC.width}
          height={DRAWN_LOGIC_SUBSCRIBE_OUTRO_SPEC.height}
          defaultProps={DEFAULT_DRAWN_LOGIC_SUBSCRIBE_OUTRO_PROPS}
        />
      </Folder>
      <Folder name="OpsSkill-AI">
        <Composition
          id={OPSSKILL_STARTER_SPEC.id}
          component={OpsSkillStarter}
          durationInFrames={OPSSKILL_STARTER_SPEC.durationInFrames}
          fps={OPSSKILL_STARTER_SPEC.fps}
          width={OPSSKILL_STARTER_SPEC.width}
          height={OPSSKILL_STARTER_SPEC.height}
          defaultProps={DEFAULT_OPSSKILL_STARTER_PROPS}
        />
        <Composition
          id={OPSSKILL_CHANNEL_INTRO_SPEC.id}
          component={ChannelIntroComposition}
          durationInFrames={OPSSKILL_CHANNEL_INTRO_SPEC.durationInFrames}
          fps={OPSSKILL_CHANNEL_INTRO_SPEC.fps}
          width={OPSSKILL_CHANNEL_INTRO_SPEC.width}
          height={OPSSKILL_CHANNEL_INTRO_SPEC.height}
          defaultProps={DEFAULT_CHANNEL_INTRO_PROPS}
        />
        <Composition
          id={OPSSKILL_SUBSCRIBE_OUTRO_SPEC.id}
          component={SubscribeOutroComposition}
          durationInFrames={OPSSKILL_SUBSCRIBE_OUTRO_SPEC.durationInFrames}
          fps={OPSSKILL_SUBSCRIBE_OUTRO_SPEC.fps}
          width={OPSSKILL_SUBSCRIBE_OUTRO_SPEC.width}
          height={OPSSKILL_SUBSCRIBE_OUTRO_SPEC.height}
          defaultProps={DEFAULT_SUBSCRIBE_OUTRO_PROPS}
        />
        <Composition
          id={EP01_ID}
          component={Episode01}
          durationInFrames={EP01_DURATION_IN_FRAMES}
          fps={EP01_FPS}
          width={EP01_WIDTH}
          height={EP01_HEIGHT}
        />
        <Folder name="Shorts">
          <Composition
            id={SHORT01_ID}
            component={Short01RhythmGraph}
            durationInFrames={SHORT01_TIMELINE.totalDurationInFrames}
            fps={SHORTS_FPS}
            width={SHORTS_WIDTH}
            height={SHORTS_HEIGHT}
            defaultProps={{hasMusic: false}}
          />
          <Composition
            id={SHORT02_ID}
            component={Short02AntiSlopFix}
            durationInFrames={SHORT02_TIMELINE.totalDurationInFrames}
            fps={SHORTS_FPS}
            width={SHORTS_WIDTH}
            height={SHORTS_HEIGHT}
            defaultProps={{hasMusic: false}}
          />
        </Folder>
      </Folder>
    </>
  );
};
