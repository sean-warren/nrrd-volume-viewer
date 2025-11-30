import type { Data3DTexture } from "three";
import type { ColormapName } from "lib/textures/colormaps";
export type { ColormapName };

export type VolumeId = string;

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
  rangeMin: number;
  rangeMax: number;
  colormap: ColormapName;
}

export interface VolumeState {
  id: VolumeId;
  name: string;
  texture: Data3DTexture | null;
  shape: [number, number, number];
  voxelSize: number;
  appearance: VolumeAppearance;
}
