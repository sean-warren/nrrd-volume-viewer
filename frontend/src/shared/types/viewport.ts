import type { DocumentId } from "./document";

export type ViewportId = string;

// Global rendering technique settings (quality/performance)
export type JitterMethod = "none" | "wang_hash" | "ign" | "hybrid";
export type StepSizeMultiplier = 0.25 | 0.5 | 1 | 2 | 4;
export type VolumeFilter = "linear" | "nearest";
export type MacroCellSize = 4 | 8 | 16 | 32;

export type ViewMode = "3d" | "2d";

export type QuaternionTuple = [number, number, number, number];

export interface ViewportCamera {
  position: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
  zoom: number;
  // Current orientation (synced from Three.js camera)
  quaternion: QuaternionTuple;
  // Animation targets
  targetQuaternion: QuaternionTuple | null;
  targetZoom: number | null;
}

export interface ViewportState {
  id: ViewportId;
  documentId: DocumentId | null;
  viewMode: ViewMode;
  camera: ViewportCamera;
}

export const defaultCamera: ViewportCamera = {
  position: [0, 0, 5],
  target: [0, 0, 0],
  up: [0, 1, 0],
  zoom: 1,
  quaternion: [0, 0, 0, 1], // identity - looking down -Z
  targetQuaternion: null,
  targetZoom: null,
};
