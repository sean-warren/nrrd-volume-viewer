import type { VolumeId } from "./volume";

export type ViewportId = string;

export type JitterMethod = "none" | "wang_hash" | "ign" | "hybrid";

export type StepSizeMultiplier = 0.25 | 0.5 | 1 | 2 | 4;

export type VolumeFilter = "linear" | "nearest";

export type MacroCellSize = 4 | 8 | 16 | 32;

export interface ViewportCamera {
  position: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
}

export interface CropBox {
  enabled: boolean;
  showBounds: boolean;
  // Position/orientation for future use (UI won't control these yet)
  center: [number, number, number]; // Center in normalized coords [0,1]
  orientation: [number, number, number, number]; // Quaternion (w,x,y,z), identity for now
  // Full extents (size in each axis)
  extents: [number, number, number]; // Full size in each axis [0,1]
}

export interface RenderingSettings {
  jitterMethod: JitterMethod;
  stepSizeMultiplier: StepSizeMultiplier;
  volumeFilter: VolumeFilter;
  occupancySkipping: boolean;
  occupancyDebugMode: boolean;
  /** Macro cell size for empty-space skipping grid */
  macroCellSize: MacroCellSize;
  /** Gradient-based adaptive step sizing */
  adaptiveStepping: boolean;
  /** Crop box for clipping the volume */
  cropBox: CropBox;
}

export interface ViewportState {
  id: ViewportId;
  volumeId: VolumeId | null;
  camera: ViewportCamera;
  rendering: RenderingSettings;
}
