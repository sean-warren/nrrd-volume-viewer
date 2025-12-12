import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { VolumeAttributes, VolumeId, VolumeState } from "shared/types";

export interface VolumesState {
  entities: Record<VolumeId, VolumeState>;
  activeId: VolumeId | null;
  loading: boolean;
}

export const defaultAttributes: VolumeAttributes = {
  opacity: 0.8,
  rangeMin: 0.5,
  rangeMax: 1.0,
  colormap: "turbo",
  colormapMin: 0,
  colormapMax: 1,
};

const initialState: VolumesState = {
  entities: {},
  activeId: null,
  loading: false,
};

export const volumesSlice = createSlice({
  name: "volumes",
  initialState,
  reducers: {
    addVolume: (state, action: PayloadAction<VolumeState>) => {
      const volume = action.payload;
      state.entities[volume.id] = volume;
      if (state.activeId === null) {
        state.activeId = volume.id;
      }
    },

    updateVolume: {
      reducer: (
        state,
        action: PayloadAction<{ id: VolumeId; changes: Partial<VolumeState> }>
      ) => {
        const { id, changes } = action.payload;
        if (state.entities[id]) {
          state.entities[id] = { ...state.entities[id], ...changes };
        }
      },
      prepare: (id: VolumeId, changes: Partial<VolumeState>) => ({
        payload: { id, changes },
      }),
    },

    updateVolumeAttributes: {
      reducer: (
        state,
        action: PayloadAction<{ id: VolumeId; attributes: Partial<VolumeAttributes> }>
      ) => {
        const { id, attributes } = action.payload;
        if (state.entities[id]) {
          state.entities[id].attributes = {
            ...state.entities[id].attributes,
            ...attributes,
          };
        }
      },
      prepare: (id: VolumeId, attributes: Partial<VolumeAttributes>) => ({
        payload: { id, attributes },
      }),
    },

    removeVolume: (state, action: PayloadAction<VolumeId>) => {
      const id = action.payload;
      delete state.entities[id];
      if (state.activeId === id) {
        state.activeId = null;
      }
    },

    setActiveVolume: (state, action: PayloadAction<VolumeId | null>) => {
      state.activeId = action.payload;
    },

    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
  },
});

export const {
  addVolume,
  updateVolume,
  updateVolumeAttributes,
  removeVolume,
  setActiveVolume,
  setLoading,
} = volumesSlice.actions;

export const selectVolumes = (state: { volumes: VolumesState }) =>
  state.volumes.entities;

export const selectVolumeById = (state: { volumes: VolumesState }, id: VolumeId) =>
  state.volumes.entities[id];

export const selectActiveVolumeId = (state: { volumes: VolumesState }) =>
  state.volumes.activeId;

export const selectActiveVolume = (state: { volumes: VolumesState }) => {
  const activeId = state.volumes.activeId;
  return activeId ? state.volumes.entities[activeId] : null;
};

export const selectLoadingVolume = (state: { volumes: VolumesState }) =>
  state.volumes.loading;

export const generateVolumeId = (): VolumeId =>
  `volume_${crypto.randomUUID().slice(0, 8)}`;

export default volumesSlice.reducer;
