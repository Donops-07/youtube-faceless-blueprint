import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadJetBrainsMono} from '@remotion/google-fonts/JetBrainsMono';
import {loadFont as loadSpaceGrotesk} from '@remotion/google-fonts/SpaceGrotesk';

const spaceGrotesk = loadSpaceGrotesk('normal', {
  weights: ['500', '700'],
  subsets: ['latin'],
});

const inter = loadInter('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin'],
});

const jetBrainsMono = loadJetBrainsMono('normal', {
  weights: ['500', '700'],
  subsets: ['latin'],
});

export const AIRPLANE_THEME = {
  colors: {
    bg: '#0B1120',
    surface: '#0F172A',
    surfaceElevated: '#131F38',
    surfaceMuted: '#0D1528',
    gridMinor: 'rgba(56, 189, 248, 0.05)',
    gridMajor: 'rgba(56, 189, 248, 0.08)',
    border: 'rgba(56, 189, 248, 0.28)',
    borderSubtle: 'rgba(148, 163, 184, 0.22)',
    cyan: '#38BDF8',
    cyanDim: 'rgba(56, 189, 248, 0.14)',
    gold: '#FBBF24',
    goldDim: 'rgba(251, 191, 36, 0.14)',
    emerald: '#10B981',
    emeraldDim: 'rgba(16, 185, 129, 0.16)',
    offWhite: '#F8FAFC',
    secondary: '#CBD5E1',
    muted: '#94A3B8',
    red: '#EF4444',
    redDim: 'rgba(239, 68, 68, 0.16)',
    unsold: '#1E293B',
  },
  fonts: {
    display: `${spaceGrotesk.fontFamily}, "Liberation Sans", "DejaVu Sans", system-ui, sans-serif`,
    sans: `${inter.fontFamily}, "Liberation Sans", "DejaVu Sans", system-ui, sans-serif`,
    mono: `${jetBrainsMono.fontFamily}, "Liberation Mono", "DejaVu Sans Mono", monospace`,
  },
  layout: {
    landscape: {
      width: 1920,
      height: 1080,
      marginX: 96,
      marginY: 64,
    },
    portrait: {
      width: 1080,
      height: 1920,
      marginX: 64,
      marginY: 110,
      bottomCaptionSafe: 250,
    },
  },
  fps: 30,
} as const;

export const TABULAR_NUMS = {
  fontVariantNumeric: 'tabular-nums' as const,
};

export const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};
