import { configureStore } from "@reduxjs/toolkit";
import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from "react-redux";

import projectReducer from "./slices/projectSlice";
import renderingReducer from "./slices/renderingSlice";
import viewportsReducer from "./slices/viewportsSlice";
// Legacy imports for VolumeLoader compatibility (not exported)
import volumesReducer from "./slices/volumesSlice";

export const store = configureStore({
  reducer: {
    project: projectReducer,
    viewports: viewportsReducer,
    rendering: renderingReducer,
    // Legacy slice for VolumeLoader compatibility
    volumes: volumesReducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware(),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

// ============ NEW API ============

// Project & Documents
export {
  addDocument,
  removeDocument,
  selectAllDataMetadata,
  selectDataMetadata,
  selectDocumentById,
  selectDocumentIds,
  selectDocuments,
  selectProject,
  selectProjectName,
  selectRootDocumentIds,
  setDataLoadingStatus,
  setDataMetadata,
  setProjectName,
  updateDataMetadata,
  updateDocument,
  updateVolumeSettings,
} from "./slices/projectSlice";

// Viewports (updated)
export {
  addViewport,
  bindDocumentToViewport,
  generateViewportId,
  removeViewport,
  selectActiveViewport,
  selectActiveViewportCamera,
  selectActiveViewportId,
  selectActiveViewportQuaternion,
  selectActiveViewportTargetQuaternion,
  selectActiveViewportTargetZoom,
  selectViewportById,
  selectViewportIds,
  selectViewports,
  setActiveViewport,
  setViewMode,
  updateViewport,
  updateViewportCamera,
} from "./slices/viewportsSlice";

// Rendering (technique settings only)
export {
  defaultRenderingSettings,
  selectAdaptiveStepping,
  selectJitterMethod,
  selectMacroCellSize,
  selectOccupancyDebugMode,
  selectOccupancySkipping,
  selectRenderingSettings,
  selectStepSizeMultiplier,
  selectVolumeFilter,
  setAdaptiveStepping,
  setJitterMethod,
  setMacroCellSize,
  setOccupancyDebugMode,
  setOccupancySkipping,
  setStepSizeMultiplier,
  setVolumeFilter,
} from "./slices/renderingSlice";

// GPU Cache
export {
  getGpuCacheSnapshot,
  getGpuResources,
  removeGpuResources,
  setGradientTexture,
  setOccupancyGrid,
  setVolumeTexture,
  subscribeToGpuCache,
  type GpuResources,
} from "./gpuCache";

// GPU Cache Hooks
export {
  useGradientTexture,
  useGpuResources,
  useOccupancyGrid,
  useVolumeTexture,
} from "./hooks";

// ============ LEGACY INTERNAL API (for VolumeLoader compatibility) ============
// These are not exported but kept for internal use

// Re-export only what VolumeLoader needs directly
export {
  defaultAttributes,
  generateVolumeId,
  updateVolume,
} from "./slices/volumesSlice";

// Legacy texture cache hooks (for VolumeLoader)
export { useVolumeTextures } from "./hooks";
