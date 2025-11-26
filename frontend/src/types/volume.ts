export type ColormapType = "grayscale" | "turbo" | "viridis" | "plasma";
export type NoiseType = "hash" | "ign" | "blue" | "hybrid" | "wang";
export type FilterType = "nearest" | "trilinear";
export type SliceAxis = 0 | 1 | 2;

export interface CropBox {
  enabled: boolean;
  center: [number, number, number];
  size: [number, number, number];
  quaternion: [number, number, number, number];
}

export interface SlicePlane {
  enabled: boolean;
  axis: SliceAxis;
  position: number;
  fullPlane: boolean;
}
