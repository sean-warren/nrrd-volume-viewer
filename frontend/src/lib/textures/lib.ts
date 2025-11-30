import {
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  RedFormat,
  RGBAFormat,
  UnsignedByteType,
} from "three";

/** LUT = Lookup Table. Standard 256 entries for 8-bit indexed color/opacity. */
export const LUT_SIZE = 256;
/**
 * Creates a 1x256 DataTexture for use as a lookup table (LUT).
 * Only accepts Uint8Array data of length LUT_SIZE * 4.
 */
export function createRGBALUTTexture(data: Uint8Array): DataTexture {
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

export function createAlphaLUTTexture(data: Uint8Array): DataTexture {
  if (data.length !== 256) {
    throw new Error("Data must be a Uint8Array of length 256");
  }
  const texture = new DataTexture(
    data,
    LUT_SIZE,
    1,
    RedFormat,
    UnsignedByteType
  );
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

export function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}
