import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {validateDrawnLogicProps, type DrawnLogicProps} from '../config/drawnLogic';
import {computeDrawnLogicState} from '../lib/drawnLogicAnimation';
import {ErrorBoundary} from '../components/ErrorBoundary';
import {PaperBackground} from '../components/sketch/PaperBackground';
import {SketchHeroCounter} from '../components/sketch/SketchHeroCounter';
import {SketchMoneyFlow} from '../components/sketch/SketchMoneyFlow';
import {SketchStampBadge} from '../components/sketch/SketchStampBadge';

const DrawnLogicScene: React.FC<DrawnLogicProps> = (props) => {
  validateDrawnLogicProps(props);

  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const state = computeDrawnLogicState(frame, fps, props.totalAmountCents);

  return (
    <AbsoluteFill>
      <main
        aria-label="Drawn Logic sketchbook payment math animation"
        style={{position: 'relative', width: '100%', height: '100%'}}
      >
        <PaperBackground />
        <SketchHeroCounter
          eyebrow={props.eyebrow}
          title={props.title}
          currentCents={state.currentCents}
          boilSeed={state.boilSeed}
          eyebrowOpacity={state.eyebrowOpacity}
          eyebrowUnderlineProgress={state.eyebrowUnderlineProgress}
          headlineOpacity={state.headlineOpacity}
          headlineTranslateY={state.headlineTranslateY}
          headlineScale={state.headlineScale}
          heroBoxProgress={state.heroBoxProgress}
          heroCounterOpacity={state.heroCounterOpacity}
          heroCounterY={state.heroCounterY}
          heroHighlightProgress={state.heroHighlightProgress}
          heroCircleProgress={state.heroCircleProgress}
        />
        <SketchMoneyFlow
          nodes={props.nodes}
          feePercentLabel={props.feePercentLabel}
          boilSeed={state.boilSeed}
          opacity={state.diagramOpacity}
          translateY={state.diagramTranslateY}
          card1Progress={state.card1Progress}
          arrow1Progress={state.arrow1Progress}
          coin1Progress={state.coin1Progress}
          coin1Opacity={state.coin1Opacity}
          card2Progress={state.card2Progress}
          card2FillOpacity={state.card2FillOpacity}
          feeMarkProgress={state.feeMarkProgress}
          arrow2Progress={state.arrow2Progress}
          coin2Progress={state.coin2Progress}
          coin2Opacity={state.coin2Opacity}
          card3Progress={state.card3Progress}
          checkmarkProgress={state.checkmarkProgress}
        />
        <SketchStampBadge
          text={props.badgeText}
          boilSeed={state.boilSeed}
          boxProgress={state.badgeBoxProgress}
          highlightProgress={state.badgeHighlightProgress}
          textOpacity={state.badgeTextOpacity}
          scale={state.badgeScale}
        />
        <Audio src={staticFile(props.audioFileName)} volume={1} />
      </main>
    </AbsoluteFill>
  );
};

export const DrawnLogicSketchTest: React.FC<DrawnLogicProps> = (props) => {
  return (
    <ErrorBoundary>
      <DrawnLogicScene {...props} />
    </ErrorBoundary>
  );
};
