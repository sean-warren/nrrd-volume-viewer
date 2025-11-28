import { useThree } from "@react-three/fiber";
import { COLORMAPS } from "lib/textures/colormaps";
import { OPACITYMAPS } from "lib/textures/opacitymaps";
import { volumeFragmentShader, volumeVertexShader } from "lib/volumeShader";
import { useEffect, useMemo, useRef } from "react";
import { useVolumeStore } from "store/volumeStore";
import { BoxGeometry, DoubleSide, ShaderMaterial, Vector3 } from "three";
import type { VolumeId, VolumeState } from "types";
import { getVolumeScale } from "./lib";

const UNIT_CUBE_GEOMETRY = new BoxGeometry(1, 1, 1);

interface VolumeRendererProps {
  volumeId: VolumeId;
}

export function VolumeRenderer({ volumeId }: VolumeRendererProps) {
  const volume = useVolumeStore((state) => state.volumes[volumeId]);

  const volumeScale = useMemo(() => getVolumeScale(volume), [volume]);

  return (
    <mesh geometry={UNIT_CUBE_GEOMETRY} scale={volumeScale}>
      <VolumeMaterial volume={volume} />
    </mesh>
  );
}

export function VolumeMaterial({ volume }: { volume: VolumeState }) {
  const materialRef = useRef<ShaderMaterial>(null);
  const invalidate = useThree((s) => s.invalidate);

  const { appearance } = volume;

  const colorLUT = useMemo(
    () => COLORMAPS[appearance.colormap](),
    [appearance.colormap]
  );

  const opacityLUT = useMemo(
    () =>
      OPACITYMAPS.stepFunction(
        appearance.rangeMapMin,
        appearance.rangeMapMax,
        appearance.opacity
      ),
    [appearance.rangeMapMin, appearance.rangeMapMax, appearance.opacity]
  );

  const uniforms = useMemo(
    () => ({
      uVolume: { value: null },
      uVolumeSize: { value: new Vector3() },
      uWindowMin: { value: 0 },
      uWindowMax: { value: 1 },
      uColorLUT: { value: null },
      uOpacityLUT: { value: null },
    }),
    [] // never add dependencies here
  );

  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;

    mat.uniforms.uWindowMin.value = appearance.rangeMapMin;
    mat.uniforms.uWindowMax.value = appearance.rangeMapMax;

    mat.uniforms.uColorLUT.value = colorLUT;
    mat.uniforms.uOpacityLUT.value = opacityLUT;

    invalidate();
  }, [appearance, colorLUT, opacityLUT, invalidate]);

  useEffect(() => {
    const mat = materialRef.current;
    if (!mat || !volume.texture) return;

    mat.uniforms.uVolume.value = volume.texture;
    mat.uniforms.uVolumeSize.value.set(...volume.shape);

    invalidate();
  }, [volume.texture, volume.shape, invalidate]);

  return (
    <shaderMaterial
      ref={materialRef}
      vertexShader={volumeVertexShader}
      fragmentShader={volumeFragmentShader}
      uniforms={uniforms}
      transparent
      depthWrite={false}
      side={DoubleSide}
    />
  );
}
