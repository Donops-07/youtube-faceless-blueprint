import React from 'react';
import {clamp01, getInkWriteClipPath} from '../../lib/drawEngine';

export interface SketchTextProps {
  readonly progress: number;
  readonly as?: 'div' | 'span' | 'h1' | 'h2' | 'p' | undefined;
  readonly slantPct?: number | undefined;
  readonly style?: React.CSSProperties | undefined;
  readonly className?: string | undefined;
  readonly children: React.ReactNode;
}

export const SketchText: React.FC<SketchTextProps> = ({
  progress,
  as = 'div',
  slantPct = 4,
  style,
  className,
  children,
}) => {
  const p = clamp01(progress);
  const clipPath = getInkWriteClipPath(p, slantPct);
  const mergedStyle: React.CSSProperties = {
    ...style,
    visibility: p <= 0.001 ? 'hidden' : (style?.visibility ?? 'visible'),
    ...(clipPath ? {clipPath} : {}),
  };

  const Tag = as;
  return (
    <Tag {...(className ? {className} : {})} style={mergedStyle}>
      {children}
    </Tag>
  );
};
