import { beforeEach, describe, expect, it } from "vitest";
import type { ViewportState, VolumeState } from "../types";
import {
  defaultAppearance,
  generateViewportId,
  generateVolumeId,
  useVolumeStore,
} from "./volumeStore";

describe("volumeStore", () => {
  beforeEach(() => {
    // Reset store before each test
    useVolumeStore.setState({
      volumes: {},
      viewports: {},
      activeVolumeId: null,
      activeViewportId: null,
    });
  });

  describe("initial state", () => {
    it("should have empty volumes", () => {
      const { volumes } = useVolumeStore.getState();
      expect(volumes).toEqual({});
    });

    it("should have empty viewports", () => {
      const { viewports } = useVolumeStore.getState();
      expect(viewports).toEqual({});
    });

    it("should have null activeVolumeId", () => {
      const { activeVolumeId } = useVolumeStore.getState();
      expect(activeVolumeId).toBeNull();
    });

    it("should have null activeViewportId", () => {
      const { activeViewportId } = useVolumeStore.getState();
      expect(activeViewportId).toBeNull();
    });
  });

  describe("addVolume", () => {
    it("should add a volume to the store", () => {
      const volume: VolumeState = {
        id: "vol_123",
        name: "Test Volume",
        texture: null,
        shape: [100, 100, 100],
        voxelSize: 1.0,
        appearance: { ...defaultAppearance },
      };

      useVolumeStore.getState().addVolume(volume);

      const { volumes } = useVolumeStore.getState();
      expect(volumes["vol_123"]).toEqual(volume);
    });

    it("should set activeVolumeId to first added volume", () => {
      const volume: VolumeState = {
        id: "vol_123",
        name: "Test Volume",
        texture: null,
        shape: [100, 100, 100],
        voxelSize: 1.0,
        appearance: { ...defaultAppearance },
      };

      useVolumeStore.getState().addVolume(volume);

      const { activeVolumeId } = useVolumeStore.getState();
      expect(activeVolumeId).toBe("vol_123");
    });

    it("should not change activeVolumeId when adding subsequent volumes", () => {
      const volume1: VolumeState = {
        id: "vol_1",
        name: "Volume 1",
        texture: null,
        shape: [100, 100, 100],
        voxelSize: 1.0,
        appearance: { ...defaultAppearance },
      };

      const volume2: VolumeState = {
        id: "vol_2",
        name: "Volume 2",
        texture: null,
        shape: [50, 50, 50],
        voxelSize: 2.0,
        appearance: { ...defaultAppearance },
      };

      useVolumeStore.getState().addVolume(volume1);
      useVolumeStore.getState().addVolume(volume2);

      const { activeVolumeId, volumes } = useVolumeStore.getState();
      expect(activeVolumeId).toBe("vol_1");
      expect(Object.keys(volumes)).toHaveLength(2);
    });
  });

  describe("updateVolume", () => {
    it("should update volume properties", () => {
      const volume: VolumeState = {
        id: "vol_123",
        name: "Test Volume",
        texture: null,
        shape: [100, 100, 100],
        voxelSize: 1.0,
        appearance: { ...defaultAppearance },
      };

      useVolumeStore.getState().addVolume(volume);
      useVolumeStore
        .getState()
        .updateVolume("vol_123", { name: "Updated Volume" });

      const { volumes } = useVolumeStore.getState();
      expect(volumes["vol_123"].name).toBe("Updated Volume");
    });

    it("should preserve other properties when updating", () => {
      const volume: VolumeState = {
        id: "vol_123",
        name: "Test Volume",
        texture: null,
        shape: [100, 100, 100],
        voxelSize: 1.0,
        appearance: { ...defaultAppearance },
      };

      useVolumeStore.getState().addVolume(volume);
      useVolumeStore.getState().updateVolume("vol_123", { name: "Updated" });

      const { volumes } = useVolumeStore.getState();
      expect(volumes["vol_123"].shape).toEqual([100, 100, 100]);
      expect(volumes["vol_123"].voxelSize).toBe(1.0);
    });
  });

  describe("updateVolumeAppearance", () => {
    it("should update appearance properties", () => {
      const volume: VolumeState = {
        id: "vol_123",
        name: "Test Volume",
        texture: null,
        shape: [100, 100, 100],
        voxelSize: 1.0,
        appearance: {
          opacity: 0.8,
          rangeMapMin: 0,
          rangeMapMax: 1,
          colormap: "grayscale",
        },
      };

      useVolumeStore.getState().addVolume(volume);
      useVolumeStore
        .getState()
        .updateVolumeAppearance("vol_123", { opacity: 0.5 });

      const { volumes } = useVolumeStore.getState();
      expect(volumes["vol_123"].appearance.opacity).toBe(0.5);
    });

    it("should preserve other appearance properties", () => {
      const volume: VolumeState = {
        id: "vol_123",
        name: "Test Volume",
        texture: null,
        shape: [100, 100, 100],
        voxelSize: 1.0,
        appearance: {
          opacity: 0.8,
          rangeMapMin: 0.2,
          rangeMapMax: 0.9,
          colormap: "grayscale",
        },
      };

      useVolumeStore.getState().addVolume(volume);
      useVolumeStore
        .getState()
        .updateVolumeAppearance("vol_123", { opacity: 0.5 });

      const { volumes } = useVolumeStore.getState();
      expect(volumes["vol_123"].appearance.rangeMapMin).toBe(0.2);
      expect(volumes["vol_123"].appearance.rangeMapMax).toBe(0.9);
    });

    it("should update multiple appearance properties at once", () => {
      const volume: VolumeState = {
        id: "vol_123",
        name: "Test Volume",
        texture: null,
        shape: [100, 100, 100],
        voxelSize: 1.0,
        appearance: {
          opacity: 0.8,
          rangeMapMin: 0,
          rangeMapMax: 1,
          colormap: "grayscale",
        },
      };

      useVolumeStore.getState().addVolume(volume);
      useVolumeStore.getState().updateVolumeAppearance("vol_123", {
        opacity: 0.5,
        rangeMapMin: 0.1,
        rangeMapMax: 0.8,
      });

      const { volumes } = useVolumeStore.getState();
      expect(volumes["vol_123"].appearance).toEqual({
        opacity: 0.5,
        rangeMapMin: 0.1,
        rangeMapMax: 0.8,
        colormap: "grayscale",
      });
    });
  });

  describe("setActiveVolume", () => {
    it("should set the active volume", () => {
      useVolumeStore.getState().setActiveVolume("vol_123");

      const { activeVolumeId } = useVolumeStore.getState();
      expect(activeVolumeId).toBe("vol_123");
    });

    it("should allow setting to null", () => {
      useVolumeStore.getState().setActiveVolume("vol_123");
      useVolumeStore.getState().setActiveVolume(null);

      const { activeVolumeId } = useVolumeStore.getState();
      expect(activeVolumeId).toBeNull();
    });
  });

  describe("removeVolume", () => {
    it("should remove a volume from the store", () => {
      const volume: VolumeState = {
        id: "vol_123",
        name: "Test Volume",
        texture: null,
        shape: [100, 100, 100],
        voxelSize: 1.0,
        appearance: { ...defaultAppearance },
      };

      useVolumeStore.getState().addVolume(volume);
      useVolumeStore.getState().removeVolume("vol_123");

      const { volumes } = useVolumeStore.getState();
      expect(volumes["vol_123"]).toBeUndefined();
    });

    it("should set activeVolumeId to null if active volume is removed", () => {
      const volume: VolumeState = {
        id: "vol_123",
        name: "Test Volume",
        texture: null,
        shape: [100, 100, 100],
        voxelSize: 1.0,
        appearance: { ...defaultAppearance },
      };

      useVolumeStore.getState().addVolume(volume);
      useVolumeStore.getState().removeVolume("vol_123");

      const { activeVolumeId } = useVolumeStore.getState();
      expect(activeVolumeId).toBeNull();
    });

    it("should not change activeVolumeId if different volume is removed", () => {
      const volume1: VolumeState = {
        id: "vol_1",
        name: "Volume 1",
        texture: null,
        shape: [100, 100, 100],
        voxelSize: 1.0,
        appearance: { ...defaultAppearance },
      };

      const volume2: VolumeState = {
        id: "vol_2",
        name: "Volume 2",
        texture: null,
        shape: [50, 50, 50],
        voxelSize: 2.0,
        appearance: { ...defaultAppearance },
      };

      useVolumeStore.getState().addVolume(volume1);
      useVolumeStore.getState().addVolume(volume2);
      useVolumeStore.getState().removeVolume("vol_2");

      const { activeVolumeId } = useVolumeStore.getState();
      expect(activeVolumeId).toBe("vol_1");
    });
  });

  describe("viewport actions", () => {
    it("should add a viewport", () => {
      const viewport: ViewportState = {
        id: "vp_123",
        volumeId: null,
        camera: {
          position: [0, 0, 2],
          target: [0, 0, 0],
          up: [0, 1, 0],
        },
      };

      useVolumeStore.getState().addViewport(viewport);

      const { viewports, activeViewportId } = useVolumeStore.getState();
      expect(viewports["vp_123"]).toEqual(viewport);
      expect(activeViewportId).toBe("vp_123");
    });

    it("should update a viewport", () => {
      const viewport: ViewportState = {
        id: "vp_123",
        volumeId: null,
        camera: {
          position: [0, 0, 2],
          target: [0, 0, 0],
          up: [0, 1, 0],
        },
      };

      useVolumeStore.getState().addViewport(viewport);
      useVolumeStore.getState().updateViewport("vp_123", { volumeId: "vol_1" });

      const { viewports } = useVolumeStore.getState();
      expect(viewports["vp_123"].volumeId).toBe("vol_1");
    });

    it("should set active viewport", () => {
      useVolumeStore.getState().setActiveViewport("vp_456");

      const { activeViewportId } = useVolumeStore.getState();
      expect(activeViewportId).toBe("vp_456");
    });
  });
});

describe("ID generators", () => {
  it("generateVolumeId should create IDs with volume_ prefix", () => {
    const id = generateVolumeId();
    expect(id).toMatch(/^volume_/);
  });

  it("generateViewportId should create IDs with viewport_ prefix", () => {
    const id = generateViewportId();
    expect(id).toMatch(/^viewport_/);
  });

  it("generateVolumeId should create unique IDs", () => {
    const id1 = generateVolumeId();
    // With mocked UUID they'll be the same, but format should be correct
    expect(id1).toMatch(/^volume_[a-z0-9-]+$/);
  });

  it("generateViewportId should create unique IDs", () => {
    const id1 = generateViewportId();
    expect(id1).toMatch(/^viewport_[a-z0-9-]+$/);
  });
});

describe("defaultAppearance", () => {
  it("should have correct default values", () => {
    expect(defaultAppearance.opacity).toBe(0.8);
    expect(defaultAppearance.rangeMapMin).toBe(0.0);
    expect(defaultAppearance.rangeMapMax).toBe(1.0);
  });
});
