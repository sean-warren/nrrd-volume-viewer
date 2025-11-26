import { create } from "zustand";
import type {
  ColormapType,
  CropBox,
  FilterType,
  NoiseType,
  SliceAxis,
  SlicePlane,
} from "../types/volume";

interface VolumeState {
  // Appearance
  opacity: number;
  colormap: ColormapType;
  windowMin: number;
  windowMax: number;

  // Quality
  stepMultiplier: number;
  jitter: number;
  noiseType: NoiseType;
  filter: FilterType;
  gaussianRadius: number;
  isosurface: boolean;

  // Crop
  cropBox: CropBox;

  // Slice
  slicePlane: SlicePlane;

  // Actions - Appearance
  setOpacity: (v: number) => void;
  setColormap: (v: ColormapType) => void;
  setWindowMin: (v: number) => void;
  setWindowMax: (v: number) => void;
  setWindow: (min: number, max: number) => void;

  // Actions - Quality
  setStepMultiplier: (v: number) => void;
  setJitter: (v: number) => void;
  setNoiseType: (v: NoiseType) => void;
  setFilter: (v: FilterType) => void;
  setGaussianRadius: (v: number) => void;
  setIsosurface: (v: boolean) => void;

  // Actions - Crop
  setCropEnabled: (v: boolean) => void;
  setCropCenter: (v: [number, number, number]) => void;
  setCropSize: (v: [number, number, number]) => void;
  setCropRotation: (axis: [number, number, number], angle: number) => void;

  // Actions - Slice
  setSliceEnabled: (v: boolean) => void;
  setSliceAxis: (v: SliceAxis) => void;
  setSlicePosition: (v: number) => void;
  setSliceFullPlane: (v: boolean) => void;
}

const DEFAULT_CROP_BOX: CropBox = {
  enabled: false,
  center: [0, 0, 0],
  size: [0.5, 0.5, 0.5],
  quaternion: [0, 0, 0, 1],
};

const DEFAULT_SLICE_PLANE: SlicePlane = {
  enabled: false,
  axis: 2,
  position: 0,
  fullPlane: false,
};

// Axis-angle to quaternion conversion
function axisAngleToQuaternion(
  axis: [number, number, number],
  angleDeg: number
): [number, number, number, number] {
  const len = Math.sqrt(axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2);
  if (len === 0) return [0, 0, 0, 1];

  const nx = axis[0] / len;
  const ny = axis[1] / len;
  const nz = axis[2] / len;
  const angleRad = (angleDeg * Math.PI) / 180;
  const halfAngle = angleRad / 2;
  const s = Math.sin(halfAngle);

  return [nx * s, ny * s, nz * s, Math.cos(halfAngle)];
}

export const useVolumeStore = create<VolumeState>((set) => ({
  // Initial state - Appearance
  opacity: 0.8,
  colormap: "turbo",
  windowMin: 0.37,
  windowMax: 0.44,

  // Initial state - Quality
  stepMultiplier: 0.25,
  jitter: 1.0,
  noiseType: "ign",
  filter: "trilinear",
  gaussianRadius: 1.5,
  isosurface: false,

  // Initial state - Crop
  cropBox: DEFAULT_CROP_BOX,

  // Initial state - Slice
  slicePlane: DEFAULT_SLICE_PLANE,

  // Actions - Appearance
  setOpacity: (v) => set({ opacity: v }),
  setColormap: (v) => set({ colormap: v }),
  setWindowMin: (v) => set({ windowMin: v }),
  setWindowMax: (v) => set({ windowMax: v }),
  setWindow: (min, max) => set({ windowMin: min, windowMax: max }),

  // Actions - Quality
  setStepMultiplier: (v) => set({ stepMultiplier: v }),
  setJitter: (v) => set({ jitter: v }),
  setNoiseType: (v) => set({ noiseType: v }),
  setFilter: (v) => set({ filter: v }),
  setGaussianRadius: (v) => set({ gaussianRadius: v }),
  setIsosurface: (v) => set({ isosurface: v }),

  // Actions - Crop
  setCropEnabled: (v) =>
    set((state) => ({ cropBox: { ...state.cropBox, enabled: v } })),
  setCropCenter: (v) =>
    set((state) => ({ cropBox: { ...state.cropBox, center: v } })),
  setCropSize: (v) =>
    set((state) => ({ cropBox: { ...state.cropBox, size: v } })),
  setCropRotation: (axis, angle) =>
    set((state) => ({
      cropBox: { ...state.cropBox, quaternion: axisAngleToQuaternion(axis, angle) },
    })),

  // Actions - Slice
  setSliceEnabled: (v) =>
    set((state) => ({ slicePlane: { ...state.slicePlane, enabled: v } })),
  setSliceAxis: (v) =>
    set((state) => ({ slicePlane: { ...state.slicePlane, axis: v } })),
  setSlicePosition: (v) =>
    set((state) => ({ slicePlane: { ...state.slicePlane, position: v } })),
  setSliceFullPlane: (v) =>
    set((state) => ({ slicePlane: { ...state.slicePlane, fullPlane: v } })),
}));
