import React from 'react';
import {Audio, Sequence, staticFile, useVideoConfig} from 'remotion';

export type DrawnSfxFile =
  | 'sfx_paper_whoosh.wav'
  | 'sfx_pencil_draw.wav'
  | 'sfx_marker_swipe.wav'
  | 'sfx_pop.wav'
  | 'sfx_stamp.wav'
  | 'sfx_chime.wav'
  | 'sfx_alert_red.wav';

export interface SfxCueProps {
  readonly file: DrawnSfxFile;
  readonly from: number;
  readonly durationInFrames?: number;
  readonly volume?: number;
}

export const SfxCue: React.FC<SfxCueProps> = ({
  file,
  from,
  durationInFrames = 18,
  volume = 0.55,
}) => {
  const {durationInFrames: videoDuration} = useVideoConfig();
  const start = Math.round(from);
  if (start < 0 || start >= videoDuration) {
    return null;
  }
  const safeDur = Math.max(1, Math.min(durationInFrames, videoDuration - start));
  return (
    <Sequence from={start} durationInFrames={safeDur} layout="none">
      <Audio src={staticFile(`drawn-logic/audio/${file}`)} volume={volume} />
    </Sequence>
  );
};
