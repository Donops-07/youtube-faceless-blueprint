import React, {useId, useMemo} from 'react';
import {Easing, interpolate, spring} from 'remotion';
import rough from 'roughjs';
import {CLAMP, DRAWN_AIRPLANE_THEME, TABULAR_NUMS} from '../config/drawnAirplaneTheme';
import {
  DRAW_EASING,
  drawProgress,
  evolvePathFast,
  stageProgress,
} from '../lib/drawEngine';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {buildBoilVariants, buildRoughRectPaths, type SketchPathEntry} from '../lib/roughPaths';
import {
  DrawCircle,
  DrawEllipse,
  DrawLine,
  DrawPath,
  DrawPolygon,
  DrawRect,
  DrawSvgText,
} from './sketch/SketchDrawSvg';
import {SketchPathGroup} from './sketch/SketchPathGroup';

export interface CabinPassengerSimulationProps {
  readonly frame: number;
  readonly fps: number;
  readonly boilSeed: BoilSeed;
  readonly seat14BPriceFrame: number;
  readonly seat14APriceFrame: number;
  readonly drawDurationFrames?: number;
  readonly variant?: 'landscape' | 'portrait';
}

const CloudShape: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly scale?: number;
  readonly fill?: string;
  readonly stroke?: string;
}> = ({x, y, scale = 1, fill = '#FFFFFF', stroke = 'rgba(31, 35, 40, 0.25)'}) => (
  <path
    d="M 0 18 C -10 18, -14 6, -4 2 C -4 -10, 12 -16, 22 -8 C 30 -18, 48 -14, 52 -2 C 64 -2, 66 18, 52 18 Z"
    fill={fill}
    stroke={stroke}
    strokeWidth={2}
    strokeLinejoin="round"
    transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale})`}
  />
);

function buildSeatBackPath(cx: number): string {
  // Contoured high-back economy airplane seat with winged headrest ears & lumbar bolsters
  return [
    `M ${cx - 104} 266`,
    `Q ${cx} 254 ${cx + 104} 266`,
    `C ${cx + 126} 270, ${cx + 132} 296, ${cx + 128} 324`,
    `C ${cx + 126} 342, ${cx + 116} 352, ${cx + 120} 372`,
    `C ${cx + 128} 418, ${cx + 142} 492, ${cx + 144} 574`,
    `C ${cx + 144} 612, ${cx + 138} 634, ${cx + 128} 640`,
    `L ${cx - 128} 640`,
    `C ${cx - 138} 634, ${cx - 144} 612, ${cx - 144} 574`,
    `C ${cx - 142} 492, ${cx - 128} 418, ${cx - 120} 372`,
    `C ${cx - 116} 352, ${cx - 126} 342, ${cx - 128} 324`,
    `C ${cx - 132} 296, ${cx - 126} 270, ${cx - 104} 266 Z`,
  ].join(' ');
}

function buildTagBubblePath(halfW: number): string {
  const r = 15;
  return [
    `M ${-halfW + r} -38`,
    `L ${halfW - r} -38`,
    `Q ${halfW} -38 ${halfW} ${-38 + r}`,
    `L ${halfW} ${36 - r}`,
    `Q ${halfW} 36 ${halfW - r} 36`,
    `L 15 36 L 0 55 L -15 36`,
    `L ${-halfW + r} 36`,
    `Q ${-halfW} 36 ${-halfW} ${36 - r}`,
    `L ${-halfW} ${-38 + r}`,
    `Q ${-halfW} -38 ${-halfW + r} -38 Z`,
  ].join(' ');
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function mapPathEntries(
  prefix: string,
  seed: BoilSeed,
  paths: readonly {readonly d: string; readonly stroke: string; readonly strokeWidth: number; readonly fill?: string | undefined}[]
): readonly SketchPathEntry[] {
  return paths
    .filter((p) => p.d.trim().length > 0)
    .map((p, idx) => ({
      key: `${prefix}-${seed}-${idx}`,
      d: p.d,
      stroke: p.stroke,
      strokeWidth: p.strokeWidth,
      fill: p.fill ?? 'none',
      role: 'stroke' as const,
    }));
}

export const CabinPassengerSimulation: React.FC<CabinPassengerSimulationProps> = ({
  frame,
  fps,
  boilSeed,
  seat14BPriceFrame,
  seat14APriceFrame,
  drawDurationFrames = 26,
  variant = 'landscape',
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const isPortrait = variant === 'portrait';
  const W = 1480;
  const H = 820;

  // Draw-on choreography phases
  const drawP = drawProgress(frame, 0, drawDurationFrames, DRAW_EASING.stroke);
  const shellOutlineP = stageProgress(drawP, 0, 0.44);
  const interiorSweepP = stageProgress(drawP, 0.16, 0.5);
  const binsP = stageProgress(drawP, 0.12, 0.56);
  const windowsSweepP = stageProgress(drawP, 0.24, 0.58);
  const seatsP = stageProgress(drawP, 0.26, 0.72);
  const paxP = stageProgress(drawP, 0.4, 0.96);
  const armP = stageProgress(paxP, 0.45, 0.98);
  const propP = stageProgress(paxP, 0.55, 1.0);
  const faceP = stageProgress(paxP, 0.45, 0.95);

  // Curved fuselage interior cutaway silhouette
  const cabinShellD =
    'M 24 510 C 24 310, 56 196, 168 140 C 206 128, 250 128, 300 128 L 1378 128 C 1424 128, 1456 150, 1456 192 L 1456 754 C 1456 768, 1446 774, 1432 774 L 144 774 C 68 774, 24 662, 24 510 Z';
  const portraitCabinShellD =
    'M 24 510 C 24 310, 56 196, 168 140 C 206 128, 250 128, 300 128 L 1034 128 C 1056 128, 1068 142, 1068 164 L 1068 748 C 1068 766, 1058 774, 1040 774 L 144 774 C 68 774, 24 662, 24 510 Z';
  const activeCabinShellD = isPortrait ? portraitCabinShellD : cabinShellD;
  const binLeftD = 'M 218 140 L 626 140 L 626 212 L 198 212 Q 190 176 218 140 Z';
  const binRightD = 'M 794 140 L 1142 140 Q 1164 176 1150 212 L 794 212 Z';
  const clipInteriorId = `cabin-int-${uid}`;
  const clipInteriorSweepId = `cabin-int-sw-${uid}`;
  const clipWindowsId = `cabin-win-${uid}`;
  const clipWindowsSweepId = `cabin-win-sw-${uid}`;

  // Lightweight precomputed RoughJS stroke-only sketchbook overlay across 3 boil seeds
  const sketchVariants = useMemo(
    () =>
      buildBoilVariants((seed) => {
        const gen = rough.generator();
        const shellOpts = {
          stroke: colors.ink,
          strokeWidth: 2.0,
          roughness: 0.72,
          bowing: 0.55,
          fill: 'none',
          disableMultiStroke: true,
          seed,
        };
        const binOpts = {
          stroke: colors.ink,
          strokeWidth: 1.5,
          roughness: 0.6,
          bowing: 0.45,
          fill: 'none',
          disableMultiStroke: true,
          seed: seed + 13,
        };
        return {
          shell: mapPathEntries('cab-sh', seed, gen.toPaths(gen.path(activeCabinShellD, shellOpts))),
          binLeft: mapPathEntries('cab-bl', seed, gen.toPaths(gen.path(binLeftD, binOpts))),
          binRight: mapPathEntries('cab-br', seed, gen.toPaths(gen.path(binRightD, binOpts))),
        };
      }),
    [colors.ink, activeCabinShellD]
  );

  const sv = sketchVariants[boilSeed];

  // Continuous live cruise motion from frame 0
  const swayY = Math.sin(frame * 0.055) * 1.8;
  const swayX = Math.cos(frame * 0.035) * 1.0;
  const swayRot = Math.sin(frame * 0.045) * 0.14;
  const wingBob = Math.sin(frame * 0.08) * 2.2;

  // 3 parallax cloud layers drifting seamlessly across BOTH oval windows
  const farCloudA = 410 - ((frame * 0.75 + 40) % 490);
  const farCloudB = 410 - ((frame * 0.75 + 290) % 490);
  const midCloudA = 410 - ((frame * 1.35 + 120) % 490);
  const midCloudB = 410 - ((frame * 1.35 + 370) % 490);
  const nearCloudA = 410 - ((frame * 2.1 + 190) % 490);
  const nearCloudB = 410 - ((frame * 2.1 + 430) % 490);

  // Subtle breathing + periodic natural eye blinks
  const breathA = Math.sin(frame * 0.09) * 2.0;
  const breathB = Math.sin(frame * 0.09 + 1.4) * 1.8;
  const blinkA = frame % 84 >= 78 && frame % 84 <= 81;
  const blinkB = frame % 98 >= 92 && frame % 98 <= 95;
  const steamShift = (frame * 0.085) % 1;

  // 14A continuous coffee-sipping motion cycle
  const sipCycle = (frame + 20) % 110;
  let sipAmt = 0;
  if (sipCycle >= 32 && sipCycle < 56) {
    sipAmt = interpolate(sipCycle, [32, 56], [0, 1], {...CLAMP, easing: Easing.inOut(Easing.cubic)});
  } else if (sipCycle >= 56 && sipCycle < 72) {
    sipAmt = 1;
  } else if (sipCycle >= 72 && sipCycle < 96) {
    sipAmt = interpolate(sipCycle, [72, 96], [1, 0], {...CLAMP, easing: Easing.inOut(Easing.cubic)});
  }

  // Reveal order: $680 over 14B FIRST, then $140 over 14A triggers 14B shock + WAIT... $140?!
  const tag14BP = drawProgress(frame, seat14BPriceFrame, 13);
  const tag14AP = drawProgress(frame, seat14APriceFrame, 13);

  const isShocked = frame >= seat14APriceFrame + 2;
  const shockSpring = spring({
    frame: Math.max(0, frame - (seat14APriceFrame + 2)),
    fps,
    config: {damping: 10, stiffness: 260, mass: 0.65},
  });
  const shock = isShocked ? Math.min(1, Math.max(0, shockSpring)) : 0;
  const shockOver = isShocked ? Math.min(1.12, Math.max(0, shockSpring)) : 0;
  const tremorDecay =
    isShocked && frame < seat14APriceFrame + 32
      ? 1 - (frame - (seat14APriceFrame + 2)) / 30
      : 0;
  const tremor = tremorDecay > 0 ? Math.sin(frame * 1.15) * 2.0 * tremorDecay : 0;

  const bubbleP = drawProgress(frame, seat14APriceFrame + 6, 13);
  const shockRaysP = drawProgress(frame, seat14APriceFrame + 3, 9);

  // Seat centers (Row 14 economy pair framed inside curved wide cabin)
  const cxA = 544;
  const cxB = 876;

  // 14A articulated coffee-sipping arm & cup coordinates
  const armAShoulderX = 466;
  const armAShoulderY = 524;
  const armAElbowX = lerp(440, 464, sipAmt);
  const armAElbowY = lerp(590, 540, sipAmt);
  const cupX = lerp(468, 528, sipAmt);
  const cupY = lerp(532, 444, sipAmt);
  const cupRot = lerp(-5, 22, sipAmt);
  const headTiltA = sipAmt * 4.5;

  // 14B active typing (0..134) -> raised hands in shock (135+)
  const typeTapL = isShocked ? 0 : Math.sin(frame * 0.72) * 5.2;
  const typeTapR = isShocked ? 0 : Math.sin(frame * 0.72 + Math.PI) * 5.2;
  const typeSwayL = isShocked ? 0 : Math.cos(frame * 0.36) * 3.8;
  const typeSwayR = isShocked ? 0 : Math.sin(frame * 0.41) * 3.8;

  const handBLX = lerp(822 + typeSwayL, 764 + tremor, shock);
  const handBLY = lerp(586 + typeTapL, 468 + Math.abs(tremor) * 0.7, shock);
  const elbowBLX = lerp(772, 740, shock);
  const elbowBLY = lerp(582, 536, shock);

  const handBRX = lerp(930 + typeSwayR, 984 - tremor, shock);
  const handBRY = lerp(586 + typeTapR, 474 + Math.abs(tremor) * 0.7, shock);
  const elbowBRX = lerp(980, 1008, shock);
  const elbowBRY = lerp(582, 538, shock);

  // 14B head snap sharply left toward 14A on shock
  const headBTx = -14 * shock + tremor * 0.55;
  const headBTy = -3 * shock + (isShocked ? 0 : Math.abs(Math.sin(frame * 0.36)) * 2.0);
  const headBRot = -11 * shockOver;
  const faceShiftX = -8.5 * shock;
  const faceShiftY = isShocked ? -2 : 4;

  const showTapTickL = !isShocked && propP > 0.9 && Math.sin(frame * 0.72) > 0.3;
  const showTapTickR = !isShocked && propP > 0.9 && Math.sin(frame * 0.72 + Math.PI) > 0.3;

  const armARightD = `M ${cxA + 78} 524 Q ${cxA + 106} 574 ${cxA + 144} 560`;
  const armALeftD = `M ${armAShoulderX} ${armAShoulderY} Q ${armAElbowX.toFixed(1)} ${armAElbowY.toFixed(1)} ${cupX.toFixed(1)} ${(cupY + 26).toFixed(1)}`;
  const armBLeftD = `M ${cxB - 78} 524 Q ${elbowBLX.toFixed(1)} ${elbowBLY.toFixed(1)} ${handBLX.toFixed(1)} ${handBLY.toFixed(1)}`;
  const armBRightD = `M ${cxB + 78} 524 Q ${elbowBRX.toFixed(1)} ${elbowBRY.toFixed(1)} ${handBRX.toFixed(1)} ${handBRY.toFixed(1)}`;

  const armARightEv = evolvePathFast(armARightD, armP);
  const armALeftEv = evolvePathFast(armALeftD, armP);
  const armBLeftEv = evolvePathFast(armBLeftD, armP);
  const armBRightEv = evolvePathFast(armBRightD, armP);
  const shellEv = evolvePathFast(activeCabinShellD, shellOutlineP);

  const sweepIntClip = interiorSweepP > 0.001 && interiorSweepP < 0.999;
  const sweepWinClip = windowsSweepP > 0.001 && windowsSweepP < 0.999;

  return (
    <div style={{position: 'relative', width: isPortrait ? '100%' : W, height: isPortrait ? '100%' : H}}>
      <svg
        width={W}
        height={H}
        viewBox={isPortrait ? '16 120 1060 664' : `0 0 ${W} ${H}`}
        role="img"
        aria-label="Animated wide airplane cabin interior showing passengers in Seats 14A ($140) and 14B ($680) seated beside two over-wing windows"
        style={{display: 'block', width: '100%', height: '100%', overflow: 'visible'}}
      >
        <defs>
          <clipPath id={clipInteriorId}>
            <path d={activeCabinShellD} />
          </clipPath>
          {sweepIntClip ? (
            <clipPath id={clipInteriorSweepId}>
              <rect x={16} y={120} width={1450 * interiorSweepP} height={664} />
            </clipPath>
          ) : null}
          <clipPath id={clipWindowsId}>
            <rect x={72} y={342} width={108} height={184} rx={52} transform="rotate(-4 126 434)" />
            <rect x={226} y={342} width={96} height={164} rx={46} transform="rotate(-2 274 424)" />
          </clipPath>
          {sweepWinClip ? (
            <clipPath id={clipWindowsSweepId}>
              <rect x={40} y={310} width={320 * windowsSweepP} height={240} />
            </clipPath>
          ) : null}
        </defs>

        {/* ========== PRICE TAGS ABOVE CABIN (14B $680 FIRST, THEN 14A $140) ========== */}
        {!isPortrait && tag14AP > 0.001 ? (
          <g transform={`translate(${cxA}, 56) rotate(-2)`}>
            <DrawPath
              d={buildTagBubblePath(106)}
              fill="#E0F2FE"
              stroke={colors.skyPen}
              strokeWidth={4.5}
              strokeLinejoin="round"
              bbox={{x: -108, y: -40, w: 216, h: 98}}
              fillDirection="ltr"
              progress={tag14AP}
              outlineEnd={0.62}
              fillStart={0.45}
            />
            <DrawSvgText
              x={0}
              y={17}
              clipX={-98}
              clipY={-32}
              clipWidth={196}
              clipHeight={66}
              progress={stageProgress(tag14AP, 0.45, 1.0)}
              textAnchor="middle"
              fontFamily={fonts.number}
              fontSize={50}
              fontWeight={700}
              fill={colors.skyPen}
              style={TABULAR_NUMS}
            >
              $140
            </DrawSvgText>
          </g>
        ) : null}

        {!isPortrait && tag14BP > 0.001 ? (
          <g transform={`translate(${cxB}, 56) rotate(2)`}>
            <DrawPath
              d={buildTagBubblePath(108)}
              fill="#FEF2F2"
              stroke={colors.red}
              strokeWidth={4.5}
              strokeLinejoin="round"
              bbox={{x: -110, y: -40, w: 220, h: 98}}
              fillDirection="ltr"
              progress={tag14BP}
              outlineEnd={0.62}
              fillStart={0.45}
            />
            <DrawSvgText
              x={0}
              y={17}
              clipX={-100}
              clipY={-32}
              clipWidth={200}
              clipHeight={66}
              progress={stageProgress(tag14BP, 0.45, 1.0)}
              textAnchor="middle"
              fontFamily={fonts.number}
              fontSize={50}
              fontWeight={700}
              fill={colors.red}
              style={TABULAR_NUMS}
            >
              $680
            </DrawSvgText>
          </g>
        ) : null}

        {/* ========== ENTIRE CURVED CABIN INTERIOR WITH CONTINUOUS SUBTLE FLIGHT SWAY ========== */}
        <g transform={`translate(${swayX.toFixed(2)}, ${swayY.toFixed(2)}) rotate(${swayRot.toFixed(3)} 740 460)`}>
          {/* Clipped curved interior shell */}
          <g clipPath={`url(#${clipInteriorId})`}>
            {/* Architectural interior backdrop wash sweeping left-to-right */}
            {interiorSweepP > 0.001 ? (
              <g {...(sweepIntClip ? {clipPath: `url(#${clipInteriorSweepId})`} : {})}>
                {/* Warm sketchbook cabin cream backdrop */}
                <rect x={16} y={120} width={1450} height={664} fill="#F4EDE0" />

                {/* Subtle ceiling curvature shading */}
                <path d="M 24 128 L 1456 128 L 1456 268 C 1220 264, 420 262, 24 274 Z" fill="#EAE1D1" />

                {/* Curved left sidewall panel shading & vertical bay ribs */}
                <path d="M 24 128 L 392 128 L 392 774 L 24 774 Z" fill="#EFE7D8" />
                <path d="M 24 128 L 96 128 C 72 260, 56 460, 108 774 L 24 774 Z" fill="#E3D9C6" />
                <path d="M 204 188 C 194 340, 194 520, 206 734" fill="none" stroke="rgba(31, 35, 40, 0.14)" strokeWidth={2.5} />
                <line x1={356} y1={242} x2={356} y2={730} stroke="rgba(31, 35, 40, 0.14)" strokeWidth={2} />

                {/* Sidewall dado rail & lower kickpanel below windows */}
                <path d="M 20 554 L 396 548 L 396 730 L 20 730 Z" fill="#E5DCC9" />
                <path d="M 20 554 L 396 548" fill="none" stroke={colors.ink} strokeWidth={2.4} />
                <path d="M 20 568 L 396 562" fill="none" stroke="rgba(31, 35, 40, 0.16)" strokeWidth={1.6} />

                {/* ========== SUBTLE CABIN AISLE DEPTH ON THE RIGHT ========== */}
                <rect x={1048} y={226} width={416} height={510} fill="#E9E1D2" />
                <path d="M 1048 226 L 1464 226 L 1464 316 L 1356 350 L 1226 350 L 1048 274 Z" fill="#DED5C4" />
                <path d="M 1150 212 Q 1272 252 1356 332" fill="none" stroke="rgba(31, 35, 40, 0.24)" strokeWidth={2.4} strokeLinecap="round" />
                <path d="M 1456 206 Q 1408 258 1378 332" fill="none" stroke="rgba(31, 35, 40, 0.20)" strokeWidth={2} strokeLinecap="round" />
                <rect x={1252} y={322} width={118} height={208} rx={4} fill="#E0D8C8" stroke="rgba(31, 35, 40, 0.18)" strokeWidth={1.8} />
                {[1274, 1296, 1318, 1340].map((px) => (
                  <line key={px} x1={px} y1={324} x2={px} y2={528} stroke="rgba(31, 35, 40, 0.10)" strokeWidth={1.6} />
                ))}
                <path d="M 1142 140 L 1380 288" fill="none" stroke="rgba(31, 35, 40, 0.14)" strokeWidth={1.8} />
                <path d="M 1446 168 L 1386 288" fill="none" stroke="rgba(31, 35, 40, 0.14)" strokeWidth={1.8} />

                {/* Receding muted economy seatbacks (Rows 15, 16, 17) */}
                {[
                  {x: 1060, y: 316, w: 112, h: 274, headH: 40, legEnd: 650, op: 0.92, col: '#CFD9E3'},
                  {x: 1138, y: 344, w: 86, h: 214, headH: 30, legEnd: 604, op: 0.72, col: '#D7DFE7'},
                  {x: 1198, y: 368, w: 66, h: 162, headH: 24, legEnd: 562, op: 0.52, col: '#DDE3E9'},
                ].map((bg, i) => (
                  <g key={`bg-row-${i}`} opacity={bg.op}>
                    <line x1={bg.x + bg.w - 18} y1={bg.y + bg.h - 4} x2={bg.x + bg.w - 14} y2={bg.legEnd} stroke="rgba(31, 35, 40, 0.24)" strokeWidth={3.5 - i * 0.6} strokeLinecap="round" />
                    <line x1={bg.x + 22} y1={bg.y + bg.h - 4} x2={bg.x + 18} y2={bg.legEnd} stroke="rgba(31, 35, 40, 0.20)" strokeWidth={3.5 - i * 0.6} strokeLinecap="round" />
                    <rect x={bg.x} y={bg.y} width={bg.w} height={bg.h} rx={18} fill={bg.col} stroke="rgba(31, 35, 40, 0.28)" strokeWidth={2} />
                    <rect x={bg.x - 4} y={bg.y + bg.h - 18} width={bg.w + 8} height={22} rx={8} fill="#C2CFDC" stroke="rgba(31, 35, 40, 0.24)" strokeWidth={1.6} />
                    <path
                      d={`M ${bg.x + 12} ${bg.y + 2} L ${bg.x + bg.w - 12} ${bg.y + 2} L ${bg.x + bg.w - 10} ${bg.y + bg.headH} Q ${bg.x + bg.w / 2} ${bg.y + bg.headH + 6} ${bg.x + 10} ${bg.y + bg.headH} Z`}
                      fill="#FBF8F1"
                      stroke="rgba(31, 35, 40, 0.22)"
                      strokeWidth={1.5}
                    />
                  </g>
                ))}

                {/* Cabin floor & perspective aisle carpet runner */}
                <rect x={16} y={728} width={1450} height={52} fill="#DBD2C1" />
                <polygon points="1038,774 1446,774 1378,518 1258,518" fill="#CBC2B0" stroke="rgba(31, 35, 40, 0.20)" strokeWidth={1.8} />
                <line x1={1242} y1={774} x2={1318} y2={518} stroke="rgba(255, 255, 255, 0.42)" strokeWidth={2.2} strokeDasharray="12 10" />
                <line x1={16} y1={728} x2={1064} y2={728} stroke={colors.ink} strokeWidth={2.6} />

                {/* Subtle right-edge peek of across-the-aisle seat 14D */}
                <g>
                  <path
                    d="M 1456 266 C 1424 268, 1412 288, 1410 318 C 1406 376, 1396 476, 1398 594 C 1400 624, 1412 638, 1424 640 L 1456 640 Z"
                    fill="#C8D6E4"
                    stroke={colors.ink}
                    strokeWidth={2.8}
                  />
                  <path
                    d="M 1456 268 C 1428 270, 1416 286, 1414 334 L 1456 340 Z"
                    fill="#FAF7F0"
                    stroke={colors.ink}
                    strokeWidth={2}
                  />
                  <rect x={1382} y={554} width={28} height={22} rx={7} fill="#64748B" stroke={colors.ink} strokeWidth={2.4} />
                  <line x1={1418} y1={640} x2={1412} y2={736} stroke={colors.ink} strokeWidth={6} strokeLinecap="round" />
                </g>

                {/* Upper curved cove shadow */}
                <rect x={160} y={128} width={1020} height={116} fill="#E4DBCA" />
              </g>
            ) : null}

            {/* ========== CURVED OVERHEAD STORAGE BINS + ROW 14 + SEATBELT SIGN ========== */}
            <DrawPath d={binLeftD} fill="#EFE7D8" stroke={colors.ink} strokeWidth={2.8} strokeLinejoin="round" bbox={{x: 190, y: 140, w: 436, h: 72}} progress={binsP} />
            <DrawPath d="M 204 188 L 624 188" fill="none" stroke="rgba(31, 35, 40, 0.14)" strokeWidth={1.6} progress={stageProgress(binsP, 0.35, 1.0)} />
            <DrawRect x={378} y={193} width={64} height={10} rx={5} fill="#CBD5E1" stroke={colors.ink} strokeWidth={1.8} progress={stageProgress(binsP, 0.45, 1.0)} />

            <DrawPath d={binRightD} fill="#EFE7D8" stroke={colors.ink} strokeWidth={2.8} strokeLinejoin="round" bbox={{x: 794, y: 140, w: 370, h: 72}} progress={binsP} />
            <DrawPath d="M 796 188 L 1152 188" fill="none" stroke="rgba(31, 35, 40, 0.14)" strokeWidth={1.6} progress={stageProgress(binsP, 0.35, 1.0)} />
            <DrawRect x={938} y={193} width={64} height={10} rx={5} fill="#CBD5E1" stroke={colors.ink} strokeWidth={1.8} progress={stageProgress(binsP, 0.45, 1.0)} />

            <DrawRect x={626} y={140} width={168} height={72} fill="#E6DEC9" stroke={colors.ink} strokeWidth={2.4} progress={stageProgress(binsP, 0.25, 0.85)} />
            <DrawRect x={652} y={154} width={116} height={42} rx={8} fill="#FFFFFF" stroke={colors.ink} strokeWidth={2.6} progress={stageProgress(binsP, 0.35, 0.95)} />
            <DrawSvgText
              x={710}
              y={183}
              clipX={656}
              clipY={158}
              clipWidth={108}
              clipHeight={36}
              progress={stageProgress(binsP, 0.55, 1.0)}
              textAnchor="middle"
              fontFamily={fonts.number}
              fontSize={23}
              fontWeight={700}
              letterSpacing="0.06em"
              fill={colors.ink}
            >
              ROW 14
            </DrawSvgText>

            <SketchPathGroup strokePaths={[...sv.binLeft, ...sv.binRight]} progress={stageProgress(binsP, 0.2, 1.0)} />

            {/* Curved PSU soffit rail + reading lights + subtle amber seatbelt sign */}
            <DrawPath d="M 190 212 L 1158 212 L 1150 242 L 198 242 Z" fill="#DBD1BE" stroke={colors.ink} strokeWidth={2.4} strokeLinejoin="round" bbox={{x: 190, y: 212, w: 968, h: 30}} progress={stageProgress(binsP, 0.2, 0.95)} />
            {binsP > 0.55
              ? [cxA, cxB].map((lx) => (
                  <g key={`psu-${lx}`}>
                    <DrawCircle cx={lx} cy={227} r={10} fill="rgba(254, 240, 138, 0.35)" progress={stageProgress(binsP, 0.55, 1.0)} />
                    <DrawCircle cx={lx} cy={227} r={5} fill="#FEF08A" stroke={colors.ink} strokeWidth={1.5} progress={stageProgress(binsP, 0.6, 1.0)} />
                    <DrawCircle cx={lx - 26} cy={227} r={3.6} fill="#94A3B8" stroke={colors.ink} strokeWidth={1.2} progress={stageProgress(binsP, 0.65, 1.0)} />
                    <DrawCircle cx={lx + 26} cy={227} r={3.6} fill="#94A3B8" stroke={colors.ink} strokeWidth={1.2} progress={stageProgress(binsP, 0.65, 1.0)} />
                  </g>
                ))
              : null}
            <g transform="translate(680, 216)">
              <DrawRect x={0} y={0} width={60} height={22} rx={5} fill="#1E293B" stroke={colors.ink} strokeWidth={1.8} progress={stageProgress(binsP, 0.5, 0.95)} />
              <DrawRect x={4} y={3} width={52} height={16} rx={3} fill="rgba(245, 158, 11, 0.16)" progress={stageProgress(binsP, 0.62, 1.0)} />
              <DrawLine x1={12} y1={11} x2={24} y2={11} stroke={colors.amber} strokeWidth={2.8} progress={stageProgress(binsP, 0.65, 1.0)} />
              <DrawRect x={24} y={7} width={11} height={8} rx={1.5} fill={colors.amber} progress={stageProgress(binsP, 0.7, 1.0)} />
              <DrawLine x1={37} y1={11} x2={48} y2={11} stroke={colors.amber} strokeWidth={2.8} progress={stageProgress(binsP, 0.75, 1.0)} />
            </g>

            {/* ========== TWO OVAL OVER-WING CABIN WINDOWS (CONTINUOUS EXTERIOR SKY) ========== */}
            <DrawRect x={62} y={332} width={128} height={204} rx={62} fill="#E5DEC9" stroke={colors.ink} strokeWidth={3.4} transform="rotate(-4 126 434)" progress={binsP} />
            <DrawRect x={216} y={332} width={116} height={184} rx={56} fill="#E5DEC9" stroke={colors.ink} strokeWidth={3.4} transform="rotate(-2 274 424)" progress={stageProgress(binsP, 0.15, 1.0)} />

            {/* Continuous exterior sky, sun, drifting clouds & swept wing sweeping into BOTH windows */}
            {windowsSweepP > 0.001 ? (
              <g clipPath={`url(#${clipWindowsId})`}>
                <g {...(sweepWinClip ? {clipPath: `url(#${clipWindowsSweepId})`} : {})}>
                  <rect x={40} y={310} width={320} height={240} fill="#C6E4FE" />
                  <rect x={40} y={310} width={320} height={60} fill="#B8DCFC" />
                  <rect x={40} y={446} width={320} height={110} fill="#E4F3FF" />
                  <circle cx={108} cy={376} r={32} fill="rgba(254, 243, 199, 0.48)" />
                  <circle cx={108} cy={376} r={20} fill="#FEF3C7" stroke="rgba(245, 158, 11, 0.35)" strokeWidth={2} />
                  <CloudShape x={farCloudA} y={380} scale={0.72} fill="#F8FAFC" stroke="rgba(31, 35, 40, 0.16)" />
                  <CloudShape x={farCloudB} y={396} scale={0.62} fill="#F8FAFC" stroke="rgba(31, 35, 40, 0.16)" />
                  <CloudShape x={midCloudA} y={422} scale={0.92} fill="#FFFFFF" stroke="rgba(31, 35, 40, 0.22)" />
                  <CloudShape x={midCloudB} y={408} scale={0.85} fill="#FFFFFF" stroke="rgba(31, 35, 40, 0.22)" />
                  <CloudShape x={nearCloudA} y={482} scale={1.15} fill="#FFFFFF" stroke="rgba(31, 35, 40, 0.24)" />
                  <CloudShape x={nearCloudB} y={468} scale={1.0} fill="#FFFFFF" stroke="rgba(31, 35, 40, 0.22)" />

                  <g transform={`translate(0, ${wingBob.toFixed(2)})`}>
                    <path
                      d="M 192 462 L 268 454 C 282 453, 282 486, 266 488 L 192 492 Z"
                      fill="#CBD5E1"
                      stroke={colors.ink}
                      strokeWidth={2.2}
                    />
                    <ellipse cx={270} cy={471} rx={6.5} ry={15} fill="#475569" stroke={colors.ink} strokeWidth={1.8} />
                    <path
                      d="M 48 496 L 318 424 L 326 436 L 48 526 Z"
                      fill="#F8FAFC"
                      stroke={colors.ink}
                      strokeWidth={2.5}
                      strokeLinejoin="round"
                    />
                    <line x1={68} y1={506} x2={306} y2={434} stroke="rgba(31, 35, 40, 0.35)" strokeWidth={1.6} strokeDasharray="7 5" />
                    <path d="M 304 428 L 317 394 L 327 398 L 325 434 Z" fill={colors.red} stroke={colors.ink} strokeWidth={2} strokeLinejoin="round" />
                  </g>

                  <line x1={90} y1={356} x2={132} y2={398} stroke="rgba(255,255,255,0.62)" strokeWidth={6} strokeLinecap="round" />
                  <line x1={82} y1={380} x2={106} y2={404} stroke="rgba(255,255,255,0.48)" strokeWidth={3} strokeLinecap="round" />
                  <line x1={244} y1={354} x2={278} y2={388} stroke="rgba(255,255,255,0.58)" strokeWidth={5} strokeLinecap="round" />
                </g>
              </g>
            ) : null}

            {/* Inner crisp window frames & top window-shade pull lips */}
            <DrawRect x={72} y={342} width={108} height={184} rx={52} fill="none" stroke={colors.ink} strokeWidth={3.2} transform="rotate(-4 126 434)" progress={binsP} />
            <DrawPath d="M 90 360 Q 126 350 162 360" fill="none" stroke={colors.ink} strokeWidth={2.2} transform="rotate(-4 126 434)" progress={stageProgress(binsP, 0.45, 1.0)} />
            <DrawRect x={226} y={342} width={96} height={164} rx={46} fill="none" stroke={colors.ink} strokeWidth={3.2} transform="rotate(-2 274 424)" progress={stageProgress(binsP, 0.15, 1.0)} />
            <DrawPath d="M 244 358 Q 274 349 304 358" fill="none" stroke={colors.ink} strokeWidth={2.2} transform="rotate(-2 274 424)" progress={stageProgress(binsP, 0.55, 1.0)} />

            {/* ========== TWO IDENTICAL CONTOURED ECONOMY SEATS (14A & 14B) ========== */}
            {([
              {label: '14A', cx: cxA, accent: colors.skyPen},
              {label: '14B', cx: cxB, accent: colors.red},
            ] as const).map((s, si) => {
              const sP = stageProgress(seatsP, si * 0.18, 0.82 + si * 0.18);
              const sLegP = stageProgress(sP, 0, 0.48);
              const sBackP = stageProgress(sP, 0.08, 0.86);
              const sHeadP = stageProgress(sP, 0.35, 0.94);
              const sLabelP = stageProgress(sP, 0.55, 1.0);
              const sCushP = stageProgress(sP, 0.25, 0.9);
              return (
                <g key={s.label}>
                  <DrawLine x1={s.cx - 104} y1={676} x2={s.cx - 112} y2={736} stroke={colors.ink} strokeWidth={8} progress={sLegP} />
                  <DrawLine x1={s.cx + 104} y1={676} x2={s.cx + 112} y2={736} stroke={colors.ink} strokeWidth={8} progress={sLegP} />
                  <DrawRect x={s.cx - 122} y={730} width={22} height={8} rx={3} fill="#475569" stroke={colors.ink} strokeWidth={1.8} progress={sLegP} />
                  <DrawRect x={s.cx + 100} y={730} width={22} height={8} rx={3} fill="#475569" stroke={colors.ink} strokeWidth={1.8} progress={sLegP} />

                  <DrawPath
                    d={buildSeatBackPath(s.cx)}
                    fill="#D3E0EC"
                    stroke={colors.ink}
                    strokeWidth={3.6}
                    strokeLinejoin="round"
                    bbox={{x: s.cx - 148, y: 254, w: 296, h: 390}}
                    fillDirection="btt"
                    progress={sBackP}
                  />
                  {sBackP > 0.72 ? (
                    <>
                      <path
                        d={`M ${s.cx - 118} 388 C ${s.cx - 132} 458, ${s.cx - 138} 540, ${s.cx - 134} 616 L ${s.cx - 104} 616 C ${s.cx - 108} 534, ${s.cx - 102} 454, ${s.cx - 94} 388 Z`}
                        fill="rgba(31, 35, 40, 0.06)"
                      />
                      <path
                        d={`M ${s.cx + 118} 388 C ${s.cx + 132} 458, ${s.cx + 138} 540, ${s.cx + 134} 616 L ${s.cx + 104} 616 C ${s.cx + 108} 534, ${s.cx + 102} 454, ${s.cx + 94} 388 Z`}
                        fill="rgba(31, 35, 40, 0.06)"
                      />
                    </>
                  ) : null}
                  <DrawLine x1={s.cx - 88} y1={356} x2={s.cx - 94} y2={610} stroke="rgba(31, 35, 40, 0.16)" strokeWidth={1.8} strokeDasharray="6 5" progress={sHeadP} />
                  <DrawLine x1={s.cx + 88} y1={356} x2={s.cx + 94} y2={610} stroke="rgba(31, 35, 40, 0.16)" strokeWidth={1.8} strokeDasharray="6 5" progress={sHeadP} />

                  <DrawPath
                    d={`M ${s.cx - 92} 266 Q ${s.cx} 258 ${s.cx + 92} 266 L ${s.cx + 98} 330 Q ${s.cx} 342 ${s.cx - 98} 330 Z`}
                    fill="#FFFFFF"
                    stroke={colors.ink}
                    strokeWidth={2.6}
                    strokeLinejoin="round"
                    bbox={{x: s.cx - 100, y: 258, w: 200, h: 86}}
                    progress={sHeadP}
                  />
                  <DrawSvgText
                    x={s.cx}
                    y={308}
                    clipX={s.cx - 60}
                    clipY={276}
                    clipWidth={120}
                    clipHeight={42}
                    progress={sLabelP}
                    textAnchor="middle"
                    fontFamily={fonts.number}
                    fontSize={28}
                    fontWeight={700}
                    letterSpacing="0.04em"
                    fill={s.accent}
                  >
                    {s.label}
                  </DrawSvgText>

                  <DrawRect x={s.cx - 144} y={628} width={288} height={50} rx={18} fill="#BCCBDA" stroke={colors.ink} strokeWidth={3.4} progress={sCushP} />
                  <DrawLine x1={s.cx - 122} y1={658} x2={s.cx + 122} y2={658} stroke="rgba(31, 35, 40, 0.16)" strokeWidth={2} progress={stageProgress(sCushP, 0.4, 1.0)} />
                </g>
              );
            })}

            {/* ========== PASSENGER 14A (BODY, NECK, BLINKING/SIPPING HEAD) ========== */}
            {paxP > 0.001 ? (
              <g transform={`translate(0, ${breathA.toFixed(2)})`}>
                <DrawPath
                  d={`M ${cxA - 102} 632 C ${cxA - 102} 534, ${cxA - 62} 492, ${cxA} 492 C ${cxA + 62} 492, ${cxA + 102} 534, ${cxA + 102} 632 Z`}
                  fill="#0284C7"
                  stroke={colors.ink}
                  strokeWidth={3.4}
                  strokeLinejoin="round"
                  bbox={{x: cxA - 104, y: 490, w: 208, h: 144}}
                  fillDirection="btt"
                  progress={stageProgress(paxP, 0, 0.65)}
                />
                <DrawLine x1={cxA - 18} y1={502} x2={cxA - 20} y2={548} stroke="#E0F2FE" strokeWidth={3.2} progress={stageProgress(paxP, 0.35, 0.8)} />
                <DrawLine x1={cxA + 18} y1={502} x2={cxA + 20} y2={548} stroke="#E0F2FE" strokeWidth={3.2} progress={stageProgress(paxP, 0.35, 0.8)} />
                <DrawRect x={cxA - 19} y={462} width={38} height={40} rx={10} fill="#F3C7A3" stroke={colors.ink} strokeWidth={3} progress={stageProgress(paxP, 0.15, 0.68)} />
                <DrawPath d={`M ${cxA - 32} 488 C ${cxA - 32} 514, ${cxA + 32} 514, ${cxA + 32} 488`} fill="none" stroke="#1E293B" strokeWidth={6} progress={stageProgress(paxP, 0.32, 0.82)} />
                <DrawEllipse cx={cxA - 32} cy={488} rx={9.5} ry={13} fill="#334155" stroke={colors.ink} strokeWidth={2.2} progress={stageProgress(paxP, 0.38, 0.86)} />
                <DrawEllipse cx={cxA + 32} cy={488} rx={9.5} ry={13} fill="#334155" stroke={colors.ink} strokeWidth={2.2} progress={stageProgress(paxP, 0.38, 0.86)} />

                <g transform={`translate(${cxA}, 430) rotate(${headTiltA.toFixed(2)})`}>
                  <DrawCircle cx={0} cy={0} r={45} fill="#F3C7A3" stroke={colors.ink} strokeWidth={3.4} progress={stageProgress(paxP, 0.2, 0.78)} />
                  <DrawPath
                    d="M -47 -4 C -48 -52, -4 -60, 22 -48 C 42 -52, 50 -26, 46 -4 C 34 -24, -4 -30, -26 -14 Z"
                    fill="#2B2118"
                    stroke={colors.ink}
                    strokeWidth={2.8}
                    strokeLinejoin="round"
                    bbox={{x: -50, y: -62, w: 100, h: 62}}
                    progress={stageProgress(paxP, 0.34, 0.9)}
                  />
                  {faceP > 0.05 ? (
                    <g>
                      {blinkA || sipAmt > 0.65 ? (
                        <>
                          <DrawPath d="M -25 2 Q -17 -5 -9 2" fill="none" stroke={colors.ink} strokeWidth={3} progress={faceP} />
                          <DrawPath d="M 9 2 Q 17 -5 25 2" fill="none" stroke={colors.ink} strokeWidth={3} progress={faceP} />
                        </>
                      ) : (
                        <>
                          <DrawCircle cx={-17} cy={1} r={4.8} fill={colors.ink} progress={faceP} />
                          <DrawCircle cx={17} cy={1} r={4.8} fill={colors.ink} progress={faceP} />
                          {faceP > 0.8 ? (
                            <>
                              <circle cx={-15.2} cy={-0.8} r={1.6} fill="#FFFFFF" />
                              <circle cx={18.8} cy={-0.8} r={1.6} fill="#FFFFFF" />
                            </>
                          ) : null}
                        </>
                      )}
                      <DrawPath d="M -26 -11 Q -17 -18 -8 -11" fill="none" stroke={colors.ink} strokeWidth={2.6} progress={faceP} />
                      <DrawPath d="M 8 -11 Q 17 -18 26 -11" fill="none" stroke={colors.ink} strokeWidth={2.6} progress={faceP} />
                      {faceP > 0.7 ? (
                        <>
                          <circle cx={-28} cy={14} r={6} fill="rgba(244, 114, 182, 0.34)" />
                          <circle cx={28} cy={14} r={6} fill="rgba(244, 114, 182, 0.34)" />
                        </>
                      ) : null}
                      <DrawPath
                        d={sipAmt > 0.65 ? 'M -10 19 Q 0 24 10 19' : 'M -16 17 Q 0 32 16 17'}
                        fill="none"
                        stroke={colors.ink}
                        strokeWidth={3.2}
                        progress={stageProgress(faceP, 0.3, 1.0)}
                      />
                    </g>
                  ) : null}
                </g>
              </g>
            ) : null}

            {/* ========== PASSENGER 14B (BODY, NECK, TYPING -> HEAD SNAP LEFT IN SHOCK!) ========== */}
            {paxP > 0.001 ? (
              <g transform={`translate(${(-4 * shock).toFixed(2)}, ${(breathB - 3 * shock).toFixed(2)})`}>
                <DrawPath
                  d={`M ${cxB - 102} 632 C ${cxB - 102} 534, ${cxB - 62} 492, ${cxB} 492 C ${cxB + 62} 492, ${cxB + 102} 534, ${cxB + 102} 632 Z`}
                  fill="#1E293B"
                  stroke={colors.ink}
                  strokeWidth={3.4}
                  strokeLinejoin="round"
                  bbox={{x: cxB - 104, y: 490, w: 208, h: 144}}
                  fillDirection="btt"
                  progress={stageProgress(paxP, 0.08, 0.72)}
                />
                <DrawPolygon
                  points={`${cxB - 28},494 ${cxB + 28},494 ${cxB},556`}
                  fill="#FFFFFF"
                  stroke={colors.ink}
                  strokeWidth={2.2}
                  bbox={{x: cxB - 28, y: 494, w: 56, h: 62}}
                  progress={stageProgress(paxP, 0.3, 0.8)}
                />
                <DrawPolygon
                  points={`${cxB - 6},496 ${cxB + 6},496 ${cxB + 11},548 ${cxB},564 ${cxB - 11},548`}
                  fill={colors.red}
                  stroke={colors.ink}
                  strokeWidth={1.8}
                  bbox={{x: cxB - 12, y: 496, w: 24, h: 68}}
                  progress={stageProgress(paxP, 0.38, 0.86)}
                />
                <DrawRect x={cxB - 19} y={462} width={38} height={40} rx={10} fill="#D99E73" stroke={colors.ink} strokeWidth={3} progress={stageProgress(paxP, 0.2, 0.74)} />

                <g transform={`translate(${(cxB + headBTx).toFixed(2)}, ${(430 + headBTy).toFixed(2)}) rotate(${headBRot.toFixed(2)})`}>
                  <DrawCircle cx={0} cy={0} r={45} fill="#D99E73" stroke={colors.ink} strokeWidth={3.4} progress={stageProgress(paxP, 0.25, 0.84)} />
                  <DrawPath
                    d="M -45 -4 C -45 -50, 42 -52, 45 -4 C 28 -26, -18 -28, -45 -4 Z"
                    fill="#1F2328"
                    stroke={colors.ink}
                    strokeWidth={2.8}
                    strokeLinejoin="round"
                    bbox={{x: -46, y: -54, w: 92, h: 52}}
                    progress={stageProgress(paxP, 0.4, 0.94)}
                  />

                  {faceP > 0.05 ? (
                    <g transform={`translate(${faceShiftX.toFixed(2)}, ${faceShiftY.toFixed(2)})`}>
                      {blinkB && !isShocked ? (
                        <>
                          <line x1={-24} y1={0} x2={-10} y2={0} stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
                          <line x1={10} y1={0} x2={24} y2={0} stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
                        </>
                      ) : (
                        <>
                          <circle
                            cx={-16}
                            cy={0}
                            r={isShocked ? 9.5 : 4.6}
                            fill={isShocked ? '#FFFFFF' : colors.ink}
                            stroke={colors.ink}
                            strokeWidth={isShocked ? 2.5 : 0}
                          />
                          <circle
                            cx={16}
                            cy={0}
                            r={isShocked ? 9.5 : 4.6}
                            fill={isShocked ? '#FFFFFF' : colors.ink}
                            stroke={colors.ink}
                            strokeWidth={isShocked ? 2.5 : 0}
                          />
                          {isShocked ? (
                            <>
                              <circle cx={-20.2} cy={0.5} r={3.6} fill={colors.ink} />
                              <circle cx={11.8} cy={0.5} r={3.6} fill={colors.ink} />
                            </>
                          ) : null}
                        </>
                      )}

                      {isShocked ? (
                        <>
                          <path d="M -28 -16 Q -17 -29 -6 -16" fill="none" stroke={colors.ink} strokeWidth={3.2} strokeLinecap="round" />
                          <path d="M 6 -16 Q 17 -29 28 -16" fill="none" stroke={colors.ink} strokeWidth={3.2} strokeLinecap="round" />
                          <ellipse cx={-2} cy={22} rx={10} ry={13.2} fill="#7F1D1D" stroke={colors.ink} strokeWidth={2.8} />
                          <path d="M -7 29 Q -2 24 3 29" fill="none" stroke="#FCA5A5" strokeWidth={2} strokeLinecap="round" />
                        </>
                      ) : (
                        <>
                          <DrawLine x1={-25} y1={-12} x2={-8} y2={-12} stroke={colors.ink} strokeWidth={2.6} progress={faceP} />
                          <DrawLine x1={8} y1={-12} x2={25} y2={-12} stroke={colors.ink} strokeWidth={2.6} progress={faceP} />
                          <DrawLine x1={-11} y1={19} x2={11} y2={19} stroke={colors.ink} strokeWidth={2.8} progress={stageProgress(faceP, 0.3, 1.0)} />
                        </>
                      )}
                    </g>
                  ) : null}

                  {/* Shock sweat drop & sharp red reaction burst rays drawn outward */}
                  {shockRaysP > 0.01 ? (
                    <g>
                      <DrawPath
                        d="M 48 -30 C 56 -14, 54 -4, 48 -4 C 42 -4, 40 -14, 48 -30 Z"
                        fill="#38BDF8"
                        stroke={colors.ink}
                        strokeWidth={2.2}
                        bbox={{x: 40, y: -30, w: 16, h: 28}}
                        fillDirection="ttb"
                        progress={shockRaysP}
                      />
                      <DrawLine x1={-52} y1={-32} x2={-72} y2={-48} stroke={colors.red} strokeWidth={3.8} progress={shockRaysP} />
                      <DrawLine x1={-34} y1={-52} x2={-42} y2={-70} stroke={colors.red} strokeWidth={3.8} progress={shockRaysP} />
                      <DrawLine x1={48} y1={-52} x2={66} y2={-66} stroke={colors.red} strokeWidth={3.8} progress={shockRaysP} />
                    </g>
                  ) : null}
                </g>
              </g>
            ) : null}

            {/* ========== ARMRESTS (WINDOW, SHARED AMBER-TOPPED CENTER, AISLE) ========== */}
            <g>
              <DrawRect x={364} y={550} width={34} height={24} rx={8} fill="#64748B" stroke={colors.ink} strokeWidth={3} progress={stageProgress(seatsP, 0.45, 0.95)} />
              <DrawRect x={374} y={574} width={16} height={96} rx={4} fill="#475569" stroke={colors.ink} strokeWidth={2.4} progress={stageProgress(seatsP, 0.45, 0.95)} />
            </g>
            <g>
              <DrawRect x={690} y={548} width={40} height={26} rx={9} fill={colors.amber} stroke={colors.ink} strokeWidth={3.2} progress={stageProgress(seatsP, 0.52, 1.0)} />
              <DrawRect x={701} y={574} width={18} height={98} rx={4} fill="#64748B" stroke={colors.ink} strokeWidth={2.4} progress={stageProgress(seatsP, 0.52, 1.0)} />
              <DrawCircle cx={710} cy={561} r={3.5} fill="#FFFFFF" stroke={colors.ink} strokeWidth={1.3} progress={stageProgress(seatsP, 0.72, 1.0)} />
            </g>
            <g>
              <DrawRect x={1022} y={550} width={34} height={24} rx={8} fill="#64748B" stroke={colors.ink} strokeWidth={3} progress={stageProgress(seatsP, 0.58, 1.0)} />
              <DrawRect x={1030} y={574} width={16} height={96} rx={4} fill="#475569" stroke={colors.ink} strokeWidth={2.4} progress={stageProgress(seatsP, 0.58, 1.0)} />
              <DrawCircle cx={1038} cy={562} r={3.2} fill="#E2E8F0" stroke={colors.ink} strokeWidth={1.2} progress={stageProgress(seatsP, 0.76, 1.0)} />
            </g>

            {/* ========== FOLD-DOWN TRAY TABLES (BOTH 14A & 14B) ========== */}
            {[cxA, cxB].map((cx, ti) => {
              const tP = stageProgress(seatsP, 0.5 + ti * 0.1, 0.9 + ti * 0.1);
              return (
                <g key={`tray-${cx}`}>
                  <DrawLine x1={cx - 104} y1={630} x2={cx - 116} y2={668} stroke="#475569" strokeWidth={5.5} progress={tP} />
                  <DrawLine x1={cx + 104} y1={630} x2={cx + 116} y2={668} stroke="#475569" strokeWidth={5.5} progress={tP} />
                  <DrawPolygon
                    points={`${cx - 112},602 ${cx + 112},602 ${cx + 124},624 ${cx - 124},624`}
                    fill="#FBF8F1"
                    stroke={colors.ink}
                    strokeWidth={2.8}
                    bbox={{x: cx - 126, y: 600, w: 252, h: 28}}
                    progress={tP}
                  />
                  <DrawRect x={cx - 124} y={622} width={248} height={14} rx={4} fill="#E2D9C6" stroke={colors.ink} strokeWidth={2.6} progress={tP} />
                  <DrawEllipse cx={cx - 78} cy={613} rx={18} ry={5.5} fill="#E5DEC9" stroke="rgba(31, 35, 40, 0.30)" strokeWidth={1.4} progress={stageProgress(tP, 0.45, 1.0)} />
                </g>
              );
            })}

            {/* ========== 14A FOREGROUND ARMS (RIGHT RESTING + LEFT SIPPING COFFEE!) ========== */}
            {armP > 0.001 ? (
              <g transform={`translate(0, ${breathA.toFixed(2)})`}>
                {armARightEv.visible ? (
                  <>
                    <path
                      d={armARightD}
                      fill="none"
                      stroke={colors.ink}
                      strokeWidth={32}
                      strokeLinecap="round"
                      {...(armARightEv.strokeDasharray !== 'none'
                        ? {strokeDasharray: armARightEv.strokeDasharray, strokeDashoffset: armARightEv.strokeDashoffset}
                        : {})}
                    />
                    <path
                      d={armARightD}
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth={25}
                      strokeLinecap="round"
                      {...(armARightEv.strokeDasharray !== 'none'
                        ? {strokeDasharray: armARightEv.strokeDasharray, strokeDashoffset: armARightEv.strokeDashoffset}
                        : {})}
                    />
                  </>
                ) : null}
                <DrawCircle cx={cxA + 150} cy={556} r={11.5} fill="#F3C7A3" stroke={colors.ink} strokeWidth={2.8} progress={stageProgress(armP, 0.6, 1.0)} />

                {armALeftEv.visible ? (
                  <>
                    <path
                      d={armALeftD}
                      fill="none"
                      stroke={colors.ink}
                      strokeWidth={32}
                      strokeLinecap="round"
                      {...(armALeftEv.strokeDasharray !== 'none'
                        ? {strokeDasharray: armALeftEv.strokeDasharray, strokeDashoffset: armALeftEv.strokeDashoffset}
                        : {})}
                    />
                    <path
                      d={armALeftD}
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth={25}
                      strokeLinecap="round"
                      {...(armALeftEv.strokeDasharray !== 'none'
                        ? {strokeDasharray: armALeftEv.strokeDasharray, strokeDashoffset: armALeftEv.strokeDashoffset}
                        : {})}
                    />
                  </>
                ) : null}

                {/* Steaming coffee cup + hand clasping sleeve */}
                {propP > 0.001 ? (
                  <g transform={`translate(${cupX.toFixed(1)}, ${cupY.toFixed(1)}) rotate(${cupRot.toFixed(1)})`}>
                    {propP > 0.7 ? (
                      <>
                        <path
                          d={`M -6 ${(-10 - steamShift * 16).toFixed(1)} Q -12 ${(-20 - steamShift * 16).toFixed(1)} -4 ${(-28 - steamShift * 16).toFixed(1)}`}
                          fill="none"
                          stroke="rgba(31, 35, 40, 0.36)"
                          strokeWidth={2.4}
                          strokeLinecap="round"
                          opacity={((1 - steamShift) * (1 - sipAmt * 0.9)).toFixed(2)}
                        />
                        <path
                          d={`M 6 ${(-6 - steamShift * 16).toFixed(1)} Q 12 ${(-18 - steamShift * 16).toFixed(1)} 4 ${(-28 - steamShift * 16).toFixed(1)}`}
                          fill="none"
                          stroke="rgba(31, 35, 40, 0.28)"
                          strokeWidth={2.2}
                          strokeLinecap="round"
                          opacity={((1 - steamShift) * (1 - sipAmt * 0.9)).toFixed(2)}
                        />
                      </>
                    ) : null}
                    <DrawPath d="M -17 4 L 17 4 L 13 46 L -13 46 Z" fill="#FFFFFF" stroke={colors.ink} strokeWidth={2.8} bbox={{x: -18, y: 2, w: 36, h: 46}} progress={propP} />
                    <DrawPath d="M -15.5 18 L 15.5 18 L 14 35 L -14 35 Z" fill="#D4A373" stroke={colors.ink} strokeWidth={2} bbox={{x: -16, y: 18, w: 32, h: 18}} progress={stageProgress(propP, 0.25, 1.0)} />
                    <DrawRect x={-20} y={-2} width={40} height={8} rx={3.5} fill="#E2E8F0" stroke={colors.ink} strokeWidth={2.4} progress={stageProgress(propP, 0.35, 1.0)} />
                    <DrawCircle cx={0} cy={27} r={10.5} fill="#F3C7A3" stroke={colors.ink} strokeWidth={2.6} progress={stageProgress(propP, 0.45, 1.0)} />
                  </g>
                ) : null}
              </g>
            ) : null}

            {/* ========== 14B LAPTOP ON TRAY TABLE + ANIMATED TYPING / SHOCKED ARMS ========== */}
            {propP > 0.001 ? (
              <g transform={`translate(${cxB - 66}, 548)`}>
                <DrawRect x={0} y={0} width={132} height={54} rx={7} fill="#E2E8F0" stroke={colors.ink} strokeWidth={3} progress={propP} />
                <DrawRect x={8} y={6} width={116} height={42} rx={4} fill="#FFFFFF" stroke="rgba(31, 35, 40, 0.20)" strokeWidth={1.6} progress={stageProgress(propP, 0.3, 1.0)} />
                <DrawCircle cx={66} cy={27} r={8.5} fill="#94A3B8" fillOpacity={0.45} progress={stageProgress(propP, 0.55, 1.0)} />
                <DrawPath d="M -8 54 L 140 54 L 148 66 L -16 66 Z" fill="#CBD5E1" stroke={colors.ink} strokeWidth={2.6} bbox={{x: -16, y: 54, w: 164, h: 14}} progress={stageProgress(propP, 0.2, 1.0)} />
                {showTapTickL ? (
                  <g stroke={colors.skyPen} strokeWidth={2.6} strokeLinecap="round">
                    <line x1={8} y1={-8} x2={2} y2={-17} />
                    <line x1={22} y1={-10} x2={20} y2={-20} />
                  </g>
                ) : null}
                {showTapTickR ? (
                  <g stroke={colors.skyPen} strokeWidth={2.6} strokeLinecap="round">
                    <line x1={110} y1={-10} x2={112} y2={-20} />
                    <line x1={124} y1={-8} x2={130} y2={-17} />
                  </g>
                ) : null}
              </g>
            ) : null}

            {/* 14B articulated blazer arms & hands (typing on laptop -> flung upward in shock!) */}
            {armP > 0.001 ? (
              <g transform={`translate(${(-4 * shock).toFixed(2)}, ${(breathB - 3 * shock).toFixed(2)})`}>
                {armBLeftEv.visible ? (
                  <>
                    <path
                      d={armBLeftD}
                      fill="none"
                      stroke={colors.ink}
                      strokeWidth={32}
                      strokeLinecap="round"
                      {...(armBLeftEv.strokeDasharray !== 'none'
                        ? {strokeDasharray: armBLeftEv.strokeDasharray, strokeDashoffset: armBLeftEv.strokeDashoffset}
                        : {})}
                    />
                    <path
                      d={armBLeftD}
                      fill="none"
                      stroke="#1E293B"
                      strokeWidth={25}
                      strokeLinecap="round"
                      {...(armBLeftEv.strokeDasharray !== 'none'
                        ? {strokeDasharray: armBLeftEv.strokeDasharray, strokeDashoffset: armBLeftEv.strokeDashoffset}
                        : {})}
                    />
                  </>
                ) : null}
                {armBRightEv.visible ? (
                  <>
                    <path
                      d={armBRightD}
                      fill="none"
                      stroke={colors.ink}
                      strokeWidth={32}
                      strokeLinecap="round"
                      {...(armBRightEv.strokeDasharray !== 'none'
                        ? {strokeDasharray: armBRightEv.strokeDasharray, strokeDashoffset: armBRightEv.strokeDashoffset}
                        : {})}
                    />
                    <path
                      d={armBRightD}
                      fill="none"
                      stroke="#1E293B"
                      strokeWidth={25}
                      strokeLinecap="round"
                      {...(armBRightEv.strokeDasharray !== 'none'
                        ? {strokeDasharray: armBRightEv.strokeDasharray, strokeDashoffset: armBRightEv.strokeDashoffset}
                        : {})}
                    />
                  </>
                ) : null}
                <DrawCircle cx={handBLX} cy={handBLY + 6} r={10.5} fill="#FFFFFF" stroke={colors.ink} strokeWidth={2.2} progress={stageProgress(armP, 0.55, 1.0)} />
                <DrawCircle cx={handBLX} cy={handBLY - 2} r={11.5} fill="#D99E73" stroke={colors.ink} strokeWidth={2.6} progress={stageProgress(armP, 0.62, 1.0)} />
                {shockRaysP > 0.05 ? (
                  <g>
                    <DrawLine x1={handBLX - 9} y1={handBLY - 10} x2={handBLX - 16} y2={handBLY - 22} stroke={colors.ink} strokeWidth={2.8} progress={shockRaysP} />
                    <DrawLine x1={handBLX - 2} y1={handBLY - 13} x2={handBLX - 3} y2={handBLY - 27} stroke={colors.ink} strokeWidth={2.8} progress={shockRaysP} />
                    <DrawLine x1={handBLX + 6} y1={handBLY - 12} x2={handBLX + 10} y2={handBLY - 25} stroke={colors.ink} strokeWidth={2.8} progress={shockRaysP} />
                  </g>
                ) : null}
                <DrawCircle cx={handBRX} cy={handBRY + 6} r={10.5} fill="#FFFFFF" stroke={colors.ink} strokeWidth={2.2} progress={stageProgress(armP, 0.55, 1.0)} />
                <DrawCircle cx={handBRX} cy={handBRY - 2} r={11.5} fill="#D99E73" stroke={colors.ink} strokeWidth={2.6} progress={stageProgress(armP, 0.62, 1.0)} />
                {shockRaysP > 0.05 ? (
                  <g>
                    <DrawLine x1={handBRX - 6} y1={handBRY - 12} x2={handBRX - 10} y2={handBRY - 25} stroke={colors.ink} strokeWidth={2.8} progress={shockRaysP} />
                    <DrawLine x1={handBRX + 2} y1={handBRY - 13} x2={handBRX + 3} y2={handBRY - 27} stroke={colors.ink} strokeWidth={2.8} progress={shockRaysP} />
                    <DrawLine x1={handBRX + 9} y1={handBRY - 10} x2={handBRX + 16} y2={handBRY - 22} stroke={colors.ink} strokeWidth={2.8} progress={shockRaysP} />
                  </g>
                ) : null}
              </g>
            ) : null}
          </g>

          {/* Outer curved fuselage cutaway border + subtle precomputed RoughJS pass drawn FIRST */}
          {shellEv.visible ? (
            <path
              d={activeCabinShellD}
              fill="none"
              stroke={colors.ink}
              strokeWidth={4.2}
              strokeLinejoin="round"
              strokeLinecap="round"
              {...(shellEv.strokeDasharray !== 'none'
                ? {strokeDasharray: shellEv.strokeDasharray, strokeDashoffset: shellEv.strokeDashoffset}
                : {})}
            />
          ) : null}
          <SketchPathGroup
            strokePaths={sv.shell}
            progress={stageProgress(shellOutlineP, 0.2, 1.0)}
          />

          {/* Comic speech bubble drawn cleanly in the open corridor between 14A & 14B */}
          {bubbleP > 0.001 ? (
            <g transform="translate(608, 344)">
              <DrawPath
                d="M 14 0 L 182 0 Q 196 0 196 14 L 196 42 Q 196 56 182 56 L 176 56 L 204 94 L 146 56 L 14 56 Q 0 56 0 42 L 0 14 Q 0 0 14 0 Z"
                fill="#FFFFFF"
                stroke={colors.red}
                strokeWidth={3.6}
                strokeLinejoin="round"
                bbox={{x: -2, y: -2, w: 208, h: 98}}
                fillDirection="ltr"
                progress={bubbleP}
                outlineEnd={0.62}
                fillStart={0.44}
              />
              <DrawSvgText
                x={98}
                y={37}
                clipX={8}
                clipY={8}
                clipWidth={180}
                clipHeight={42}
                progress={stageProgress(bubbleP, 0.45, 1.0)}
                textAnchor="middle"
                fontFamily={fonts.number}
                fontSize={23.5}
                fontWeight={700}
                fill={colors.red}
              >
                WAIT... $140?!
              </DrawSvgText>
            </g>
          ) : null}
        </g>
      </svg>
    </div>
  );
};

