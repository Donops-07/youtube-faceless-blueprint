import {Easing, interpolate, spring} from 'remotion';
import {SKETCH_TIMELINE} from '../config/drawnLogic';

export type BoilSeed = 1 | 2 | 3;

export function getBoilSeed(frame: number): BoilSeed {
  const safeFrame = Math.max(0, Math.floor(frame));
  return (1 + (Math.floor(safeFrame / 5) % 3)) as BoilSeed;
}

export interface DrawnLogicFrameState {
  readonly boilSeed: BoilSeed;

  // Beat 1 — Hero
  readonly eyebrowOpacity: number;
  readonly eyebrowUnderlineProgress: number;
  readonly headlineOpacity: number;
  readonly headlineTranslateY: number;
  readonly headlineScale: number;
  readonly heroBoxProgress: number;
  readonly heroCounterOpacity: number;
  readonly heroCounterY: number;
  readonly currentCents: number;
  readonly heroHighlightProgress: number;
  readonly heroCircleProgress: number;

  // Beat 2 — 3-node payment split
  readonly diagramOpacity: number;
  readonly diagramTranslateY: number;
  readonly card1Progress: number;
  readonly arrow1Progress: number;
  readonly coin1Progress: number;
  readonly coin1Opacity: number;
  readonly card2Progress: number;
  readonly card2FillOpacity: number;
  readonly feeMarkProgress: number;
  readonly arrow2Progress: number;
  readonly coin2Progress: number;
  readonly coin2Opacity: number;
  readonly card3Progress: number;
  readonly checkmarkProgress: number;

  // Beat 3 — Stamp finale
  readonly badgeBoxProgress: number;
  readonly badgeHighlightProgress: number;
  readonly badgeTextOpacity: number;
  readonly badgeScale: number;
}

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

function progressBetween(
  frame: number,
  start: number,
  end: number,
  easing: (input: number) => number = Easing.inOut(Easing.cubic)
): number {
  return interpolate(frame, [start, end], [0, 1], {...CLAMP, easing});
}

function computeCoinOpacity(frame: number, start: number, end: number): number {
  if (frame < start - 2 || frame > end + 3) {
    return 0;
  }
  const fadeIn = interpolate(frame, [start - 2, start + 3], [0, 1], CLAMP);
  const fadeOut = interpolate(frame, [end - 2, end + 3], [1, 0], CLAMP);
  return Math.min(fadeIn, fadeOut);
}

