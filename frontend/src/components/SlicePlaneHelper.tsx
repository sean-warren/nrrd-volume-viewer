import { useMemo } from "react";
import * as THREE from "three";
import type { CropBox, SliceAxis } from "../types/volume";

interface SlicePlaneHelperProps {
  axis: SliceAxis;
  position: number;
  cropBox: CropBox;
}

export function SlicePlaneHelper({ axis, position, cropBox }: SlicePlaneHelperProps) {
  const { planePosition, planeRotation } = useMemo(() => {
    // Get rotation from crop box quaternion
    const cropQuat = new THREE.Quaternion(...cropBox.quaternion);

    // Base position in crop box local space
    let localPos = new THREE.Vector3(0, 0, 0);
    const sliceOffset = position * (axis === 0 ? cropBox.size[0] : axis === 1 ? cropBox.size[1] : cropBox.size[2]);

    if (axis === 0) localPos.x = sliceOffset;
    else if (axis === 1) localPos.y = sliceOffset;
    else localPos.z = sliceOffset;

    // Transform to world space
    localPos.applyQuaternion(cropQuat);
    localPos.add(new THREE.Vector3(...cropBox.center));

    // Rotation: start with crop box rotation, then rotate plane to face axis
    const planeQuat = cropQuat.clone();
    if (axis === 0) {
      // X-slice: rotate plane to face X (90 deg around Y)
      planeQuat.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)));
    } else if (axis === 1) {
      // Y-slice: rotate plane to face Y (-90 deg around X)
      planeQuat.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)));
    }
    // Z-slice: no additional rotation needed (plane already faces Z)

    return {
      planePosition: localPos,
      planeRotation: planeQuat,
    };
  }, [axis, position, cropBox]);

  // Plane size based on crop box dimensions
  const planeSize = useMemo(() => {
    if (axis === 0) return [cropBox.size[1] * 2, cropBox.size[2] * 2] as [number, number];
    if (axis === 1) return [cropBox.size[0] * 2, cropBox.size[2] * 2] as [number, number];
    return [cropBox.size[0] * 2, cropBox.size[1] * 2] as [number, number];
  }, [axis, cropBox.size]);

  return (
    <mesh position={planePosition} quaternion={planeRotation}>
      <planeGeometry args={planeSize} />
      <meshBasicMaterial
        color="#ffff00"
        transparent
        opacity={0.3}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}
