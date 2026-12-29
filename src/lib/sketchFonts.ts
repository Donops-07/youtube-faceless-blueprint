import {loadFont as loadCaveat} from '@remotion/google-fonts/Caveat';
import {loadFont as loadPatrickHand} from '@remotion/google-fonts/PatrickHand';
import {loadFont as loadSpaceGrotesk} from '@remotion/google-fonts/SpaceGrotesk';

const caveat = loadCaveat('normal', {
  weights: ['700'],
  subsets: ['latin'],
});

const patrickHand = loadPatrickHand('normal', {
  weights: ['400'],
  subsets: ['latin'],
});

const spaceGrotesk = loadSpaceGrotesk('normal', {
  weights: ['700'],
  subsets: ['latin'],
});

export const SKETCH_FONTS = {
  headline: caveat.fontFamily,
  hand: patrickHand.fontFamily,
  number: spaceGrotesk.fontFamily,
} as const;
