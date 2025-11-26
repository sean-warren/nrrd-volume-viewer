import { useMemo } from "react";
import * as THREE from "three";
import type { CropBox } from "../types/volume";

interface CropBoxWireframeProps {
  cropBox: CropBox;
}

export function CropBoxWireframe({ cropBox }: CropBoxWireframeProps) {
  if (!cropBox.enabled) return null;

  const { geometry, quaternion } = useMemo(() => {
    // Create box geometry with the crop box size (full extents = size * 2)
    const geo = new THREE.BoxGeometry(
      cropBox.size[0] * 2,
      cropBox.size[1] * 2,
      cropBox.size[2] * 2
    );
    const edges = new THREE.EdgesGeometry(geo);
    const q = new THREE.Quaternion(...cropBox.quaternion);
    return { geometry: edges, quaternion: q };
  }, [cropBox.size, cropBox.quaternion]);

  return (
    <lineSegments
      position={cropBox.center}
      quaternion={quaternion}
    >
      <primitive object={geometry} attach="geometry" />
      <lineBasicMaterial color="#00ff00" linewidth={2} />
    </lineSegments>
  );
}
