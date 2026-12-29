import React, {useMemo} from 'react';
import type {DrawnLogicNodeSpec} from '../../config/drawnLogic';
import {SKETCH_THEME} from '../../config/sketchTheme';
import {formatUsdFromCents} from '../../lib/animation';
import type {BoilSeed} from '../../lib/drawnLogicAnimation';
import {
  buildBoilVariants,
  buildCurvedArrowData,
  buildRoughCoinPaths,
  buildRoughLinePaths,
  buildRoughRectPaths,
  evolveRoughStroke,
  sampleSpinePoint,
  type CurvedArrowVariant,
  type SketchPathEntry,
} from '../../lib/roughPaths';
import {SKETCH_FONTS} from '../../lib/sketchFonts';
import {SketchAnnotation} from './SketchAnnotation';

interface SketchMoneyFlowProps {
  readonly nodes: readonly [DrawnLogicNodeSpec, DrawnLogicNodeSpec, DrawnLogicNodeSpec];
  readonly feePercentLabel: string;
  readonly boilSeed: BoilSeed;
  readonly opacity: number;
  readonly translateY: number;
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
}

interface CardBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

function getCardBoxes(): readonly [CardBox, CardBox, CardBox] {
  const {horizontalPadding, cardWidth, cardHeight, cardGap, diagramTopY, width} = SKETCH_THEME.layout;
  const computed = horizontalPadding * 2 + cardWidth * 3 + cardGap * 2;
  if (computed !== width) {
    throw new Error(`Sketch card layout mismatch: expected ${width}px, got ${computed}px.`);
  }
  const x0 = horizontalPadding;
  const x1 = x0 + cardWidth + cardGap;
  const x2 = x1 + cardWidth + cardGap;
  return [
    {x: x0, y: diagramTopY, width: cardWidth, height: cardHeight},
    {x: x1, y: diagramTopY, width: cardWidth, height: cardHeight},
    {x: x2, y: diagramTopY, width: cardWidth, height: cardHeight},
  ];
}

