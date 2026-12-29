import {Config} from '@remotion/cli/config';

Config.setPublicDir('./public');
Config.setCodec('h264');
Config.setVideoImageFormat('png');
Config.setColorSpace('bt709');
Config.setPixelFormat('yuv420p');
Config.setOverwriteOutput(true);
Config.setConcurrency(1);
Config.setChromiumOpenGlRenderer('angle');
// Prevent SwiftShader/GPU 256px horizontal tile-strip corruption (remotion#11428)
// and lower peak VRAM/RAM usage on 8 GB laptops.
Config.setChromiumFlags({'disable-gpu-rasterization': true});