export interface CruisingJetSimulationProps {
  readonly frame: number; // local frame starting at 0 when Act 2 opens
  readonly boilSeed: BoilSeed;
}

export const CruisingJetSimulation: React.FC<CruisingJetSimulationProps> = ({frame, boilSeed}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const skyClipId = `jet-sky-clip-${uid}`;
  const skySweepClipId = `jet-sky-sweep-${uid}`;
  const W = 1520;
  const H = 470;

  const boxVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRectPaths({
          id: 'cruising-jet-frame',
          x: 8,
          y: 8,
          width: W - 16,
          height: H - 16,
          stroke: colors.ink,
          strokeWidth: 3.6,
          roughness: 1.05,
          seed,
        })
      ),
    [colors.ink]
  );

  const v = boxVariants[boilSeed];
  const floatY = Math.sin(frame * 0.065) * 7.5;
  const pitchDeg = Math.cos(frame * 0.055) * 0.85;
  const fanSpin = (frame * 18) % 360;

  // Parallax clouds scrolling right-to-left across the sky
  const farClouds = [
    {x: 1580 - ((frame * 2.1 + 120) % 1840), y: 90, s: 1.15},
    {x: 1580 - ((frame * 2.1 + 780) % 1840), y: 156, s: 0.9},
    {x: 1580 - ((frame * 2.1 + 1320) % 1840), y: 74, s: 1.05},
  ];
  const nearClouds = [
    {x: 1620 - ((frame * 4.4 + 240) % 1920), y: 342, s: 1.55},
    {x: 1620 - ((frame * 4.4 + 980) % 1920), y: 382, s: 1.8},
    {x: 1620 - ((frame * 4.4 + 1560) % 1920), y: 326, s: 1.35},
  ];

  // Pure self-drawing progress (no slide-in pop, no opacity fade)
  const frameP = drawProgress(frame, 0, 18);
  const skySweepP = stageProgress(frameP, 0.14, 0.92, DRAW_EASING.fill);
  const planeP = drawProgress(frame, 4, 26);
  const fuselageP = stageProgress(planeP, 0, 0.52);
  const tailP = stageProgress(planeP, 0.22, 0.68);
  const wingP = stageProgress(planeP, 0.38, 0.8);
  const engineP = stageProgress(planeP, 0.48, 0.88);
  const detailP = stageProgress(planeP, 0.56, 1.0);
  const contrailP = stageProgress(planeP, 0.45, 1.0, DRAW_EASING.fill);

  const tag1P = drawProgress(frame, 20, 14);
  const tag2P = drawProgress(frame, 28, 14);
  const tag3P = drawProgress(frame, 36, 14);

  // 18 passenger windows along fuselage
  const windows = Array.from({length: 18}, (_, i) => i);

  return (
    <div style={{width: W, height: H, position: 'relative', borderRadius: 12, overflow: 'hidden'}}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Animated side-profile commercial jetliner cruising above the clouds with pilot and seated passengers visible"
        style={{display: 'block', width: '100%', height: '100%'}}
      >
        <defs>
          <clipPath id={skyClipId}>
            <rect x={10} y={10} width={W - 20} height={H - 20} rx={10} />
          </clipPath>
          {skySweepP > 0.001 && skySweepP < 0.999 ? (
            <clipPath id={skySweepClipId}>
              <rect x={10} y={10} width={(W - 20) * skySweepP} height={H - 20} />
            </clipPath>
          ) : null}
        </defs>

        <g clipPath={`url(#${skyClipId})`}>
          {/* Soft paper sky swept cleanly across inside frame */}
          {skySweepP > 0.001 ? (
            <g {...(skySweepP < 0.999 ? {clipPath: `url(#${skySweepClipId})`} : {})}>
              <rect x={10} y={10} width={W - 20} height={H - 20} fill="#DCEFFE" />
              <rect x={10} y={310} width={W - 20} height={150} fill="#EDF6FF" />

              {/* Distant clouds */}
              {farClouds.map((c, idx) => (
                <CloudShape
                  key={`far-${idx}`}
                  x={c.x}
                  y={c.y}
                  scale={c.s}
                  fill="rgba(255,255,255,0.78)"
                  stroke="rgba(31,35,40,0.16)"
                />
              ))}
            </g>
          ) : null}

          {/* Animated Commercial Narrowbody Jetliner — draws stroke-by-stroke */}
          <g transform={`translate(270, ${(148 + floatY).toFixed(1)}) rotate(${pitchDeg.toFixed(2)} 480 90)`}>
            {/* Contrail dashed lines extending behind tail & engine once drawn */}
            {contrailP > 0.02 ? (
              <>
                <line
                  x1={340 - 660 * contrailP}
                  y1={134}
                  x2={340}
                  y2={134}
                  stroke="rgba(255,255,255,0.9)"
                  strokeWidth={8}
                  strokeDasharray="34 18"
                  strokeDashoffset={frame * 9}
                  strokeLinecap="round"
                />
                <line
                  x1={380 - 660 * contrailP}
                  y1={152}
                  x2={380}
                  y2={152}
                  stroke="rgba(255,255,255,0.65)"
                  strokeWidth={4}
                  strokeDasharray="24 22"
                  strokeDashoffset={frame * 11}
                  strokeLinecap="round"
                />
              </>
            ) : null}

            {/* Upright vertical tail fin */}
            <DrawPath
              d="M 80 70 L 20 -58 L 96 -58 L 194 70 Z"
              fill={colors.skyPen}
              stroke={colors.ink}
              strokeWidth={3.6}
              strokeLinejoin="round"
              bbox={{x: 18, y: -60, w: 178, h: 132}}
              fillDirection="btt"
              progress={tailP}
              outlineEnd={0.62}
              fillStart={0.42}
            />
            <DrawPath
              d="M 48 -14 L 116 -14 L 146 28 L 62 28 Z"
              fill={colors.amber}
              stroke={colors.ink}
              strokeWidth={2}
              bbox={{x: 46, y: -16, w: 102, h: 46}}
              fillDirection="ltr"
              progress={stageProgress(tailP, 0.35, 0.95)}
              outlineEnd={0.62}
              fillStart={0.4}
            />
            <DrawSvgText
              x={96}
              y={14}
              clipX={46}
              clipY={-12}
              clipWidth={100}
              clipHeight={36}
              progress={stageProgress(tailP, 0.52, 1.0)}
              textAnchor="middle"
              fontFamily={fonts.number}
              fontSize={20}
              fontWeight={700}
              fill={colors.ink}
            >
              DL-180
            </DrawSvgText>

            {/* Rear horizontal stabilizer */}
            <DrawPath
              d="M 28 96 L -12 110 L 42 122 L 112 108 Z"
              fill="#CBD5E1"
              stroke={colors.ink}
              strokeWidth={2.8}
              strokeLinejoin="round"
              bbox={{x: -14, y: 94, w: 128, h: 30}}
              fillDirection="rtl"
              progress={stageProgress(tailP, 0.25, 0.92)}
              outlineEnd={0.65}
              fillStart={0.42}
            />

            {/* Main Fuselage Body */}
            <DrawPath
              d="M 44 102 C 44 68, 120 62, 180 62 L 772 62 C 856 62, 932 96, 948 124 C 950 144, 916 154, 836 154 L 154 154 C 94 154, 44 134, 44 102 Z"
              fill="#FFFDF9"
              stroke={colors.ink}
              strokeWidth={3.8}
              strokeLinejoin="round"
              bbox={{x: 42, y: 60, w: 910, h: 96}}
              fillDirection="ltr"
              progress={fuselageP}
              outlineEnd={0.62}
              fillStart={0.42}
            />

            {/* Airline cheatline stripe */}
            <DrawPath
              d="M 74 114 L 882 114 L 916 122 L 88 122 Z"
              fill={colors.skyPen}
              bbox={{x: 72, y: 112, w: 846, h: 12}}
              fillDirection="ltr"
              progress={stageProgress(detailP, 0, 0.7)}
            />
            <DrawPath
              d="M 78 123 L 906 123 L 914 128 L 86 128 Z"
              fill={colors.amber}
              bbox={{x: 76, y: 122, w: 840, h: 8}}
              fillDirection="ltr"
              progress={stageProgress(detailP, 0.14, 0.85)}
            />

            {/* Cockpit Window + Visible Pilot Silhouette */}
            <DrawPath
              d="M 812 72 L 862 72 C 884 72, 900 84, 906 96 L 812 96 Z"
              fill="#1E293B"
              stroke={colors.ink}
              strokeWidth={2.6}
              strokeLinejoin="round"
              bbox={{x: 810, y: 70, w: 98, h: 28}}
              fillDirection="ltr"
              progress={stageProgress(detailP, 0, 0.6)}
              outlineEnd={0.62}
              fillStart={0.42}
            />
            {/* Tiny pilot head & captain hat peeking inside cockpit */}
            <DrawCircle cx={856} cy={88} r={6} fill="#F3C7A3" progress={stageProgress(detailP, 0.35, 0.85)} />
            <DrawPath
              d="M 848 82 L 864 82 L 861 76 L 850 76 Z"
              fill="#0F172A"
              bbox={{x: 846, y: 74, w: 20, h: 10}}
              fillDirection="ltr"
              progress={stageProgress(detailP, 0.45, 0.9)}
            />
            <DrawRect x={858} y={81} width={9} height={2.5} fill={colors.amber} progress={stageProgress(detailP, 0.52, 0.95)} />

            {/* 18 Passenger Windows with tiny silhouettes drawn left-to-right */}
            {windows.map((i) => {
              const wx = 196 + i * 32;
              const occupied = i % 5 !== 4;
              const wStart = (i / 18) * 0.55;
              const wp = stageProgress(detailP, wStart, wStart + 0.45);
              if (wp <= 0.001) return null;
              return (
                <g key={i}>
                  <DrawRect
                    x={wx}
                    y={82}
                    width={16}
                    height={22}
                    rx={7}
                    fill={occupied ? '#BAE6FD' : '#E2E8F0'}
                    stroke={colors.ink}
                    strokeWidth={1.8}
                    progress={wp}
                    outlineEnd={0.62}
                    fillStart={0.42}
                  />
                  {occupied ? (
                    <DrawCircle
                      cx={wx + 8}
                      cy={95}
                      r={4.2}
                      fill={i % 3 === 0 ? '#1E293B' : i % 3 === 1 ? '#7C2D12' : '#334155'}
                      progress={stageProgress(wp, 0.45, 1.0)}
                    />
                  ) : null}
                </g>
              );
            })}

            {/* Door outlines */}
            <DrawRect
              x={156}
              y={76}
              width={24}
              height={54}
              rx={5}
              fill="none"
              stroke="rgba(31,35,40,0.45)"
              strokeWidth={1.8}
              progress={stageProgress(detailP, 0.1, 0.65)}
            />
            <DrawRect
              x={776}
              y={76}
              width={24}
              height={54}
              rx={5}
              fill="none"
              stroke="rgba(31,35,40,0.45)"
              strokeWidth={1.8}
              progress={stageProgress(detailP, 0.28, 0.85)}
            />

            {/* Swept Main Wing */}
            <DrawPath
              d="M 416 126 L 606 126 L 470 198 L 352 198 Z"
              fill="#E2E8F0"
              stroke={colors.ink}
              strokeWidth={3.2}
              strokeLinejoin="round"
              bbox={{x: 350, y: 124, w: 258, h: 76}}
              fillDirection="diag"
              progress={wingP}
              outlineEnd={0.62}
              fillStart={0.42}
            />

            {/* Under-wing Turbofan Engine */}
            <g transform="translate(490, 152)">
              <DrawRect
                x={0}
                y={0}
                width={98}
                height={46}
                rx={18}
                fill="#F8FAFC"
                stroke={colors.ink}
                strokeWidth={3}
                progress={engineP}
                outlineEnd={0.6}
                fillStart={0.4}
              />
              <DrawEllipse
                cx={92}
                cy={23}
                rx={10}
                ry={21}
                fill="#334155"
                stroke={colors.ink}
                strokeWidth={2.5}
                progress={stageProgress(engineP, 0.25, 0.92)}
              />
              {/* Subtle spinning blade shimmer once engine draws */}
              {engineP > 0.6 ? (
                <g transform={`translate(92, 23) rotate(${fanSpin})`}>
                  <DrawLine x1={0} y1={-15} x2={0} y2={15} stroke="#94A3B8" strokeWidth={2} progress={stageProgress(engineP, 0.6, 1.0)} />
                  <DrawLine x1={-6} y1={0} x2={6} y2={0} stroke="#94A3B8" strokeWidth={2} progress={stageProgress(engineP, 0.6, 1.0)} />
                </g>
              ) : null}
              <DrawRect
                x={14}
                y={6}
                width={20}
                height={34}
                rx={4}
                fill={colors.amber}
                fillOpacity={0.65}
                progress={stageProgress(engineP, 0.45, 1.0)}
              />
            </g>
          </g>

          {/* Near foreground clouds drifting faster inside sky sweep */}
          {skySweepP > 0.001 ? (
            <g {...(skySweepP < 0.999 ? {clipPath: `url(#${skySweepClipId})`} : {})}>
              {nearClouds.map((c, idx) => (
                <CloudShape
                  key={`near-${idx}`}
                  x={c.x}
                  y={c.y}
                  scale={c.s}
                  fill="#FFFFFF"
                  stroke="rgba(31,35,40,0.22)"
                />
              ))}
            </g>
          ) : null}

          {/* Pinned sketchbook spec tags drawn sequentially */}
          {tag1P > 0.001 ? (
            <g transform="translate(52, 42)">
              <DrawRect
                x={0}
                y={0}
                width={236}
                height={58}
                rx={10}
                fill="#FFFDF7"
                stroke={colors.ink}
                strokeWidth={2.6}
                progress={tag1P}
                outlineEnd={0.58}
                fillStart={0.34}
              />
              <DrawSvgText
                x={118}
                y={25}
                clipX={8}
                clipY={2}
                clipWidth={220}
                clipHeight={28}
                progress={stageProgress(tag1P, 0.36, 0.86)}
                textAnchor="middle"
                fontFamily={fonts.hand}
                fontSize={20}
                fill={colors.inkMuted}
              >
                ALTITUDE · SPEED
              </DrawSvgText>
              <DrawSvgText
                x={118}
                y={48}
                clipX={8}
                clipY={24}
                clipWidth={220}
                clipHeight={30}
                progress={stageProgress(tag1P, 0.5, 1.0)}
                textAnchor="middle"
                fontFamily={fonts.number}
                fontSize={20}
                fontWeight={700}
                fill={colors.skyPen}
                style={TABULAR_NUMS}
              >
                FL350 · 540 MPH
              </DrawSvgText>
            </g>
          ) : null}

          {tag2P > 0.001 ? (
            <g transform="translate(1196, 40)">
              <DrawRect
                x={0}
                y={0}
                width={274}
                height={66}
                rx={10}
                fill="#FEF2F2"
                stroke={colors.red}
                strokeWidth={3}
                progress={tag2P}
                outlineEnd={0.58}
                fillStart={0.34}
              />
              <DrawSvgText
                x={137}
                y={27}
                clipX={8}
                clipY={2}
                clipWidth={258}
                clipHeight={30}
                progress={stageProgress(tag2P, 0.36, 0.86)}
                textAnchor="middle"
                fontFamily={fonts.hand}
                fontSize={21}
                fill={colors.inkMuted}
              >
                FIXED BILL BEFORE BOARDING
              </DrawSvgText>
              <DrawSvgText
                x={137}
                y={54}
                clipX={8}
                clipY={26}
                clipWidth={258}
                clipHeight={34}
                progress={stageProgress(tag2P, 0.5, 1.0)}
                textAnchor="middle"
                fontFamily={fonts.number}
                fontSize={26}
                fontWeight={700}
                fill={colors.red}
                style={TABULAR_NUMS}
              >
                $32,400 LOCKED IN
              </DrawSvgText>
            </g>
          ) : null}

          {tag3P > 0.001 ? (
            <g transform="translate(566, 390)">
              <DrawRect
                x={0}
                y={0}
                width={388}
                height={52}
                rx={10}
                fill="#FEF3C7"
                stroke={colors.ink}
                strokeWidth={2.8}
                progress={tag3P}
                outlineEnd={0.58}
                fillStart={0.34}
              />
              <DrawSvgText
                x={194}
                y={34}
                clipX={8}
                clipY={4}
                clipWidth={372}
                clipHeight={44}
                progress={stageProgress(tag3P, 0.42, 1.0)}
                textAnchor="middle"
                fontFamily={fonts.number}
                fontSize={24}
                fontWeight={700}
                fill={colors.ink}
                style={TABULAR_NUMS}
              >
                180 SEATS · 30 ROWS × 6
              </DrawSvgText>
            </g>
          ) : null}
        </g>

        {/* RoughJS outer frame drawn first */}
        <SketchPathGroup
          strokePaths={v.strokePaths}
          progress={stageProgress(frameP, 0, 0.6)}
        />
      </svg>
    </div>
  );
};
