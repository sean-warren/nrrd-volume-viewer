import { DataTexture } from "three";
import { clampByte, createRGBALUTTexture, LUT_SIZE } from "./lib";

const grayscaleColor = (t: number): [number, number, number] => [t, t, t];

const turboColor = (t: number): [number, number, number] => {
  const r =
    0.13572138 +
    t *
      (4.6153926 +
        t *
          (-42.66032258 +
            t * (132.13108234 + t * (-152.94239396 + t * 59.28637943))));
  const g =
    0.09140261 +
    t *
      (2.19418839 +
        t *
          (4.84296658 +
            t * (-14.18503333 + t * (4.27729857 + t * 2.82956604))));
  const b =
    0.1066733 +
    t *
      (12.64194608 +
        t *
          (-60.58204836 +
            t * (110.36276771 + t * (-89.90310912 + t * 27.34824973))));
  return [r, g, b];
};

const viridisColor = (t: number): [number, number, number] => {
  const r = 0.267004 + t * (0.003991 + t * (0.226233 + t * 0.503017));
  const g = 0.004874 + t * (0.387842 + t * (0.475352 + t * 0.131906));
  const b = 0.329415 + t * (0.175114 + t * (-0.897211 + t * 0.392659));
  return [r, g, b];
};

const plasmaColor = (t: number): [number, number, number] => {
  const r = 0.050383 + t * (2.028152 + t * (-1.312016 + t * 0.233643));
  const g = 0.029803 + t * (0.065983 + t * (1.40252 + t * -0.498307));
  const b = 0.527975 + t * (1.34752 + t * (-3.548648 + t * 1.673126));
  return [r, g, b];
};

const COLOR_FUNCTIONS = {
  grayscale: grayscaleColor,
  turbo: turboColor,
  viridis: viridisColor,
  plasma: plasmaColor,
} as const;

export type ColormapName = keyof typeof COLOR_FUNCTIONS;

/**
 * Get RGB color for a colormap at a given position.
 * @param name - The colormap name
 * @param t - Normalized position [0, 1]
 * @returns RGB values in [0, 255] range
 */
export function getColormapColor(
  name: ColormapName,
  t: number
): [number, number, number] {
  const [r, g, b] = COLOR_FUNCTIONS[name](t);
  return [clampByte(r * 255), clampByte(g * 255), clampByte(b * 255)];
}

// Texture generation functions
const createColormapTexture = (
  colorFn: (t: number) => [number, number, number]
): DataTexture => {
  const data = new Uint8Array(LUT_SIZE * 4);
  for (let i = 0; i < LUT_SIZE; i++) {
    const offset = i * 4;
    const t = i / 255;
    const [r, g, b] = colorFn(t);
    data[offset] = clampByte(r * 255);
    data[offset + 1] = clampByte(g * 255);
    data[offset + 2] = clampByte(b * 255);
    data[offset + 3] = 255;
  }
  return createRGBALUTTexture(data);
};

export const COLORMAPS = {
  grayscale: () => createColormapTexture(grayscaleColor),
  turbo: () => createColormapTexture(turboColor),
  viridis: () => createColormapTexture(viridisColor),
  plasma: () => createColormapTexture(plasmaColor),
} as const;
