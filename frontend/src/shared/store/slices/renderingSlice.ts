import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  JitterMethod,
  MacroCellSize,
  StepSizeMultiplier,
  VolumeFilter,
} from "shared/types/viewport";
import type { CropBoxSettings } from "shared/types/document";

/**
 * Global rendering technique settings.
 * These control quality/performance tradeoffs and apply to all volume rendering.
 * Per-object appearance settings (colormap, opacity, cropBox) live on DocumentObject.
 */
export interface RenderingTechniqueSettings {
  jitterMethod: JitterMethod;
  stepSizeMultiplier: StepSizeMultiplier;
  volumeFilter: VolumeFilter;
  occupancySkipping: boolean;
  occupancyDebugMode: boolean;
  macroCellSize: MacroCellSize;
  adaptiveStepping: boolean;
  /** @deprecated Use document.settings.cropBox instead */
  cropBox: CropBoxSettings;
}

/** @deprecated Use defaultCropBoxSettings from document.ts */
export const defaultCropBox: CropBoxSettings = {
  enabled: false,
  showBounds: false,
  center: [0.5, 0.5, 0.5],
  orientation: [1, 0, 0, 0],
  extents: [1, 1, 1],
};

export const defaultRenderingSettings: RenderingTechniqueSettings = {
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

    /** @deprecated Use updateVolumeSettings with cropBox */
    setCropBox: (state, action: PayloadAction<CropBoxSettings>) => {
      state.cropBox = action.payload;
    },

    /** @deprecated Use updateVolumeSettings with cropBox */
    updateCropBox: (state, action: PayloadAction<Partial<CropBoxSettings>>) => {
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

// Selectors
type StateWithRendering = { rendering: RenderingTechniqueSettings };

export const selectRenderingSettings = (state: StateWithRendering) =>
  state.rendering;

export const selectJitterMethod = (state: StateWithRendering) =>
  state.rendering.jitterMethod;

export const selectStepSizeMultiplier = (state: StateWithRendering) =>
  state.rendering.stepSizeMultiplier;

export const selectVolumeFilter = (state: StateWithRendering) =>
  state.rendering.volumeFilter;

export const selectOccupancySkipping = (state: StateWithRendering) =>
  state.rendering.occupancySkipping;

export const selectOccupancyDebugMode = (state: StateWithRendering) =>
  state.rendering.occupancyDebugMode;

export const selectMacroCellSize = (state: StateWithRendering) =>
  state.rendering.macroCellSize;

export const selectAdaptiveStepping = (state: StateWithRendering) =>
  state.rendering.adaptiveStepping;

/** @deprecated Use document.settings.cropBox instead */
export const selectCropBox = (state: StateWithRendering) =>
  state.rendering.cropBox;

export default renderingSlice.reducer;
