import type { VolumeState } from "shared/types";
import { beforeEach, describe, expect, it } from "vitest";
import {
  defaultAttributes,
  generateViewportId,
  generateVolumeId,
  useVolumeStore,
} from "./volumeStore";

const createTestVolume = (
  id: string,
  overrides?: Partial<VolumeState>
): VolumeState => ({
  id,
  name: "Test Volume",
  texture: null,
  shape: [100, 100, 100],
  voxelSize: 1.0,
  attributes: { ...defaultAttributes },
  ...overrides,
});

describe("volumeStore", () => {
  beforeEach(() => {
    useVolumeStore.setState({
      volumes: {},
      viewports: {},
      activeVolumeId: null,
      activeViewportId: null,
    });
  });

  describe("addVolume", () => {
    it("should add a volume and set it as active if first", () => {
      const volume = createTestVolume("vol_1");
      useVolumeStore.getState().addVolume(volume);

      const { volumes, activeVolumeId } = useVolumeStore.getState();
      expect(volumes["vol_1"]).toEqual(volume);
      expect(activeVolumeId).toBe("vol_1");
    });

    it("should not change activeVolumeId when adding subsequent volumes", () => {
      useVolumeStore.getState().addVolume(createTestVolume("vol_1"));
      useVolumeStore.getState().addVolume(createTestVolume("vol_2"));

      const { activeVolumeId, volumes } = useVolumeStore.getState();
      expect(activeVolumeId).toBe("vol_1");
      expect(Object.keys(volumes)).toHaveLength(2);
    });
  });

  describe("updateVolume", () => {
    it("should update volume properties while preserving others", () => {
      useVolumeStore.getState().addVolume(createTestVolume("vol_1"));
      useVolumeStore.getState().updateVolume("vol_1", { name: "Updated" });

      const { volumes } = useVolumeStore.getState();
      expect(volumes["vol_1"].name).toBe("Updated");
      expect(volumes["vol_1"].shape).toEqual([100, 100, 100]);
    });
  });

  describe("updateVolumeAppearance", () => {
    it("should update appearance properties while preserving others", () => {
      useVolumeStore.getState().addVolume(
        createTestVolume("vol_1", {
          attributes: {
            opacity: 0.8,
            rangeMin: 0.2,
            rangeMax: 0.9,
            colormap: "grayscale",
            colormapMin: 0,
            colormapMax: 1,
          },
        })
      );
      useVolumeStore
        .getState()
        .updateVolumeAttributes("vol_1", { opacity: 0.5, rangeMin: 0.1 });

      const { volumes } = useVolumeStore.getState();
      expect(volumes["vol_1"].attributes).toEqual({
        opacity: 0.5,
        rangeMin: 0.1,
        rangeMax: 0.9,
        colormap: "grayscale",
      });
    });
  });

  describe("setActiveVolume", () => {
    it("should set and clear the active volume", () => {
      useVolumeStore.getState().setActiveVolume("vol_1");
      expect(useVolumeStore.getState().activeVolumeId).toBe("vol_1");

      useVolumeStore.getState().setActiveVolume(null);
      expect(useVolumeStore.getState().activeVolumeId).toBeNull();
    });
  });

  describe("removeVolume", () => {
    it("should remove a volume from the store", () => {
      useVolumeStore.getState().addVolume(createTestVolume("vol_1"));
      useVolumeStore.getState().removeVolume("vol_1");

      expect(useVolumeStore.getState().volumes["vol_1"]).toBeUndefined();
    });

    it("should clear activeVolumeId only if the active volume is removed", () => {
      useVolumeStore.getState().addVolume(createTestVolume("vol_1"));
      useVolumeStore.getState().addVolume(createTestVolume("vol_2"));

      // Remove non-active volume
      useVolumeStore.getState().removeVolume("vol_2");
      expect(useVolumeStore.getState().activeVolumeId).toBe("vol_1");

      // Remove active volume
      useVolumeStore.getState().removeVolume("vol_1");
      expect(useVolumeStore.getState().activeVolumeId).toBeNull();
    });
  });
});

describe("ID generators", () => {
  it("should create IDs with correct prefixes", () => {
    expect(generateVolumeId()).toMatch(/^volume_[a-z0-9-]+$/);
    expect(generateViewportId()).toMatch(/^viewport_[a-z0-9-]+$/);
  });
});
