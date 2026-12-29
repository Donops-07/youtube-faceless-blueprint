import React from 'react';
import {Img, staticFile} from 'remotion';
import {OPSSKILL_FONTS} from '../fonts';
import {OPSSKILL_THEME} from '../theme';

interface OpsSkillBrandMarkProps {
  readonly size?: number;
  readonly showWordmark?: boolean;
  readonly opacity?: number;
}

export const OpsSkillBrandMark: React.FC<OpsSkillBrandMarkProps> = ({
  size = 40,
  showWordmark = true,
  opacity = 0.85,
}) => {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: Math.round(size * 0.34),
        opacity,
      }}
    >
      <Img
        src={staticFile('opsskill-ai/brand/logo.png')}
        alt="OpsSkill AI logo"
        style={{
          width: size,
          height: size,
          objectFit: 'contain',
          display: 'block',
        }}
      />
      {showWordmark ? (
        <span
          style={{
            fontFamily: OPSSKILL_FONTS.mono,
            fontSize: Math.max(18, Math.round(size * 0.56)),
            fontWeight: 700,
            letterSpacing: '0.18em',
            color: OPSSKILL_THEME.colors.textPrimary,
            textTransform: 'uppercase',
            lineHeight: 1,
          }}
        >
          OPSSKILL AI
        </span>
      ) : null}
    </div>
  );
};
