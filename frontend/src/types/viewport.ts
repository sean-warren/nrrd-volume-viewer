import type { VolumeId } from "./volume";

export type ViewportId = string;

export type JitterMethod = "none" | "wang_hash" | "ign" | "hybrid";

export type StepSizeMultiplier = 0.25 | 0.5 | 1 | 2 | 4;

export type VolumeFilter = "linear" | "nearest";

export interface ViewportCamera {
  position: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
}

export interface RenderingSettings {
  jitterMethod: JitterMethod;
  stepSizeMultiplier: StepSizeMultiplier;
  adaptiveQuality: boolean;
  volumeFilter: VolumeFilter;
  occupancySkipping: boolean;
  occupancyDebugMode: boolean;
}

export interface ViewportState {
  id: ViewportId;
  volumeId: VolumeId | null;
  camera: ViewportCamera;
  rendering: RenderingSettings;
}
