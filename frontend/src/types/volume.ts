import type { ColormapName } from "components/TransferFunctionEditor/colormaps";
import type { Data3DTexture, WebGLRenderTarget } from "three";
export type { ColormapName };

export type VolumeId = string;

export interface OccupancyGridState {
  /** 2D texture storing min/max per macrocell (R=min, G=max) */
  texture: WebGLRenderTarget;
  /** Grid dimensions [x, y, z] in macrocells */
  gridDims: [number, number, number];
  /** Voxels per macrocell in each dimension */
  macroSize: number;
}

export interface VolumeData {
  /** Voxel intensities as bytes (0-255) */
  voxels: Uint8Array;
  /** Number of voxels in each dimension [x, y, z] */
  shape: [number, number, number];
  /** Uniform voxel size (physical units per voxel) */
  voxelSize: number;
}

export interface VolumeParser {
  /** File extensions this parser handles (lowercase, no dot) */
  readonly extensions: readonly string[];
  /** Parse raw bytes into VolumeData */
  parse(bytes: ArrayBuffer): Promise<VolumeData>;
}

export interface VolumeAppearance {
  opacity: number;
  /** Attenuation/density range - values outside are transparent */
  rangeMin: number;
  rangeMax: number;
  colormap: ColormapName;
  /** Which portion of the colormap to use [0,1] */
  colormapMin: number;
  colormapMax: number;
}

export interface GradientComputeStatus {
  computing: boolean;
  progress: number; // 0 to 1
  stage: string;
}

export interface VolumeState {
  id: VolumeId;
  name: string;
  texture: Data3DTexture | null;
  shape: [number, number, number];
  voxelSize: number;
  appearance: VolumeAppearance;
  /** Precomputed min/max grid for empty-space skipping */
  occupancyGrid?: OccupancyGridState;
  /** Precomputed gradient magnitude for adaptive step sizing */
  gradientTexture?: Data3DTexture;
  /** Precomputed intensity histogram (256 bins, normalized to [0,1]) */
  histogram?: Float32Array;
  /** Status of gradient computation */
  gradientStatus?: GradientComputeStatus;
}
