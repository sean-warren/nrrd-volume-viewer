import { selectCropBox, useAppSelector } from "shared/store";
import { BoxGeometry } from "three";

interface CropBoxHelperProps {
  volumeScale: [number, number, number];
}

export function CropBoxHelper({ volumeScale }: CropBoxHelperProps) {
  const cropBox = useAppSelector(selectCropBox);

  // Convert crop box center/extents (normalized 0-1) to world coordinates
  // The volume mesh is centered at origin with scale volumeScale
  const boxCenter: [number, number, number] = [
    (cropBox.center[0] - 0.5) * volumeScale[0],
    (cropBox.center[1] - 0.5) * volumeScale[1],
    (cropBox.center[2] - 0.5) * volumeScale[2],
  ];

  const boxSize: [number, number, number] = [
    cropBox.extents[0] * volumeScale[0],
    cropBox.extents[1] * volumeScale[1],
    cropBox.extents[2] * volumeScale[2],
  ];

  return (
    <lineSegments position={boxCenter} renderOrder={-1}>
      <edgesGeometry args={[new BoxGeometry(...boxSize)]} />
      <lineBasicMaterial color="#ffff00" />
    </lineSegments>
  );
}