function renderEvolvedPaths(paths: readonly SketchPathEntry[], progress: number): React.ReactNode {
  if (progress <= 0.001) {
    return null;
  }
  return paths.map((entry) => {
    const evolved = evolveRoughStroke(entry.d, progress);
    if (!evolved.visible) {
      return null;
    }
    return (
      <path
        key={entry.key}
        d={entry.d}
        fill={entry.fill === 'none' ? 'none' : entry.fill}
        stroke={entry.stroke === 'none' ? 'none' : entry.stroke}
        strokeWidth={entry.strokeWidth}
        strokeDasharray={evolved.strokeDasharray}
        strokeDashoffset={evolved.strokeDashoffset}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  });
}

export const SketchMoneyFlow: React.FC<SketchMoneyFlowProps> = ({
  nodes,
  feePercentLabel,
  boilSeed,
  opacity,
  translateY,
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
}) => {
  const {width, height} = SKETCH_THEME.layout;
  const boxes = useMemo(() => getCardBoxes(), []);

  // Precompute all 3 boil variants once per composition mount
  const sketchCache = useMemo(() => {
    const [b0, b1, b2] = boxes;

    const card1 = buildBoilVariants((seed) =>
      buildRoughRectPaths({
        id: 'card-1',
        x: b0.x,
        y: b0.y,
        width: b0.width,
        height: b0.height,
        stroke: SKETCH_THEME.colors.ink,
        strokeWidth: 3.6,
        seed,
      })
    );

    const card2 = buildBoilVariants((seed) =>
      buildRoughRectPaths({
        id: 'card-2',
        x: b1.x,
        y: b1.y,
        width: b1.width,
        height: b1.height,
        stroke: SKETCH_THEME.colors.red,
        strokeWidth: 3.8,
        hachureFillColor: SKETCH_THEME.colors.redTint,
        seed,
      })
    );

    const card3 = buildBoilVariants((seed) =>
      buildRoughRectPaths({
        id: 'card-3',
        x: b2.x,
        y: b2.y,
        width: b2.width,
        height: b2.height,
        stroke: SKETCH_THEME.colors.green,
        strokeWidth: 3.8,
        seed,
      })
    );

    // Curved Arrow 1: gentle upward arch from Card 1 right edge to Card 2 left edge
    const a1StartX = b0.x + b0.width + 8;
    const a1EndX = b1.x - 8;
    const a1MidX = (a1StartX + a1EndX) / 2;
    const a1Y = b0.y + 122;
    const a1CtrlY = a1Y - 72;
    const arrow1SpineD = `M ${a1StartX} ${a1Y} Q ${a1MidX} ${a1CtrlY} ${a1EndX} ${a1Y}`;
    const arrow1Angle = Math.atan2(a1Y - a1CtrlY, a1EndX - a1MidX);

    const arrow1: Record<BoilSeed, CurvedArrowVariant> = buildBoilVariants((seed) =>
      buildCurvedArrowData({
        id: 'arrow-1',
        spineD: arrow1SpineD,
        tipX: a1EndX,
        tipY: a1Y,
        angleRad: arrow1Angle,
        stroke: SKETCH_THEME.colors.ink,
        strokeWidth: 3.6,
        seed,
      })
    );

    // Curved Arrow 2: complementary smooth downward arch from Card 2 right edge to Card 3 left edge
    const a2StartX = b1.x + b1.width + 8;
    const a2EndX = b2.x - 8;
    const a2MidX = (a2StartX + a2EndX) / 2;
    const a2Y = b1.y + 148;
    const a2CtrlY = a2Y + 72;
    const arrow2SpineD = `M ${a2StartX} ${a2Y} Q ${a2MidX} ${a2CtrlY} ${a2EndX} ${a2Y}`;
    const arrow2Angle = Math.atan2(a2Y - a2CtrlY, a2EndX - a2MidX);

    const arrow2: Record<BoilSeed, CurvedArrowVariant> = buildBoilVariants((seed) =>
      buildCurvedArrowData({
        id: 'arrow-2',
        spineD: arrow2SpineD,
        tipX: a2EndX,
        tipY: a2Y,
        angleRad: arrow2Angle,
        stroke: SKETCH_THEME.colors.ink,
        strokeWidth: 3.6,
        seed,
      })
    );

    const coin = buildBoilVariants((seed) =>
      buildRoughCoinPaths({
        id: 'travel-coin',
        radius: 17,
        fillColor: SKETCH_THEME.colors.amber,
        strokeColor: SKETCH_THEME.colors.ink,
        seed,
      })
    );

    // Quick red marker underline stroke emphasizing 2.9% cleanly beneath the digits
    const feeSlash = buildBoilVariants((seed) =>
      buildRoughLinePaths({
        id: 'fee-slash',
        x1: b1.x + 124,
        y1: b1.y + 247,
        x2: b1.x + 210,
        y2: b1.y + 244,
        stroke: SKETCH_THEME.colors.red,
        strokeWidth: 3.4,
        roughness: 1.2,
        bowing: 0.9,
        seed,
      })
    );

    return {card1, card2, card3, arrow1, arrow2, coin, feeSlash};
  }, [boxes]);

  if (opacity <= 0.001) {
    return null;
  }

  const arrow1Cur = sketchCache.arrow1[boilSeed];
  const arrow2Cur = sketchCache.arrow2[boilSeed];
  const arrow1HeadProgress = Math.max(0, Math.min(1, (arrow1Progress - 0.7) / 0.3));
  const arrow2HeadProgress = Math.max(0, Math.min(1, (arrow2Progress - 0.7) / 0.3));

  const coin1Pos = sampleSpinePoint(arrow1Cur.spineD, arrow1Cur.spineLength, coin1Progress);
  const coin2Pos = sampleSpinePoint(arrow2Cur.spineD, arrow2Cur.spineLength, coin2Progress);

  const cardProgressByIndex: readonly [number, number, number] = [
    card1Progress,
    card2Progress,
    card3Progress,
  ];

  const card2Box = boxes[1];
  const card3Box = boxes[2];

  return (
    <section
      aria-label="Hand-drawn three-node payment split diagram"
      style={{
        position: 'absolute',
        inset: 0,
        opacity,
        transform: `translateY(${translateY}px)`,
        pointerEvents: 'none',
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Hand-sketched payment cards connected by curved ink arrows and traveling dollar coin"
        style={{position: 'absolute', inset: 0}}
      >
        {/* Card 2 red hachure fill tint underneath text */}
        {card2FillOpacity > 0.001 ? (
          <g opacity={card2FillOpacity}>
            {sketchCache.card2[boilSeed].fillPaths.map((entry) => (
              <path
                key={entry.key}
                d={entry.d}
                fill="none"
                stroke={entry.stroke}
                strokeWidth={entry.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>
        ) : null}

        {/* Rough card borders drawn via evolvePath */}
        {renderEvolvedPaths(sketchCache.card1[boilSeed].strokePaths, card1Progress)}
        {renderEvolvedPaths(sketchCache.card2[boilSeed].strokePaths, card2Progress)}
        {renderEvolvedPaths(sketchCache.card3[boilSeed].strokePaths, card3Progress)}

        {/* Curved ink arrow 1 + arrowhead */}
        {renderEvolvedPaths(arrow1Cur.shaftPaths, arrow1Progress)}
        {renderEvolvedPaths(arrow1Cur.headPaths, arrow1HeadProgress)}

        {/* Curved ink arrow 2 + arrowhead */}
        {renderEvolvedPaths(arrow2Cur.shaftPaths, arrow2Progress)}
        {renderEvolvedPaths(arrow2Cur.headPaths, arrow2HeadProgress)}

        {/* Red marker circle + underline accent emphasizing "2.9%" on Card 2 */}
        <SketchAnnotation
          id="fee-percent-circle"
          variant="circle"
          x={card2Box.x + 109}
          y={card2Box.y + 203}
          width={116}
          height={48}
          color={SKETCH_THEME.colors.red}
          progress={feeMarkProgress}
          boilSeed={boilSeed}
          strokeWidth={3.2}
        />
        {renderEvolvedPaths(
          sketchCache.feeSlash[boilSeed],
          Math.max(0, Math.min(1, (feeMarkProgress - 0.45) / 0.55))
        )}

        {/* Forest green checkmark sketching inside Card 3 top-right corner */}
        <SketchAnnotation
          id="merchant-checkmark"
          variant="checkmark"
          x={card3Box.x + card3Box.width - 78}
          y={card3Box.y + 24}
          width={52}
          height={52}
          color={SKETCH_THEME.colors.green}
          progress={checkmarkProgress}
          boilSeed={boilSeed}
          strokeWidth={5.5}
        />

        {/* Animated hand-sketched coin riding Curved Arrow 1 */}
        {coin1Opacity > 0.01 ? (
          <g transform={`translate(${coin1Pos.x}, ${coin1Pos.y})`} opacity={coin1Opacity}>
            {sketchCache.coin[boilSeed].map((entry) => (
              <path
                key={`${entry.key}-c1`}
                d={entry.d}
                fill={entry.fill === 'none' ? 'none' : entry.fill}
                stroke={entry.stroke === 'none' ? 'none' : entry.stroke}
                strokeWidth={entry.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            <text
              x={0}
              y={7}
              textAnchor="middle"
              fontFamily={SKETCH_FONTS.number}
              fontSize={20}
              fontWeight={700}
              fill={SKETCH_THEME.colors.ink}
            >
              $
            </text>
          </g>
        ) : null}

        {/* Animated hand-sketched coin riding Curved Arrow 2 */}
        {coin2Opacity > 0.01 ? (
          <g transform={`translate(${coin2Pos.x}, ${coin2Pos.y})`} opacity={coin2Opacity}>
            {sketchCache.coin[boilSeed].map((entry) => (
              <path
                key={`${entry.key}-c2`}
                d={entry.d}
                fill={entry.fill === 'none' ? 'none' : entry.fill}
                stroke={entry.stroke === 'none' ? 'none' : entry.stroke}
                strokeWidth={entry.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            <text
              x={0}
              y={7}
              textAnchor="middle"
              fontFamily={SKETCH_FONTS.number}
              fontSize={20}
              fontWeight={700}
              fill={SKETCH_THEME.colors.ink}
            >
              $
            </text>
          </g>
        ) : null}
      </svg>

      {/* Semantic card text layer strictly above rough SVG fills */}
      <ol
        style={{
          listStyle: 'none',
          margin: 0,
          padding: 0,
          position: 'absolute',
          inset: 0,
        }}
      >
        {nodes.map((node, idx) => {
          const box = boxes[idx];
          const progress = cardProgressByIndex[idx];
          if (!box || progress === undefined) {
            throw new Error(`Missing box or progress for DrawnLogic node index ${idx} (${node.id}).`);
          }
          const textOpacity = Math.max(0, Math.min(1, (progress - 0.15) / 0.55));
          const accentColor =
            node.kind === 'fee'
              ? SKETCH_THEME.colors.red
              : node.kind === 'destination'
                ? SKETCH_THEME.colors.green
                : SKETCH_THEME.colors.ink;

          const amountDisplay =
            node.kind === 'fee'
              ? `${formatUsdFromCents(node.amountCents)} FEE`
              : formatUsdFromCents(node.amountCents);

          return (
            <li
              key={node.id}
              aria-label={`${node.title} ${amountDisplay}`}
              style={{
                position: 'absolute',
                left: box.x,
                top: box.y,
                width: box.width,
                height: box.height,
                boxSizing: 'border-box',
                padding: '26px 32px 24px 32px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                opacity: textOpacity,
              }}
            >
              <div>
                <span
                  style={{
                    display: 'block',
                    fontFamily: SKETCH_FONTS.hand,
                    fontSize: 22,
                    letterSpacing: '0.12em',
                    color: SKETCH_THEME.colors.inkMuted,
                    textTransform: 'uppercase',
                  }}
                >
                  {node.stepLabel}
                </span>
                <h2
                  style={{
                    margin: '6px 0 0 0',
                    fontFamily: SKETCH_FONTS.hand,
                    fontSize: 40,
                    fontWeight: 400,
                    letterSpacing: '0.03em',
                    color: SKETCH_THEME.colors.ink,
                    lineHeight: 1.1,
                  }}
                >
                  {node.title}
                </h2>
              </div>

              <p
                style={{
                  margin: 0,
                  fontFamily: SKETCH_FONTS.number,
                  fontSize: 52,
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                  color: accentColor,
                  lineHeight: 1.05,
                }}
              >
                {amountDisplay}
              </p>

              {node.kind === 'fee' ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    paddingLeft: 86,
                    height: 36,
                  }}
                >
                  <span
                    style={{
                      display: 'inline-block',
                      width: 96,
                      textAlign: 'center',
                      fontFamily: SKETCH_FONTS.number,
                      fontSize: 26,
                      fontWeight: 700,
                      color: SKETCH_THEME.colors.red,
                    }}
                  >
                    {feePercentLabel}
                  </span>
                  <span
                    style={{
                      fontFamily: SKETCH_FONTS.hand,
                      fontSize: 26,
                      letterSpacing: '0.08em',
                      color: SKETCH_THEME.colors.ink,
                    }}
                  >
                    NETWORK CUT
                  </span>
                </div>
              ) : (
                <span
                  style={{
                    display: 'block',
                    height: 36,
                    lineHeight: '36px',
                    fontFamily: SKETCH_FONTS.hand,
                    fontSize: 25,
                    letterSpacing: '0.1em',
                    color: node.kind === 'destination' ? SKETCH_THEME.colors.green : SKETCH_THEME.colors.inkMuted,
                    textTransform: 'uppercase',
                  }}
                >
                  {node.subLabel}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
};
