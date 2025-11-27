import { COLORMAPS, createWindowedOpacityLUT } from "lib/transferFunction";
import { volumeFragmentShader, volumeVertexShader } from "lib/volumeShader";
import { useMemo } from "react";
import { DoubleSide, ShaderMaterial, Vector3 } from "three";
import type { VolumeState } from "types";

export const useVolumeMaterial = (volume: VolumeState) => {
  return useMemo(() => {
    if (!volume.texture) return null;

    const { appearance } = volume;
    return new ShaderMaterial({
      vertexShader: volumeVertexShader,
      fragmentShader: volumeFragmentShader,
      uniforms: {
        uVolume: { value: volume.texture },
        uVolumeSize: { value: new Vector3(...volume.shape) },
        uWindowMin: { value: appearance.rangeMapMin },
        uWindowMax: { value: appearance.rangeMapMax },
        uColorLUT: { value: COLORMAPS[appearance.colormap]() },
        uOpacityLUT: {
          value: createWindowedOpacityLUT(
            appearance.rangeMapMin,
            appearance.rangeMapMax,
            appearance.opacity
          ),
        },
      },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
  }, [volume]);
};

export const getVolumeScale = (
  volume: VolumeState
): [number, number, number] => {
  const [x, y, z] = volume.shape.map((d) => d * volume.voxelSize);
  const max = Math.max(x, y, z);
  return [x / max, y / max, z / max];
};
