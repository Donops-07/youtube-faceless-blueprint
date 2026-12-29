import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {validateMoneyFlowProps, type MoneyFlowProps} from '../config/moneyFlow';
import {computeFrameState, getDiagramGeometry} from '../lib/animation';
import {BlueprintGrid} from '../components/BlueprintGrid';
import {ErrorBoundary} from '../components/ErrorBoundary';
import {HeroCounter} from '../components/HeroCounter';
import {MoneyFlowDiagram} from '../components/MoneyFlowDiagram';
import {SummaryBadge} from '../components/SummaryBadge';

const MoneyFlowScene: React.FC<MoneyFlowProps> = (props) => {
  validateMoneyFlowProps(props);

  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const geometry = useMemo(() => getDiagramGeometry(), []);
  const state = computeFrameState(frame, fps, props.totalAmountCents, geometry);

  return (
    <AbsoluteFill>
      <main
        aria-label="Midnight Blueprint money flow test video"
        style={{position: 'relative', width: '100%', height: '100%'}}
      >
        <BlueprintGrid />
        <HeroCounter
          title={props.title}
          currentCents={state.currentCents}
          headerOpacity={state.headerOpacity}
          headerTranslateY={state.headerTranslateY}
          headerScale={state.headerScale}
          counterOpacity={state.heroCounterOpacity}
          counterScale={state.heroCounterScale}
          counterY={state.heroCounterY}
        />
        <MoneyFlowDiagram
          nodes={props.nodes}
          geometry={geometry}
          opacity={state.diagramOpacity}
          translateY={state.diagramTranslateY}
          lineDrawProgress={state.lineDrawProgress}
          dot={state.dot}
          nodeGlow={state.nodeGlow}
        />
        <SummaryBadge
          text={props.badgeText}
          opacity={state.badgeOpacity}
          scale={state.badgeScale}
          translateY={state.badgeTranslateY}
          pulse={state.badgePulse}
        />
        <Audio src={staticFile(props.audioFileName)} volume={1} />
      </main>
    </AbsoluteFill>
  );
};

export const MoneyFlowTest: React.FC<MoneyFlowProps> = (props) => {
  return (
    <ErrorBoundary>
      <MoneyFlowScene {...props} />
    </ErrorBoundary>
  );
};
