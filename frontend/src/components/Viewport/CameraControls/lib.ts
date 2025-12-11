import type { Camera } from "@react-three/fiber";
import { Quaternion, Vector3 } from "three";
import type { TrackballControls as TrackballControlsImpl } from "three-stdlib";

export const ZOOM_LIMITS = {
  min: 300,
  max: 6000,
  default: 600,
} as const;

export const CLIPPING_PLANES = {
  near: -100,
  far: 100,
} as const;

export const CAMERA_DEFAULTS = {
  position: [0, 0, 2] as const,
  zoomFactor: 1.1,
  animationDuration: 0.3, // seconds
};

export type QuaternionTuple = [number, number, number, number];

export interface AnimationState {
  startQ: Quaternion;
  targetQ: Quaternion;
  elapsed: number;
}

/**
 * Clamp a zoom value within the allowed range.
 */
export function clampZoom(zoom: number): number {
  return Math.max(ZOOM_LIMITS.min, Math.min(ZOOM_LIMITS.max, zoom));
}

/**
 * Convert a quaternion tuple to a Three.js Quaternion, normalized.
 */
export function tupleToQuaternion(tuple: QuaternionTuple): Quaternion {
  return new Quaternion(...tuple).normalize();
}

/**
 * Convert a Three.js Quaternion to a tuple, normalized.
 */
export function quaternionToTuple(q: Quaternion): QuaternionTuple {
  q.normalize();
  return [q.x, q.y, q.z, q.w];
}

/**
 * Ensure the quaternion takes the shortest rotation path by flipping if needed.
 * Modifies targetQ in place if the dot product with startQ is negative.
 */
export function ensureShortestPath(
  startQ: Quaternion,
  targetQ: Quaternion
): void {
  if (startQ.dot(targetQ) < 0) {
    targetQ.set(-targetQ.x, -targetQ.y, -targetQ.z, -targetQ.w);
  }
}

/**
 * Compute camera position, quaternion, and up vector from a target quaternion.
 * Returns objects that can be copied to the camera.
 */
export function computeCameraTransform(
  quaternion: Quaternion,
  distance: number
): { position: Vector3; up: Vector3 } {
  const direction = new Vector3(0, 0, 1).applyQuaternion(quaternion);
  const position = direction.multiplyScalar(distance);
  const up = new Vector3(0, 1, 0).applyQuaternion(quaternion);
  return { position, up };
}

/**
 * Apply a quaternion orientation to the camera and optionally sync TrackballControls.
 */
export function applyCameraOrientation(
  camera: Camera,
  quaternion: Quaternion,
  controls: TrackballControlsImpl | null
): void {
  const distance = camera.position.length();
  const { position, up } = computeCameraTransform(quaternion, distance);

  camera.position.copy(position);
  camera.quaternion.copy(quaternion);
  camera.up.copy(up);
  camera.updateMatrixWorld();

  if (controls) {
    controls.target.set(0, 0, 0);
    controls.object.up.copy(up);
    controls.update();
  }
}
