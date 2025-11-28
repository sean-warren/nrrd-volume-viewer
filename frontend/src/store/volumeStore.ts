import type {
  ViewportId,
  ViewportState,
  VolumeAppearance,
  VolumeId,
  VolumeState,
} from "types";
import { create } from "zustand";

interface VolumeStore {
  // Entity collections
  volumes: Record<VolumeId, VolumeState>;
  viewports: Record<ViewportId, ViewportState>;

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
}

// Default appearance values
export const defaultAppearance: VolumeAppearance = {
  opacity: 0.8,
  rangeMapMin: 0.0,
  rangeMapMax: 1.0,
  colormap: "grayscale",
};

export const generateVolumeId = (): VolumeId =>
  `volume_${crypto.randomUUID().slice(0, 8)}`;

export const generateViewportId = (): ViewportId =>
  `viewport_${crypto.randomUUID().slice(0, 8)}`;

export const useVolumeStore = create<VolumeStore>((set) => ({
  volumes: {},
  viewports: {},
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
}));