export function computeDrawnLogicState(
  frame: number,
  fps: number,
  totalAmountCents: number
): DrawnLogicFrameState {
  if (!Number.isFinite(frame) || !Number.isFinite(fps) || fps <= 0) {
    throw new Error(`Invalid frame (${String(frame)}) or fps (${String(fps)}) in computeDrawnLogicState.`);
  }

  const boilSeed = getBoilSeed(frame);

  const slideProgress = progressBetween(frame, SKETCH_TIMELINE.slideStart, SKETCH_TIMELINE.slideEnd);

  // Beat 1
  const eyebrowOpacity = progressBetween(
    frame,
    SKETCH_TIMELINE.eyebrowStart,
    SKETCH_TIMELINE.eyebrowStart + 10,
    Easing.out(Easing.cubic)
  );
  const eyebrowUnderlineProgress = progressBetween(
    frame,
    SKETCH_TIMELINE.eyebrowUnderlineStart,
    SKETCH_TIMELINE.eyebrowUnderlineEnd,
    Easing.out(Easing.cubic)
  );

  const headlineEnter = progressBetween(
    frame,
    SKETCH_TIMELINE.headlineStart,
    SKETCH_TIMELINE.headlineEnd,
    Easing.out(Easing.cubic)
  );
  const headlineOpacity = headlineEnter;
  const heroHeadlineY = interpolate(headlineEnter, [0, 1], [24, 0]);
  const headlineTranslateY = interpolate(slideProgress, [0, 1], [heroHeadlineY, -108]);
  const headlineScale = interpolate(slideProgress, [0, 1], [1, 0.84]);

  const heroBoxProgress = progressBetween(
    frame,
    SKETCH_TIMELINE.heroBoxStart,
    SKETCH_TIMELINE.heroBoxEnd,
    Easing.inOut(Easing.cubic)
  );

  const counterProgress = progressBetween(
    frame,
    SKETCH_TIMELINE.counterStart,
    SKETCH_TIMELINE.counterEnd,
    Easing.out(Easing.cubic)
  );
  const currentCents = Math.round(totalAmountCents * counterProgress);

  const heroCounterOpacity =
    progressBetween(frame, SKETCH_TIMELINE.counterStart - 2, SKETCH_TIMELINE.counterStart + 8) *
    interpolate(slideProgress, [0, 0.72], [1, 0], CLAMP);
  const heroCounterY = interpolate(slideProgress, [0, 1], [0, -120]);

  const heroHighlightProgress = progressBetween(
    frame,
    SKETCH_TIMELINE.heroHighlightStart,
    SKETCH_TIMELINE.heroHighlightEnd,
    Easing.out(Easing.cubic)
  );
  const heroCircleProgress = progressBetween(
    frame,
    SKETCH_TIMELINE.heroCircleStart,
    SKETCH_TIMELINE.heroCircleEnd,
    Easing.inOut(Easing.cubic)
  );

  // Beat 2
  const diagramOpacity = interpolate(
    frame,
    [SKETCH_TIMELINE.slideStart + 4, SKETCH_TIMELINE.slideEnd],
    [0, 1],
    {...CLAMP, easing: Easing.out(Easing.cubic)}
  );
  const diagramTranslateY = interpolate(
    frame,
    [SKETCH_TIMELINE.slideStart + 4, SKETCH_TIMELINE.slideEnd],
    [60, 0],
    {...CLAMP, easing: Easing.out(Easing.cubic)}
  );

  const card1Progress = progressBetween(
    frame,
    SKETCH_TIMELINE.card1DrawStart,
    SKETCH_TIMELINE.card1DrawEnd
  );
  const arrow1Progress = progressBetween(
    frame,
    SKETCH_TIMELINE.arrow1DrawStart,
    SKETCH_TIMELINE.arrow1DrawEnd,
    Easing.inOut(Easing.cubic)
  );
  const coin1Progress = progressBetween(
    frame,
    SKETCH_TIMELINE.coin1Start,
    SKETCH_TIMELINE.coin1End,
    Easing.inOut(Easing.cubic)
  );
  const coin1Opacity = computeCoinOpacity(frame, SKETCH_TIMELINE.coin1Start, SKETCH_TIMELINE.coin1End);

  const card2Progress = progressBetween(
    frame,
    SKETCH_TIMELINE.card2DrawStart,
    SKETCH_TIMELINE.card2DrawEnd
  );
  const card2FillOpacity = progressBetween(
    frame,
    SKETCH_TIMELINE.card2DrawStart + 6,
    SKETCH_TIMELINE.card2DrawEnd + 4,
    Easing.out(Easing.cubic)
  );
  const feeMarkProgress = progressBetween(
    frame,
    SKETCH_TIMELINE.feeMarkStart,
    SKETCH_TIMELINE.feeMarkEnd,
    Easing.out(Easing.cubic)
  );

  const arrow2Progress = progressBetween(
    frame,
    SKETCH_TIMELINE.arrow2DrawStart,
    SKETCH_TIMELINE.arrow2DrawEnd,
    Easing.inOut(Easing.cubic)
  );
  const coin2Progress = progressBetween(
    frame,
    SKETCH_TIMELINE.coin2Start,
    SKETCH_TIMELINE.coin2End,
    Easing.inOut(Easing.cubic)
  );
  const coin2Opacity = computeCoinOpacity(frame, SKETCH_TIMELINE.coin2Start, SKETCH_TIMELINE.coin2End);

  const card3Progress = progressBetween(
    frame,
    SKETCH_TIMELINE.card3DrawStart,
    SKETCH_TIMELINE.card3DrawEnd
  );
  const checkmarkProgress = progressBetween(
    frame,
    SKETCH_TIMELINE.checkmarkStart,
    SKETCH_TIMELINE.checkmarkEnd,
    Easing.out(Easing.cubic)
  );

  // Beat 3
  const badgeBoxProgress = progressBetween(
    frame,
    SKETCH_TIMELINE.badgeBoxStart,
    SKETCH_TIMELINE.badgeBoxEnd,
    Easing.inOut(Easing.cubic)
  );
  const badgeHighlightProgress = progressBetween(
    frame,
    SKETCH_TIMELINE.badgeHighlightStart,
    SKETCH_TIMELINE.badgeHighlightEnd,
    Easing.out(Easing.cubic)
  );
  const badgeTextOpacity = progressBetween(
    frame,
    SKETCH_TIMELINE.badgeTextStart,
    SKETCH_TIMELINE.badgeTextEnd,
    Easing.out(Easing.cubic)
  );
  const badgeSpring = spring({
    frame: Math.max(0, frame - SKETCH_TIMELINE.badgeBoxStart),
    fps,
    config: {damping: 15, stiffness: 140, mass: 0.85},
  });
  const badgeScale =
    frame >= SKETCH_TIMELINE.badgeBoxStart
      ? interpolate(badgeSpring, [0, 1], [0.92, 1], CLAMP)
      : 0.92;

  return {
    boilSeed,
    eyebrowOpacity,
    eyebrowUnderlineProgress,
    headlineOpacity,
    headlineTranslateY,
    headlineScale,
    heroBoxProgress,
    heroCounterOpacity,
    heroCounterY,
    currentCents,
    heroHighlightProgress,
    heroCircleProgress,
    diagramOpacity,
    diagramTranslateY,
    card1Progress,
    arrow1Progress,
    coin1Progress,
    coin1Opacity,
    card2Progress,
    card2FillOpacity,
    feeMarkProgress,
    arrow2Progress,
    coin2Progress,
    coin2Opacity,
    card3Progress,
    checkmarkProgress,
    badgeBoxProgress,
    badgeHighlightProgress,
    badgeTextOpacity,
    badgeScale,
  };
}
