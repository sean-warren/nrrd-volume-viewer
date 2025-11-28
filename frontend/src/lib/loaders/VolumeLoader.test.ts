import { describe, expect, it } from "vitest";
import { createVolumeTexture } from "./VolumeLoader";

describe("createVolumeTexture", () => {
  describe("texture creation", () => {
    it("should create a Data3DTexture with correct dimensions", () => {
      const data = new Uint8Array(4 * 3 * 2);
      const shape: [number, number, number] = [4, 3, 2];

      const texture = createVolumeTexture(data, shape);

      expect(texture.image.width).toBe(4);
      expect(texture.image.height).toBe(3);
      expect(texture.image.depth).toBe(2);
      expect(texture.image.data).toBe(data);
    });
  });
});
