import type { DataTexture } from "three";
import { createAlphaLUTTexture, LUT_SIZE } from "./lib";

/**
 * Creates a step function opacity map
 * The opacity is `opacity` inside the window and 0 outside the window
 *
 * @param min - The minimum value of the window [0, 1]
 * @param max - The maximum value of the window [0, 1]
 * @param opacity - The opacity inside the window [0, 1]
 * @returns A DataTexture with the opacity map
 */
const stepFunction = (
  min: number,
  max: number,
  opacity: number
): DataTexture => {
  const data = new Uint8Array(LUT_SIZE);
  for (let i = 0; i < LUT_SIZE; i++) {
    const value = i / LUT_SIZE;
    data[i] = value >= min && value <= max ? Math.round(opacity * 255) : 0;
  }
  return createAlphaLUTTexture(data);
};

export const OPACITYMAPS = {
  stepFunction,
} as const;

export type OpacityMapName = keyof typeof OPACITYMAPS;
