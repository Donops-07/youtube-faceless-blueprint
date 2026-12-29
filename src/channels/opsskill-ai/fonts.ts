import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadJetBrainsMono} from '@remotion/google-fonts/JetBrainsMono';
import {loadFont as loadSpaceGrotesk} from '@remotion/google-fonts/SpaceGrotesk';

const inter = loadInter('normal', {
  weights: ['400', '600', '700'],
  subsets: ['latin'],
});

const spaceGrotesk = loadSpaceGrotesk('normal', {
  weights: ['700'],
  subsets: ['latin'],
});

const jetBrainsMono = loadJetBrainsMono('normal', {
  weights: ['500', '700'],
  subsets: ['latin'],
});

export const OPSSKILL_FONTS = {
  sans: inter.fontFamily,
  display: spaceGrotesk.fontFamily,
  mono: jetBrainsMono.fontFamily,
} as const;
