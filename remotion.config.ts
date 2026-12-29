import {Config} from '@remotion/cli/config';

Config.setPublicDir('./public');
Config.setCodec('h264');
Config.setVideoImageFormat('png');
Config.setColorSpace('bt709');
Config.setPixelFormat('yuv420p');
Config.setOverwriteOutput(true);
Config.setConcurrency(1);
Config.setChromiumOpenGlRenderer('angle');
