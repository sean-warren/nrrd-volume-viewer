import type { VolumeState } from "shared/types";

export const getVolumeScale = (
  volume: VolumeState
): [number, number, number] => {
  const [x, y, z] = volume.shape.map((d) => d * volume.voxelSize);
  const max = Math.max(x, y, z);
  return [x / max, y / max, z / max];
};
