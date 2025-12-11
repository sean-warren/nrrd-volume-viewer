import type {
  CropBox,
  JitterMethod,
  MacroCellSize,
  RenderingSettings,
  StepSizeMultiplier,
  ViewportId,
  ViewportState,
  VolumeAttributes,
  VolumeFilter,
  VolumeId,
  VolumeState,
} from "shared/types";
import { create } from "zustand";

interface VolumeStore {
  // Entity collections
  volumes: Record<VolumeId, VolumeState>;
  viewports: Record<ViewportId, ViewportState>;

  // Global rendering settings
  renderingSettings: RenderingSettings;

  // Active selections
  activeVolumeId: VolumeId | null;
  activeViewportId: ViewportId | null;

  // Loading state
  loadingVolume: boolean;

  // Camera state (for ViewCube sync)
  cameraQuaternion: [number, number, number, number];
  targetCameraQuaternion: [number, number, number, number] | null;
  targetZoom: number | null;

  // Volume actions
  addVolume: (volume: VolumeState) => void;
  setLoadingVolume: (loading: boolean) => void;
  updateVolume: (id: VolumeId, partial: Partial<VolumeState>) => void;
  updateVolumeAttributes: (
    id: VolumeId,
    attributes: Partial<VolumeAttributes>
  ) => void;
  setActiveVolume: (id: VolumeId | null) => void;
  removeVolume: (id: VolumeId) => void;

  // Viewport actions
  addViewport: (viewport: ViewportState) => void;
  updateViewport: (id: ViewportId, partial: Partial<ViewportState>) => void;
  setActiveViewport: (id: ViewportId | null) => void;

  // Rendering settings actions
  setJitterMethod: (method: JitterMethod) => void;
  setStepSizeMultiplier: (multiplier: StepSizeMultiplier) => void;
  setVolumeFilter: (filter: VolumeFilter) => void;
  setOccupancySkipping: (enabled: boolean) => void;
  setOccupancyDebugMode: (enabled: boolean) => void;
  setMacroCellSize: (size: MacroCellSize) => void;
  setAdaptiveStepping: (enabled: boolean) => void;
  setCropBox: (cropBox: CropBox) => void;
  updateCropBox: (partial: Partial<CropBox>) => void;

  // Camera actions
  setCameraQuaternion: (q: [number, number, number, number]) => void;
  setTargetCameraQuaternion: (
    q: [number, number, number, number] | null
  ) => void;
  setTargetZoom: (zoom: number | null) => void;
}

export const defaultAttributes: VolumeAttributes = {
  opacity: 0.8,
  rangeMin: 0.5,
  rangeMax: 1.0,
  colormap: "turbo",
  colormapMin: 0,
  colormapMax: 1,
};

export const defaultCropBox: CropBox = {
  enabled: false,
  center: [0.5, 0.5, 0.5],
  orientation: [1, 0, 0, 0], // Identity quaternion (w, x, y, z)
  extents: [1, 1, 1],
};

export const defaultRenderingSettings: RenderingSettings = {
  jitterMethod: "wang_hash",
  stepSizeMultiplier: 1,
  volumeFilter: "linear",
  occupancySkipping: true,
  occupancyDebugMode: false,
  macroCellSize: 16,
  adaptiveStepping: true,
  cropBox: defaultCropBox,
};

export const generateVolumeId = (): VolumeId =>
  `volume_${crypto.randomUUID().slice(0, 8)}`;

export const generateViewportId = (): ViewportId =>
  `viewport_${crypto.randomUUID().slice(0, 8)}`;

export const useVolumeStore = create<VolumeStore>((set) => ({
  volumes: {},
  viewports: {},
  renderingSettings: defaultRenderingSettings,
  activeVolumeId: null,
  activeViewportId: null,
  loadingVolume: false,
  cameraQuaternion: [0, 0, 0, 1], // Identity quaternion [x, y, z, w]
  targetCameraQuaternion: null,
  targetZoom: null,

  addVolume: (volume) =>
    set((state) => ({
      volumes: { ...state.volumes, [volume.id]: volume },
      activeVolumeId: state.activeVolumeId ?? volume.id,
    })),

  setLoadingVolume: (loading) => set({ loadingVolume: loading }),

  updateVolume: (id, partial) =>
    set((state) => ({
      volumes: {
        ...state.volumes,
        [id]: { ...state.volumes[id], ...partial },
      },
    })),

  updateVolumeAttributes: (id, attributes) =>
    set((state) => ({
      volumes: {
        ...state.volumes,
        [id]: {
          ...state.volumes[id],
          attributes: { ...state.volumes[id].attributes, ...attributes },
        },
      },
    })),

  setActiveVolume: (id) => set({ activeVolumeId: id }),

  removeVolume: (id) =>
    set((state) => {
      const { [id]: _removedVolume, ...remaining } = state.volumes;
      return {
        volumes: remaining,
        activeVolumeId:
          state.activeVolumeId === id ? null : state.activeVolumeId,
      };
    }),

  addViewport: (viewport) =>
    set((state) => ({
      viewports: { ...state.viewports, [viewport.id]: viewport },
      activeViewportId: state.activeViewportId ?? viewport.id,
    })),

  updateViewport: (id, partial) =>
    set((state) => ({
      viewports: {
        ...state.viewports,
        [id]: { ...state.viewports[id], ...partial },
      },
    })),

  setActiveViewport: (id) => set({ activeViewportId: id }),

  setJitterMethod: (method) =>
    set((state) => ({
      renderingSettings: { ...state.renderingSettings, jitterMethod: method },
    })),

  setStepSizeMultiplier: (multiplier) =>
    set((state) => ({
      renderingSettings: {
        ...state.renderingSettings,
        stepSizeMultiplier: multiplier,
      },
    })),

  setVolumeFilter: (filter) =>
    set((state) => ({
      renderingSettings: {
        ...state.renderingSettings,
        volumeFilter: filter,
      },
    })),

  setOccupancySkipping: (enabled) =>
    set((state) => ({
      renderingSettings: {
        ...state.renderingSettings,
        occupancySkipping: enabled,
      },
    })),

  setOccupancyDebugMode: (enabled) =>
    set((state) => ({
      renderingSettings: {
        ...state.renderingSettings,
        occupancyDebugMode: enabled,
      },
    })),

  setMacroCellSize: (size) =>
    set((state) => ({
      renderingSettings: {
        ...state.renderingSettings,
        macroCellSize: size,
      },
    })),

  setAdaptiveStepping: (enabled) =>
    set((state) => ({
      renderingSettings: {
        ...state.renderingSettings,
        adaptiveStepping: enabled,
      },
    })),

  setCropBox: (cropBox) =>
    set((state) => ({
      renderingSettings: {
        ...state.renderingSettings,
        cropBox,
      },
    })),

  updateCropBox: (partial) =>
    set((state) => ({
      renderingSettings: {
        ...state.renderingSettings,
        cropBox: {
          ...state.renderingSettings.cropBox,
          ...partial,
        },
      },
    })),

  setCameraQuaternion: (q) => set({ cameraQuaternion: q }),
  setTargetCameraQuaternion: (q) => set({ targetCameraQuaternion: q }),
  setTargetZoom: (zoom) => set({ targetZoom: zoom }),
}));
