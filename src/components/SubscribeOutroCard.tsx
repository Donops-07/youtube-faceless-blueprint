import React, {useMemo} from 'react';
import {Easing, Img, interpolate, spring, staticFile} from 'remotion';
import {CLAMP, DRAWN_AIRPLANE_THEME} from '../config/drawnAirplaneTheme';
import {DRAWN_LOGIC_BRAND} from '../config/drawnLogicBrand';
import type {BoilSeed} from '../lib/drawnLogicAnimation';
import {drawProgress, getFillSweepClipPath, stageProgress} from '../lib/drawEngine';
import {buildBoilVariants, buildRoughRectPaths} from '../lib/roughPaths';
import {SketchPathGroup} from './sketch/SketchPathGroup';
import {SketchText} from './sketch/SketchText';

export interface SubscribeOutroCardProps {
  readonly frame: number;
  readonly startFrame: number;
  readonly fps: number;
  readonly boilSeed: BoilSeed;
  readonly portrait?: boolean;
}

export const SubscribeOutroCard: React.FC<SubscribeOutroCardProps> = ({
  frame,
  startFrame,
  fps,
  boilSeed,
  portrait = false,
}) => {
  const {colors, fonts} = DRAWN_AIRPLANE_THEME;
  const sub = DRAWN_LOGIC_BRAND.subscribeButton;

  const local = Math.max(0, frame - startFrame);

  const headerP = drawProgress(local, 0, 18);
  const borderP = drawProgress(local, 4, 18);
  const frameSweepP = drawProgress(local, 10, 16);
  const tapeP = drawProgress(local, 16, 10);
  const tapBadgeP = drawProgress(local, 18, 10);
  const bottomP = drawProgress(local, 46, 16);

  const frameClip = getFillSweepClipPath(frameSweepP, 'ltr');
  const tapeClip = getFillSweepClipPath(tapeP, 'ltr');
  const tapClip = getFillSweepClipPath(tapBadgeP, 'ltr');
  const bottomClip = getFillSweepClipPath(bottomP, 'ltr');

  // Exact native 1129:404 aspect ratio so our measured Subscribe box aligns pixel-for-pixel
  const shotW = portrait ? 940 : 1260;
  const shotH = Math.round((shotW * sub.imgHeight) / sub.imgWidth);
  const frameW = shotW + 24;
  const frameH = shotH + 54;

  const borderVariants = useMemo(
    () =>
      buildBoilVariants((seed) =>
        buildRoughRectPaths({
          id: portrait ? 'sub-outro-port' : 'sub-outro-land',
          x: 4,
          y: 4,
          width: frameW - 8,
          height: frameH - 8,
          stroke: colors.ink,
          strokeWidth: 4,
          roughness: 1.05,
          seed,
        })
      ),
    [frameW, frameH, colors.ink, portrait]
  );

  // Cursor glide: starts lower-right (62%, 108%), lands exact center (27.72%, 87.87%) at f38
  const cursorMove = interpolate(local, [12, 38], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const cursorX = interpolate(cursorMove, [0, 1], [62, sub.centerXPct]);
  const cursorY = interpolate(cursorMove, [0, 1], [108, sub.centerYPct]) - Math.sin(cursorMove * Math.PI) * 9;
  const clickDip =
    local >= 38 && local <= 46
      ? interpolate(local, [38, 41, 46], [1, 0.8, 1], CLAMP)
      : 1;
  const isSubscribed = local >= 42;
  const subPop = spring({
    frame: Math.max(0, local - 42),
    fps,
    config: {damping: 11, stiffness: 220, mass: 0.7},
  });

  // Ripple & starburst on click (38..62)
  const rippleProg = interpolate(local, [38, 62], [0, 1], {
    ...CLAMP,
    easing: Easing.out(Easing.cubic),
  });
  const bellSwing = isSubscribed
    ? Math.sin((local - 42) * 0.85) * 18 * Math.exp(-(local - 42) * 0.045)
    : 0;

  const cxPx = (sub.centerXPct / 100) * shotW;
  const cyPx = (sub.centerYPct / 100) * shotH;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: portrait ? 28 : 26,
        width: '100%',
      }}
    >
      {/* Header prompt */}
      <div style={{textAlign: 'center'}}>
        <SketchText
          progress={stageProgress(headerP, 0, 0.72)}
          style={{
            fontFamily: fonts.hand,
            fontSize: 28,
            letterSpacing: '0.1em',
            color: colors.inkMuted,
            textTransform: 'uppercase',
          }}
        >
          Enjoyed This Visual Breakdown?
        </SketchText>
        <SketchText
          as="h2"
          progress={stageProgress(headerP, 0.25, 1.0)}
          style={{
            margin: '4px 0 0',
            fontFamily: fonts.headline,
            fontSize: portrait ? 68 : 78,
            fontWeight: 700,
            color: colors.ink,
            lineHeight: 1.0,
          }}
        >
          Subscribe to <span style={{color: colors.red}}>Drawn Logic</span>
        </SketchText>
      </div>

      {/* Exact YouTube Channel Profile Screenshot inside Sketchbook Browser Mockup */}
      <div
        style={{
          position: 'relative',
          width: frameW,
          height: frameH,
          borderRadius: 16,
          padding: '42px 12px 12px 12px',
          boxSizing: 'border-box',
        }}
      >
        {/* Swept dark browser backing */}
        {frameSweepP > 0.001 ? (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundColor: '#0F0F0F',
              borderRadius: 16,
              pointerEvents: 'none',
              ...(frameClip ? {clipPath: frameClip} : {}),
            }}
          />
        ) : null}

        {/* Masking tape strips holding the browser screenshot onto sketchbook paper */}
        {tapeP > 0.001 ? (
          <>
            <div
              style={{
                position: 'absolute',
                top: -14,
                left: 86,
                width: 120,
                height: 24,
                backgroundColor: 'rgba(245, 232, 188, 0.88)',
                border: '1.5px solid rgba(31,35,40,0.22)',
                borderRadius: 2,
                transform: 'rotate(-3deg)',
                zIndex: 8,
                ...(tapeClip ? {clipPath: tapeClip} : {}),
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: -14,
                right: 86,
                width: 120,
                height: 24,
                backgroundColor: 'rgba(245, 232, 188, 0.88)',
                border: '1.5px solid rgba(31,35,40,0.22)',
                borderRadius: 2,
                transform: 'rotate(3deg)',
                zIndex: 8,
                ...(tapeClip ? {clipPath: tapeClip} : {}),
              }}
            />
          </>
        ) : null}

        {/* Browser top chrome bar */}
        <div
          style={{
            position: 'absolute',
            left: 12,
            right: 12,
            top: 8,
            height: 28,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            visibility: frameSweepP <= 0.001 ? 'hidden' : 'visible',
            ...(frameClip ? {clipPath: frameClip} : {}),
          }}
        >
          <div style={{display: 'flex', gap: 6}}>
            <span style={{width: 11, height: 11, borderRadius: '50%', backgroundColor: '#EF4444', display: 'inline-block'}} />
            <span style={{width: 11, height: 11, borderRadius: '50%', backgroundColor: '#F59E0B', display: 'inline-block'}} />
            <span style={{width: 11, height: 11, borderRadius: '50%', backgroundColor: '#10B981', display: 'inline-block'}} />
          </div>
          <div
            style={{
              flex: 1,
              backgroundColor: '#222222',
              borderRadius: 6,
              padding: '3px 12px',
              fontFamily: fonts.number,
              fontSize: 13,
              fontWeight: 700,
              color: '#E5E7EB',
              letterSpacing: '0.02em',
            }}
          >
            youtube.com/{DRAWN_LOGIC_BRAND.handle}
          </div>
        </div>

        {/* Exact User Screenshot Container */}
        <div
          style={{
            position: 'relative',
            width: shotW,
            height: shotH,
            borderRadius: 8,
            overflow: 'hidden',
            visibility: frameSweepP <= 0.001 ? 'hidden' : 'visible',
            ...(frameClip ? {clipPath: frameClip} : {}),
          }}
        >
          <Img
            src={staticFile(DRAWN_LOGIC_BRAND.channelProfileFile)}
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
            }}
          />

          {/* Before click: Amber curved pointer & TAP SUBSCRIBE badge */}
          {!isSubscribed && tapBadgeP > 0.001 ? (
            <div
              style={{
                position: 'absolute',
                left: `${sub.leftPct + sub.widthPct + 1.8}%`,
                top: `${sub.topPct + 0.5}%`,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                backgroundColor: colors.amber,
                color: colors.ink,
                border: `2.5px solid ${colors.ink}`,
                borderRadius: 8,
                padding: portrait ? '4px 10px' : '5px 14px',
                fontFamily: fonts.number,
                fontSize: portrait ? 16 : 19,
                fontWeight: 700,
                transform: `translateX(${(Math.sin(local * 0.35) * 4).toFixed(1)}px)`,
                whiteSpace: 'nowrap',
                ...(tapClip ? {clipPath: tapClip} : {}),
              }}
            >
              <SketchText as="span" progress={stageProgress(tapBadgeP, 0.25, 1.0)} style={{display: 'inline-block'}}>
                ← TAP SUBSCRIBE!
              </SketchText>
            </div>
          ) : null}

          {/* After click: Dark-mode YouTube "✓ Subscribed + Bell" pill covering original button */}
          {isSubscribed ? (
            <div
              style={{
                position: 'absolute',
                left: `${sub.leftPct - 0.5}%`,
                top: `${sub.topPct - 0.8}%`,
                height: `${sub.heightPct + 1.6}%`,
                minWidth: `${sub.widthPct + 7.2}%`,
                backgroundColor: '#272727',
                border: '2px solid rgba(255,255,255,0.22)',
                borderRadius: 999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: portrait ? 6 : 9,
                padding: portrait ? '0 14px' : '0 20px',
                transform: `scale(${(1.16 - 0.16 * Math.min(1.06, subPop)).toFixed(3)})`,
                transformOrigin: 'left center',
                whiteSpace: 'nowrap',
              }}
            >
              {/* Crisp Checkmark */}
              <svg width={portrait ? 18 : 22} height={portrait ? 18 : 22} viewBox="0 0 24 24" aria-hidden="true">
                <polyline
                  points="4,13 9,18 20,6"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={3.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span
                style={{
                  fontFamily: fonts.number,
                  fontSize: portrait ? 17 : 22,
                  fontWeight: 700,
                  color: '#FFFFFF',
                }}
              >
                Subscribed
              </span>
              {/* Golden ringing bell */}
              <svg
                width={portrait ? 20 : 24}
                height={portrait ? 20 : 24}
                viewBox="0 0 24 24"
                style={{transform: `rotate(${bellSwing.toFixed(1)}deg)`, transformOrigin: '12px 3px'}}
                aria-hidden="true"
              >
                <path
                  d="M12 3 C8 3 6 6 6 10 L6 14 L4 17 L20 17 L18 14 L18 10 C18 6 16 3 12 3 Z"
                  fill={colors.amber}
                  stroke="#FFFFFF"
                  strokeWidth={1.6}
                  strokeLinejoin="round"
                />
                <circle cx={12} cy={19.5} r={2.2} fill={colors.amber} />
              </svg>
            </div>
          ) : null}

          {/* Ripple ring & 6 golden starburst rays on click */}
          {rippleProg > 0.01 && rippleProg < 0.99 ? (
            <svg
              width={shotW}
              height={shotH}
              viewBox={`0 0 ${shotW} ${shotH}`}
              style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
              aria-hidden="true"
            >
              <circle
                cx={cxPx}
                cy={cyPx}
                r={14 + rippleProg * 78}
                fill="none"
                stroke={colors.amber}
                strokeWidth={5 * (1 - rippleProg)}
                opacity={1 - rippleProg}
              />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const r1 = 22 + rippleProg * 42;
                const r2 = 34 + rippleProg * 68;
                return (
                  <line
                    key={deg}
                    x1={cxPx + Math.cos(rad) * r1}
                    y1={cyPx + Math.sin(rad) * r1}
                    x2={cxPx + Math.cos(rad) * r2}
                    y2={cyPx + Math.sin(rad) * r2}
                    stroke={deg % 120 === 0 ? colors.red : colors.amber}
                    strokeWidth={4}
                    strokeLinecap="round"
                    opacity={1 - rippleProg}
                  />
                );
              })}
            </svg>
          ) : null}

          {/* Animated hand-drawn mouse cursor */}
          {local >= 12 ? (
            <svg
              width={portrait ? 38 : 48}
              height={portrait ? 44 : 54}
              viewBox="0 0 40 46"
              style={{
                position: 'absolute',
                left: `${cursorX.toFixed(2)}%`,
                top: `${cursorY.toFixed(2)}%`,
                transform: `translate(-4px, -4px) scale(${clickDip.toFixed(3)})`,
                pointerEvents: 'none',
                zIndex: 12,
              }}
              aria-hidden="true"
            >
              <path
                d="M 4 3 L 4 36 L 12 28 L 19 42 L 25 39 L 18 25 L 30 25 Z"
                fill="#FFFFFF"
                stroke={colors.ink}
                strokeWidth={3}
                strokeLinejoin="round"
              />
            </svg>
          ) : null}
        </div>

        {/* Hand-drawn RoughJS outer border */}
        <svg
          width={frameW}
          height={frameH}
          viewBox={`0 0 ${frameW} ${frameH}`}
          style={{position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 5}}
          aria-hidden="true"
        >
          <SketchPathGroup
            strokePaths={borderVariants[boilSeed].strokePaths}
            progress={borderP}
          />
        </svg>
      </div>

      {/* Bottom Brand Sign-Off Strip with Official Logo + Up Next Teaser */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: portrait ? 'wrap' : 'nowrap',
          gap: portrait ? 18 : 28,
          visibility: bottomP <= 0.001 ? 'hidden' : 'visible',
          ...(bottomClip ? {clipPath: bottomClip} : {}),
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            backgroundColor: colors.cardBg,
            border: `3px solid ${colors.ink}`,
            borderRadius: 999,
            padding: '10px 26px 10px 12px',
          }}
        >
          <Img
            src={staticFile(DRAWN_LOGIC_BRAND.logoFile)}
            style={{
              width: portrait ? 58 : 66,
              height: portrait ? 58 : 66,
              borderRadius: '50%',
              border: `2.5px solid ${colors.ink}`,
              objectFit: 'cover',
            }}
          />
          <div>
            <SketchText progress={stageProgress(bottomP, 0.15, 0.85)} style={{fontFamily: fonts.number, fontSize: portrait ? 24 : 26, fontWeight: 700, color: colors.ink, lineHeight: 1.05}}>
              {DRAWN_LOGIC_BRAND.name} <span style={{color: colors.inkMuted, fontSize: 18}}>{DRAWN_LOGIC_BRAND.handle}</span>
            </SketchText>
            <SketchText progress={stageProgress(bottomP, 0.3, 1.0)} style={{fontFamily: fonts.hand, fontSize: portrait ? 20 : 22, color: colors.inkMuted}}>
              New visual explainers every week
            </SketchText>
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#FEF3C7',
            border: `3px solid ${colors.ink}`,
            borderRadius: 10,
            padding: '12px 22px',
            fontFamily: fonts.hand,
            fontSize: portrait ? 22 : 26,
            fontWeight: 700,
            color: colors.ink,
          }}
        >
          <SketchText as="span" progress={stageProgress(bottomP, 0.35, 1.0)} style={{display: 'inline-block'}}>
            UP NEXT: <span style={{color: colors.red}}>&ldquo;0% Interest&rdquo; BNPL →</span>
          </SketchText>
        </div>
      </div>
    </div>
  );
};
