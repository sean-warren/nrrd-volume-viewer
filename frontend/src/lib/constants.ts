import type { ColormapType, NoiseType } from "../types/volume";

export const MAX_RAY_STEPS = 2500;

export const COLORMAP_INDEX: Record<ColormapType, number> = {
  grayscale: 0,
  turbo: 1,
  viridis: 2,
  plasma: 3,
};

export const NOISE_TYPE_INDEX: Record<NoiseType, number> = {
  hash: 0,
  ign: 1,
  blue: 2,
  hybrid: 3,
  wang: 4,
};
