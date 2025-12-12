import { configureStore } from "@reduxjs/toolkit";
import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from "react-redux";

import cameraReducer from "./slices/cameraSlice";
import renderingReducer from "./slices/renderingSlice";
import viewportsReducer from "./slices/viewportsSlice";
import volumesReducer from "./slices/volumesSlice";

export const store = configureStore({
  reducer: {
    camera: cameraReducer,
    volumes: volumesReducer,
    viewports: viewportsReducer,
    rendering: renderingReducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware(),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

// Camera
export {
  selectCameraQuaternion,
  selectTargetCameraQuaternion,
  selectTargetZoom,
  setQuaternion as setCameraQuaternion,
  setTargetQuaternion as setTargetCameraQuaternion,
  setTargetZoom,
  type QuaternionTuple,
} from "./slices/cameraSlice";

// Volumes
export {
  addVolume,
  defaultAttributes,
  generateVolumeId,
  removeVolume,
  selectActiveVolume,
  selectActiveVolumeId,
  selectLoadingVolume,
  selectVolumeById,
  selectVolumes,
  setActiveVolume,
  setLoading as setLoadingVolume,
  updateVolume,
  updateVolumeAttributes,
} from "./slices/volumesSlice";

// Viewports
export {
  addViewport,
  generateViewportId,
  selectActiveViewportId,
  selectViewportById,
  selectViewports,
  setActiveViewport,
  updateViewport,
} from "./slices/viewportsSlice";

// Rendering
export {
  defaultCropBox,
  defaultRenderingSettings,
  selectAdaptiveStepping,
  selectCropBox,
  selectJitterMethod,
  selectMacroCellSize,
  selectOccupancyDebugMode,
  selectOccupancySkipping,
  selectRenderingSettings,
  selectStepSizeMultiplier,
  selectVolumeFilter,
  setAdaptiveStepping,
  setCropBox,
  setJitterMethod,
  setMacroCellSize,
  setOccupancyDebugMode,
  setOccupancySkipping,
  setStepSizeMultiplier,
  setVolumeFilter,
  updateCropBox,
} from "./slices/renderingSlice";

// Texture Cache
export {
  getTextureCacheSnapshot,
  getVolumeTextures,
  removeVolumeTextures,
  setGradientTexture,
  setOccupancyGrid,
  setVolumeTexture,
  subscribeToTextureCache,
  type VolumeTextures,
} from "./textureCache";

// Texture Hooks
export {
  useVolumeTextures,
  useVolumeTexture,
  useOccupancyGrid,
  useGradientTexture,
} from "./hooks";
