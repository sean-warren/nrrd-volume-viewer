import { LUT_SIZE } from "lib/volumeShader";
import { describe, expect, it } from "vitest";
import { COLORMAPS } from ".";

describe("transferFunction", () => {
  it("should create a DataTexture with correct dimensions", () => {
    const lut = COLORMAPS.grayscale();
    expect(lut.image.width).toBe(LUT_SIZE);
    expect(lut.image.height).toBe(1);
  });
});
