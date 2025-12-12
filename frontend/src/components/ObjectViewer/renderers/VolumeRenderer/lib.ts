interface VolumeScaleInput {
  shape: [number, number, number];
  voxelSize: number;
}

export const getVolumeScale = (
  volume: VolumeScaleInput
): [number, number, number] => {
  const [x, y, z] = volume.shape.map((d) => d * volume.voxelSize);
  const max = Math.max(x, y, z);
  return [x / max, y / max, z / max];
};
