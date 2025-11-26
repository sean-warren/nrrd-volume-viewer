import * as THREE from "three";
import type { SliceAxis } from "../types/volume";

export interface SliceAxes {
  axisDir: THREE.Vector3;
  rightDir: THREE.Vector3;
  upDir: THREE.Vector3;
}

/**
 * Get the axis direction and perpendicular directions for a slice plane.
 * Optionally applies crop box rotation to transform to world space.
 */
export function getSliceAxes(
  axis: SliceAxis,
  cropRotation?: THREE.Quaternion
): SliceAxes {
  const axisDir = new THREE.Vector3(
    axis === 0 ? 1 : 0,
    axis === 1 ? 1 : 0,
    axis === 2 ? 1 : 0
  );

  let rightDir: THREE.Vector3;
  let upDir: THREE.Vector3;

  if (axis === 0) {
    rightDir = new THREE.Vector3(0, 0, -1);
    upDir = new THREE.Vector3(0, 1, 0);
  } else if (axis === 1) {
    rightDir = new THREE.Vector3(1, 0, 0);
    upDir = new THREE.Vector3(0, 0, -1);
  } else {
    rightDir = new THREE.Vector3(1, 0, 0);
    upDir = new THREE.Vector3(0, 1, 0);
  }

  if (cropRotation) {
    axisDir.applyQuaternion(cropRotation);
    rightDir.applyQuaternion(cropRotation);
    upDir.applyQuaternion(cropRotation);
  }

  return { axisDir, rightDir, upDir };
}
