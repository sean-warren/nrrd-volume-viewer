import type { DataTexture } from "three";
import type { ColormapName } from "types";
import { getColormapColor } from "./textures/colormaps";
import { createRGBALUTTexture, LUT_SIZE } from "./textures/lib";

export interface TransferFunctionParams {
  colormap: ColormapName;
  opacity: number;
  rangeMin: number;
  rangeMax: number;
}

export interface RGBASample {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * Core sampling function for the transfer function.
 * Used by both LUT generation and preview canvas rendering.
 *
 * @param params - Transfer function parameters
 * @param t - Normalized value [0, 1] to sample at
 * @returns RGBA values in [0, 255] range
 */
export function sampleTransferFunction(
  params: TransferFunctionParams,
  t: number
): RGBASample {
  const { colormap, opacity, rangeMin, rangeMax } = params;

  // Determine alpha based on window range
  const inWindow = t >= rangeMin && t <= rangeMax;
  const a = inWindow ? Math.round(opacity * 255) : 0;

  // Sample colormap at t position
  const [r, g, b] = getColormapColor(colormap, t);

  return { r, g, b, a };
}

/**
 * Generate a 256-entry RGBA transfer function LUT array.
 * Combines color and opacity into a single texture.
 *
 * @param params - Transfer function parameters
 * @returns Uint8Array of length 256*4 (RGBA format)
 */
export function generateTransferFunctionLUT(
  params: TransferFunctionParams
): Uint8Array {
  const data = new Uint8Array(LUT_SIZE * 4);

  for (let i = 0; i < LUT_SIZE; i++) {
    const t = i / 255;
    const sample = sampleTransferFunction(params, t);
    const offset = i * 4;
    data[offset] = sample.r;
    data[offset + 1] = sample.g;
    data[offset + 2] = sample.b;
    data[offset + 3] = sample.a;
  }

  return data;
}

/**
 * Create a Three.js DataTexture for the transfer function LUT.
 * Contains both color (RGB) and opacity (A) in a single texture.
 *
 * @param params - Transfer function parameters
 * @returns DataTexture suitable for use as uTransferFunction uniform
 */
export function createTransferFunctionTexture(
  params: TransferFunctionParams
): DataTexture {
  const data = generateTransferFunctionLUT(params);
  return createRGBALUTTexture(data);
}
