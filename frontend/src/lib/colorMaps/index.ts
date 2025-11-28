import { LUT_SIZE } from "lib/volumeShader";
import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  RGBAFormat,
  UnsignedByteType,
} from "three";

/**
 * Creates a 1x256 DataTexture for use as a lookup table (LUT).
 * Only accepts Uint8Array data of length LUT_SIZE * 4.
 */
function createRGBALUTTexture(data: Uint8Array): DataTexture {
  if (data.length !== 256 * 4) {
    throw new Error("Data must be a Uint8Array of length 256 * 4");
  }
  const texture = new DataTexture(
    data,
    LUT_SIZE,
    1,
    RGBAFormat,
    UnsignedByteType
  );
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

const clampByte = (v: number): number =>
  Math.max(0, Math.min(255, Math.round(v)));

const grayscale = (): DataTexture => {
  const data = new Uint8Array(LUT_SIZE * 4);
  for (let i = 0; i < LUT_SIZE; i++) {
    const offset = i * 4;
    data[offset] = i;
    data[offset + 1] = i;
    data[offset + 2] = i;
    data[offset + 3] = 255;
  }
  return createRGBALUTTexture(data);
};

const turbo = (): DataTexture => {
  const data = new Uint8Array(LUT_SIZE * 4);
  for (let i = 0; i < LUT_SIZE; i++) {
    const offset = i * 4;
    const t = i / 255;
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
    data[offset] = clampByte(r * 255);
    data[offset + 1] = clampByte(g * 255);
    data[offset + 2] = clampByte(b * 255);
    data[offset + 3] = 255;
  }
  return createRGBALUTTexture(data);
};

const viridis = (): DataTexture => {
  const data = new Uint8Array(LUT_SIZE * 4);
  for (let i = 0; i < LUT_SIZE; i++) {
    const offset = i * 4;
    const t = i / 255;
    const r = 0.267004 + t * (0.003991 + t * (0.226233 + t * 0.503017));
    const g = 0.004874 + t * (0.387842 + t * (0.475352 + t * 0.131906));
    const b = 0.329415 + t * (0.175114 + t * (-0.897211 + t * 0.392659));
    data[offset] = clampByte(r * 255);
    data[offset + 1] = clampByte(g * 255);
    data[offset + 2] = clampByte(b * 255);
    data[offset + 3] = 255;
  }
  return createRGBALUTTexture(data);
};

const plasma = (): DataTexture => {
  const data = new Uint8Array(LUT_SIZE * 4);
  for (let i = 0; i < LUT_SIZE; i++) {
    const offset = i * 4;
    const t = i / 255;
    const r = 0.050383 + t * (2.028152 + t * (-1.312016 + t * 0.233643));
    const g = 0.029803 + t * (0.065983 + t * (1.40252 + t * -0.498307));
    const b = 0.527975 + t * (1.34752 + t * (-3.548648 + t * 1.673126));
    data[offset] = clampByte(r * 255);
    data[offset + 1] = clampByte(g * 255);
    data[offset + 2] = clampByte(b * 255);
    data[offset + 3] = 255;
  }
  return createRGBALUTTexture(data);
};

export const COLORMAPS = {
  grayscale,
  turbo,
  viridis,
  plasma,
} as const;

export type ColormapName = keyof typeof COLORMAPS;
