import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ErrorBoundary} from '../../../components/ErrorBoundary';
import {OPSSKILL_THEME} from '../theme';
import {OpsSkillBrandMark} from './BrandMark';

export const OPSSKILL_STARTER_SPEC = {
  id: 'OpsSkillEp01Starter',
  width: OPSSKILL_THEME.layout.width,
  height: OPSSKILL_THEME.layout.height,
  fps: 30,
  durationInFrames: 150,
} as const;

export type OpsSkillStarterProps = {
  readonly channelLabel: string;
  readonly episodeLabel: string;
  readonly headline: string;
  readonly warningLabel: string;
  readonly statusLabel: string;
};

export const DEFAULT_OPSSKILL_STARTER_PROPS: OpsSkillStarterProps = {
  channelLabel: 'OPSSKILL AI',
  episodeLabel: 'EP01 • STARTER SLATE',
  headline: 'AUTOMATION PLAYBOOK READY',
  warningLabel: 'RAW AUDIO PENDING IN assets/opsskill-ai/ep01/',
  statusLabel: '1920×1080 • 30 FPS • CHARCOAL & EMERALD',
};

export function validateOpsSkillStarterProps(props: OpsSkillStarterProps): void {
  if (!props || typeof props !== 'object') {
    throw new Error('OpsSkillStarter props must be a defined object.');
  }
  const fields: readonly [string, string][] = [
    ['channelLabel', props.channelLabel],
    ['episodeLabel', props.episodeLabel],
    ['headline', props.headline],
    ['warningLabel', props.warningLabel],
    ['statusLabel', props.statusLabel],
  ];
  for (const [label, value] of fields) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`OpsSkillStarter ${label} must be a non-empty string.`);
    }
  }
}

const OpsSkillStarterScene: React.FC<OpsSkillStarterProps> = (props) => {
  validateOpsSkillStarterProps(props);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: OPSSKILL_THEME.colors.background,
        color: OPSSKILL_THEME.colors.textPrimary,
        fontFamily: OPSSKILL_THEME.fonts.sans,
      }}
    >
      <main
        aria-label="OpsSkill AI starter episode slate"
        style={{
          width: '100%',
          height: '100%',
          boxSizing: 'border-box',
          padding: `96px ${OPSSKILL_THEME.layout.paddingX}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: `2px solid ${OPSSKILL_THEME.colors.border}`,
            paddingBottom: 28,
          }}
        >
          <OpsSkillBrandMark size={44} opacity={1} />
          <span
            style={{
              fontFamily: OPSSKILL_THEME.fonts.mono,
              fontSize: 24,
              letterSpacing: '0.12em',
              color: OPSSKILL_THEME.colors.textMuted,
            }}
          >
            {props.episodeLabel}
          </span>
        </header>

        <section
          aria-label="Episode title and readiness notice"
          style={{
            backgroundColor: OPSSKILL_THEME.colors.surface,
            border: `2px solid ${OPSSKILL_THEME.colors.border}`,
            borderLeft: `8px solid ${OPSSKILL_THEME.colors.emerald}`,
            borderRadius: 16,
            padding: '64px 72px',
          }}
        >
          <h1
            style={{
              margin: '0 0 32px 0',
              fontSize: 78,
              fontWeight: 700,
              lineHeight: 1.1,
              color: OPSSKILL_THEME.colors.textPrimary,
            }}
          >
            {props.headline}
          </h1>
          <div
            role="status"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 14,
              padding: '14px 24px',
              borderRadius: 8,
              border: `2px solid ${OPSSKILL_THEME.colors.warningRed}`,
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              fontFamily: OPSSKILL_THEME.fonts.mono,
              fontSize: 24,
              color: OPSSKILL_THEME.colors.warningRed,
            }}
          >
            <span>!</span>
            <span>{props.warningLabel}</span>
          </div>
        </section>

        <footer
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            fontFamily: OPSSKILL_THEME.fonts.mono,
            fontSize: 22,
            letterSpacing: '0.14em',
            color: OPSSKILL_THEME.colors.textMuted,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              backgroundColor: OPSSKILL_THEME.colors.emerald,
            }}
          />
          <span>{props.statusLabel}</span>
        </footer>
      </main>
    </AbsoluteFill>
  );
};

export const OpsSkillStarter: React.FC<OpsSkillStarterProps> = (props) => {
  return (
    <ErrorBoundary>
      <OpsSkillStarterScene {...props} />
    </ErrorBoundary>
  );
};
