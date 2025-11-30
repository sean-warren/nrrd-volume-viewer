import type {
  JitterMethod,
  RenderingSettings,
  StepSizeMultiplier,
  ViewportId,
  ViewportState,
  VolumeAppearance,
  VolumeFilter,
  VolumeId,
  VolumeState,
} from "types";
import { create } from "zustand";

interface VolumeStore {
  // Entity collections
  volumes: Record<VolumeId, VolumeState>;
  viewports: Record<ViewportId, ViewportState>;

  // Global rendering settings
  renderingSettings: RenderingSettings;

  // Interaction state (for quality degradation during camera movement)
  isInteracting: boolean;

  // Active selections
  activeVolumeId: VolumeId | null;
  activeViewportId: ViewportId | null;

  // Volume actions
  addVolume: (volume: VolumeState) => void;
  updateVolume: (id: VolumeId, partial: Partial<VolumeState>) => void;
  updateVolumeAppearance: (
    id: VolumeId,
    appearance: Partial<VolumeAppearance>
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
  setAdaptiveQuality: (enabled: boolean) => void;
  setVolumeFilter: (filter: VolumeFilter) => void;
  setOccupancySkipping: (enabled: boolean) => void;
  setOccupancyDebugMode: (enabled: boolean) => void;
  setIsInteracting: (isInteracting: boolean) => void;
}

export const defaultAppearance: VolumeAppearance = {
  opacity: 0.8,
  rangeMin: 0.5,
  rangeMax: 1.0,
  colormap: "turbo",
};

export const defaultRenderingSettings: RenderingSettings = {
  jitterMethod: "ign",
  stepSizeMultiplier: 1,
  adaptiveQuality: true,
  volumeFilter: "linear",
  occupancySkipping: true,
  occupancyDebugMode: false,
};

export const generateVolumeId = (): VolumeId =>
  `volume_${crypto.randomUUID().slice(0, 8)}`;

export const generateViewportId = (): ViewportId =>
  `viewport_${crypto.randomUUID().slice(0, 8)}`;

export const useVolumeStore = create<VolumeStore>((set) => ({
  volumes: {},
  viewports: {},
  renderingSettings: defaultRenderingSettings,
  isInteracting: false,
  activeVolumeId: null,
  activeViewportId: null,

  addVolume: (volume) =>
    set((state) => ({
      volumes: { ...state.volumes, [volume.id]: volume },
      activeVolumeId: state.activeVolumeId ?? volume.id,
    })),

  updateVolume: (id, partial) =>
    set((state) => ({
      volumes: {
        ...state.volumes,
        [id]: { ...state.volumes[id], ...partial },
      },
    })),

  updateVolumeAppearance: (id, appearance) =>
    set((state) => ({
      volumes: {
        ...state.volumes,
        [id]: {
          ...state.volumes[id],
          appearance: { ...state.volumes[id].appearance, ...appearance },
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

  setAdaptiveQuality: (enabled) =>
    set((state) => ({
      renderingSettings: {
        ...state.renderingSettings,
        adaptiveQuality: enabled,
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

  setIsInteracting: (isInteracting) => set({ isInteracting }),
}));
