import {SKETCH_THEME} from './sketchTheme';
import {SKETCH_FONTS} from '../lib/sketchFonts';

export const DRAWN_AIRPLANE_THEME = {
  colors: {
    paper: SKETCH_THEME.colors.paper, // #F6F1E7
    cardBg: '#FBF8F1',
    cardAlt: '#F0E9DC',
    dotGrid: SKETCH_THEME.colors.dotGrid, // rgba(31, 35, 40, 0.08)
    ink: SKETCH_THEME.colors.ink, // #1F2328
    inkMuted: SKETCH_THEME.colors.inkMuted, // #4B5563
    pencil: 'rgba(31, 35, 40, 0.22)',
    amber: SKETCH_THEME.colors.amber, // #F59E0B
    amberHighlight: 'rgba(245, 158, 11, 0.34)',
    red: SKETCH_THEME.colors.red, // #DC2626
    redTint: 'rgba(220, 38, 38, 0.14)',
    green: SKETCH_THEME.colors.green, // #15803D
    greenTint: 'rgba(21, 128, 61, 0.12)',
    blue: '#1D4ED8',
    skyPen: '#0284C7',
    skyTint: 'rgba(2, 132, 199, 0.14)',
    tealPen: '#0D9488',
    indigoPen: '#4F46E5',
    orangePen: '#D97706',
    unsold: '#E5DFD3',
  },
  fonts: {
    headline: `${SKETCH_FONTS.headline}, "Liberation Sans", sans-serif`,
    hand: `${SKETCH_FONTS.hand}, "Liberation Sans", sans-serif`,
    number: `${SKETCH_FONTS.number}, "Liberation Sans", sans-serif`,
  },
  fps: 30,
} as const;

export const PAPER_BUCKET_COLORS: Record<'Q' | 'K' | 'M' | 'B' | 'Y' | 'UNSOLD', string> = {
  Q: '#0284C7', // blue marker
  K: '#0D9488', // teal marker
  M: '#4F46E5', // indigo marker
  B: '#D97706', // deep amber marker
  Y: '#F59E0B', // bright amber highlighter
  UNSOLD: '#E5DFD3', // faint pencil gray
};

export const TABULAR_NUMS = {
  fontVariantNumeric: 'tabular-nums' as const,
};

export const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};
