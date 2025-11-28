import type { VolumeId } from "./volume";

export type ViewportId = string;

export type JitterMethod = "none" | "wang_hash" | "ign" | "hybrid";

export interface ViewportCamera {
  position: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
}

export interface RenderingSettings {
  jitterMethod: JitterMethod;
}

export interface ViewportState {
  id: ViewportId;
  volumeId: VolumeId | null;
  camera: ViewportCamera;
  rendering: RenderingSettings;
}
