import React from 'react';
import {Composition, Folder} from 'remotion';
import {Episode01} from './channels/opsskill-ai/episodes/ep01/Episode01';
import {
  EP01_DURATION_IN_FRAMES,
  EP01_FPS,
  EP01_HEIGHT,
  EP01_ID,
  EP01_WIDTH,
} from './channels/opsskill-ai/episodes/ep01/timeline';
import {
  DEFAULT_OPSSKILL_STARTER_PROPS,
  OPSSKILL_STARTER_SPEC,
  OpsSkillStarter,
  validateOpsSkillStarterProps,
} from './channels/opsskill-ai/components/OpsSkillStarter';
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

validateVideoSpec(VIDEO_SPEC);
validateMoneyFlowProps(DEFAULT_MONEY_FLOW_PROPS);
validateDrawnLogicVideoSpec(DRAWN_LOGIC_VIDEO_SPEC);
validateDrawnLogicProps(DEFAULT_DRAWN_LOGIC_PROPS);
validateOpsSkillStarterProps(DEFAULT_OPSSKILL_STARTER_PROPS);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Drawn-Logic">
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
          id={EP01_ID}
          component={Episode01}
          durationInFrames={EP01_DURATION_IN_FRAMES}
          fps={EP01_FPS}
          width={EP01_WIDTH}
          height={EP01_HEIGHT}
        />
      </Folder>
    </>
  );
};
