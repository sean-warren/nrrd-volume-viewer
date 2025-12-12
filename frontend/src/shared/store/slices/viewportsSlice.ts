import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { DocumentId } from "shared/types/document";
import type {
  ViewMode,
  ViewportCamera,
  ViewportId,
  ViewportState,
} from "shared/types/viewport";

export interface ViewportsState {
  byId: Record<ViewportId, ViewportState>;
  allIds: ViewportId[];
  activeId: ViewportId | null;
}

const initialState: ViewportsState = {
  byId: {},
  allIds: [],
  activeId: null,
};

export const viewportsSlice = createSlice({
  name: "viewports",
  initialState,
  reducers: {
    addViewport: (state, action: PayloadAction<ViewportState>) => {
      const viewport = action.payload;
      state.byId[viewport.id] = viewport;
      state.allIds.push(viewport.id);
      if (state.activeId === null) {
        state.activeId = viewport.id;
      }
    },

    removeViewport: (state, action: PayloadAction<ViewportId>) => {
      const id = action.payload;
      delete state.byId[id];
      state.allIds = state.allIds.filter((i) => i !== id);
      if (state.activeId === id) {
        state.activeId = state.allIds[0] ?? null;
      }
    },

    updateViewport: (
      state,
      action: PayloadAction<{
        id: ViewportId;
        changes: Partial<ViewportState>;
      }>
    ) => {
      const { id, changes } = action.payload;
      if (state.byId[id]) {
        state.byId[id] = { ...state.byId[id], ...changes };
      }
    },

    setActiveViewport: (state, action: PayloadAction<ViewportId | null>) => {
      state.activeId = action.payload;
    },

    // Bind a document to a viewport
    bindDocumentToViewport: {
      reducer: (
        state,
        action: PayloadAction<{
          viewportId: ViewportId;
          documentId: DocumentId | null;
        }>
      ) => {
        const { viewportId, documentId } = action.payload;
        if (state.byId[viewportId]) {
          state.byId[viewportId].documentId = documentId;
        }
      },
      prepare: (viewportId: ViewportId, documentId: DocumentId | null) => ({
        payload: { viewportId, documentId },
      }),
    },

    // Set view mode
    setViewMode: {
      reducer: (
        state,
        action: PayloadAction<{ viewportId: ViewportId; viewMode: ViewMode }>
      ) => {
        const { viewportId, viewMode } = action.payload;
        if (state.byId[viewportId]) {
          state.byId[viewportId].viewMode = viewMode;
        }
      },
      prepare: (viewportId: ViewportId, viewMode: ViewMode) => ({
        payload: { viewportId, viewMode },
      }),
    },

    // Update camera
    updateViewportCamera: {
      reducer: (
        state,
        action: PayloadAction<{
          viewportId: ViewportId;
          camera: Partial<ViewportCamera>;
        }>
      ) => {
        const { viewportId, camera } = action.payload;
        const viewport = state.byId[viewportId];
        if (viewport) {
          viewport.camera = { ...viewport.camera, ...camera };
        }
      },
      prepare: (viewportId: ViewportId, camera: Partial<ViewportCamera>) => ({
        payload: { viewportId, camera },
      }),
    },
  },
});

export const {
  addViewport,
  removeViewport,
  updateViewport,
  setActiveViewport,
  bindDocumentToViewport,
  setViewMode,
  updateViewportCamera,
} = viewportsSlice.actions;

// Selectors
type StateWithViewports = { viewports: ViewportsState };

export const selectViewports = (state: StateWithViewports) =>
  state.viewports.byId;

export const selectViewportIds = (state: StateWithViewports) =>
  state.viewports.allIds;

export const selectViewportById = (
  state: StateWithViewports,
  id: ViewportId
) => state.viewports.byId[id];

export const selectActiveViewportId = (state: StateWithViewports) =>
  state.viewports.activeId;

export const selectActiveViewport = (state: StateWithViewports) => {
  const activeId = state.viewports.activeId;
  return activeId ? state.viewports.byId[activeId] : null;
};

// Camera selectors for active viewport
export const selectActiveViewportCamera = (state: StateWithViewports) => {
  const activeViewport = selectActiveViewport(state);
  return activeViewport?.camera ?? null;
};

export const selectActiveViewportQuaternion = (state: StateWithViewports) => {
  const camera = selectActiveViewportCamera(state);
  return camera?.quaternion ?? null;
};

export const selectActiveViewportTargetQuaternion = (
  state: StateWithViewports
) => {
  const camera = selectActiveViewportCamera(state);
  return camera?.targetQuaternion ?? null;
};

export const selectActiveViewportTargetZoom = (state: StateWithViewports) => {
  const camera = selectActiveViewportCamera(state);
  return camera?.targetZoom ?? null;
};

export const generateViewportId = (): ViewportId =>
  `viewport_${crypto.randomUUID().slice(0, 8)}`;

export default viewportsSlice.reducer;