export const DRAWN_LOGIC_BRAND = {
  name: 'Drawn Logic',
  handle: '@drawnlogiclab',
  tagline: 'The Real Math Behind Everyday Systems',
  logoFile: 'drawn-logic/brand/drawn-logic-logo.png',
  channelProfileFile: 'drawn-logic/brand/channel_subscribe.png',
  // Exact measured pixel box on 1129x404 channel-profile.png: x=[256..370] (w=115), y=[331..379] (h=49)
  subscribeButton: {
    imgWidth: 1129,
    imgHeight: 404,
    leftPct: 22.67,
    topPct: 81.93,
    widthPct: 10.19,
    heightPct: 12.13,
    centerXPct: 27.72,
    centerYPct: 87.87,
  },
  voice: {
    engine: 'ptts',
    model: 'phonon-31m-en',
    license: 'Apache-2.0',
    lang: 'en',
    defaultVoice: 'Miles',
    sampleRate: 48000,
    targetLufs: -13.5,
    truePeakDb: -1.2,
    baseSeed: 140680,
  },
} as const;
