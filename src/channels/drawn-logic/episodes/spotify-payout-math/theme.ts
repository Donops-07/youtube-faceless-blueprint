import {loadFont as loadCaveat} from '@remotion/google-fonts/Caveat';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadJetBrainsMono} from '@remotion/google-fonts/JetBrainsMono';
import {loadFont as loadSpaceGrotesk} from '@remotion/google-fonts/SpaceGrotesk';
import type React from 'react';

const spaceGrotesk = loadSpaceGrotesk('normal', {
  weights: ['700'],
  subsets: ['latin'],
});

const inter = loadInter('normal', {
  weights: ['500', '600', '700', '800'],
  subsets: ['latin'],
});

const caveat = loadCaveat('normal', {
  weights: ['700'],
  subsets: ['latin'],
});

const jetBrainsMono = loadJetBrainsMono('normal', {
  weights: ['500', '700'],
  subsets: ['latin'],
});

export const SPOTIFY_THEME = {
  colors: {
    paper: '#F5F2EB',
    paperCard: '#FFFDF9',
    paperTint: '#EFECE3',
    dotGrid: 'rgba(24, 24, 27, 0.06)',
    ink: '#18181B',
    inkSecondary: '#3F3F46',
    inkMuted: '#52525B',
    spotifyGreen: '#1DB954',
    spotifyGreenDark: '#15803D',
    spotifyGreenWash: '#BBF7D0',
    forestGreen: '#15803D',
    slateBlue: '#1D4ED8',
    slateBlueWash: '#DBEAFE',
    amber: '#D97706',
    yellowMarker: '#FDE68A',
    crimson: '#DC2626',
    crimsonWash: '#FEE2E2',
  },
  fonts: {
    display: spaceGrotesk.fontFamily,
    sans: inter.fontFamily,
    hand: caveat.fontFamily,
    mono: jetBrainsMono.fontFamily,
  },
  type: {
    headlineHero: 84,
    headlineLarge: 72,
    headlineMedium: 64,
    cardLabel: 34,
    cardLabelMin: 32,
    body: 30,
    pill: 28,
  },
  layout: {
    width: 1920,
    height: 1080,
    fps: 30,
    dotGridSpacing: 28,
    paddingX: 96,
    paddingY: 72,
  },
} as const;

export const INK_SHADOW = '4px 4px 0 #18181B';
export const INK_SHADOW_SM = '3px 3px 0 #18181B';

export const ROUGH_DEFAULTS = {
  roughness: 1.4,
  strokeWidth: 2.5,
  bowing: 1.1,
} as const;

export const TABULAR_NUMS: React.CSSProperties = {
  fontVariantNumeric: 'tabular-nums',
};

export const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};
