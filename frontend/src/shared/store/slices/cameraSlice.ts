import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type QuaternionTuple = [number, number, number, number];

export interface CameraState {
  /** Current camera orientation as quaternion [x, y, z, w] */
  quaternion: QuaternionTuple;
  /** Target orientation for animation (null = no animation) */
  targetQuaternion: QuaternionTuple | null;
  /** Target zoom level (null = no zoom change) */
  targetZoom: number | null;
}

const initialState: CameraState = {
  quaternion: [0, 0, 0, 1], // Identity quaternion
  targetQuaternion: null,
  targetZoom: null,
};

export const cameraSlice = createSlice({
  name: "camera",
  initialState,
  reducers: {
    setQuaternion: (state, action: PayloadAction<QuaternionTuple>) => {
      state.quaternion = action.payload;
    },
    setTargetQuaternion: (
      state,
      action: PayloadAction<QuaternionTuple | null>
    ) => {
      state.targetQuaternion = action.payload;
    },
    setTargetZoom: (state, action: PayloadAction<number | null>) => {
      state.targetZoom = action.payload;
    },
  },
});

export const { setQuaternion, setTargetQuaternion, setTargetZoom } =
  cameraSlice.actions;

export const selectCameraQuaternion = (state: { camera: CameraState }) =>
  state.camera.quaternion;

export const selectTargetCameraQuaternion = (state: { camera: CameraState }) =>
  state.camera.targetQuaternion;

export const selectTargetZoom = (state: { camera: CameraState }) =>
  state.camera.targetZoom;

export default cameraSlice.reducer;
