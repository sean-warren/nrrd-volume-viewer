import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ViewportId, ViewportState } from "shared/types";

export interface ViewportsState {
  entities: Record<ViewportId, ViewportState>;
  activeId: ViewportId | null;
}

const initialState: ViewportsState = {
  entities: {},
  activeId: null,
};

export const viewportsSlice = createSlice({
  name: "viewports",
  initialState,
  reducers: {
    addViewport: (state, action: PayloadAction<ViewportState>) => {
      const viewport = action.payload;
      state.entities[viewport.id] = viewport;
      if (state.activeId === null) {
        state.activeId = viewport.id;
      }
    },

    updateViewport: (
      state,
      action: PayloadAction<{ id: ViewportId; changes: Partial<ViewportState> }>
    ) => {
      const { id, changes } = action.payload;
      if (state.entities[id]) {
        state.entities[id] = { ...state.entities[id], ...changes };
      }
    },

    setActiveViewport: (state, action: PayloadAction<ViewportId | null>) => {
      state.activeId = action.payload;
    },
  },
});

export const { addViewport, updateViewport, setActiveViewport } = viewportsSlice.actions;

export const selectViewports = (state: { viewports: ViewportsState }) =>
  state.viewports.entities;

export const selectViewportById = (state: { viewports: ViewportsState }, id: ViewportId) =>
  state.viewports.entities[id];

export const selectActiveViewportId = (state: { viewports: ViewportsState }) =>
  state.viewports.activeId;

export const generateViewportId = (): ViewportId =>
  `viewport_${crypto.randomUUID().slice(0, 8)}`;

export default viewportsSlice.reducer;