import type { VolumeId } from "./volume";

export type ViewportId = string;

export interface ViewportCamera {
  position: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
}

export interface ViewportState {
  id: ViewportId;
  volumeId: VolumeId | null;
  camera: ViewportCamera;
}
