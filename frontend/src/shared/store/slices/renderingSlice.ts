import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  CropBox,
  JitterMethod,
  MacroCellSize,
  RenderingSettings,
  StepSizeMultiplier,
  VolumeFilter,
} from "shared/types";

export const defaultCropBox: CropBox = {
  enabled: false,
  showBounds: false,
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

export const renderingSlice = createSlice({
  name: "rendering",
  initialState: defaultRenderingSettings,
  reducers: {
    setJitterMethod: (state, action: PayloadAction<JitterMethod>) => {
      state.jitterMethod = action.payload;
    },

    setStepSizeMultiplier: (
      state,
      action: PayloadAction<StepSizeMultiplier>
    ) => {
      state.stepSizeMultiplier = action.payload;
    },

    setVolumeFilter: (state, action: PayloadAction<VolumeFilter>) => {
      state.volumeFilter = action.payload;
    },

    setOccupancySkipping: (state, action: PayloadAction<boolean>) => {
      state.occupancySkipping = action.payload;
    },

    setOccupancyDebugMode: (state, action: PayloadAction<boolean>) => {
      state.occupancyDebugMode = action.payload;
    },

    setMacroCellSize: (state, action: PayloadAction<MacroCellSize>) => {
      state.macroCellSize = action.payload;
    },

    setAdaptiveStepping: (state, action: PayloadAction<boolean>) => {
      state.adaptiveStepping = action.payload;
    },

    setCropBox: (state, action: PayloadAction<CropBox>) => {
      state.cropBox = action.payload;
    },

    updateCropBox: (state, action: PayloadAction<Partial<CropBox>>) => {
      state.cropBox = { ...state.cropBox, ...action.payload };
    },
  },
});

export const {
  setJitterMethod,
  setStepSizeMultiplier,
  setVolumeFilter,
  setOccupancySkipping,
  setOccupancyDebugMode,
  setMacroCellSize,
  setAdaptiveStepping,
  setCropBox,
  updateCropBox,
} = renderingSlice.actions;

export const selectRenderingSettings = (state: { rendering: RenderingSettings }) =>
  state.rendering;

export const selectJitterMethod = (state: { rendering: RenderingSettings }) =>
  state.rendering.jitterMethod;

export const selectStepSizeMultiplier = (state: { rendering: RenderingSettings }) =>
  state.rendering.stepSizeMultiplier;

export const selectVolumeFilter = (state: { rendering: RenderingSettings }) =>
  state.rendering.volumeFilter;

export const selectOccupancySkipping = (state: { rendering: RenderingSettings }) =>
  state.rendering.occupancySkipping;

export const selectOccupancyDebugMode = (state: { rendering: RenderingSettings }) =>
  state.rendering.occupancyDebugMode;

export const selectMacroCellSize = (state: { rendering: RenderingSettings }) =>
  state.rendering.macroCellSize;

export const selectAdaptiveStepping = (state: { rendering: RenderingSettings }) =>
  state.rendering.adaptiveStepping;

export const selectCropBox = (state: { rendering: RenderingSettings }) =>
  state.rendering.cropBox;

export default renderingSlice.reducer;
