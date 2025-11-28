import { useThree } from "@react-three/fiber";
import { COLORMAPS } from "lib/textures/colormaps";
import { OPACITYMAPS } from "lib/textures/opacitymaps";
import { volumeFragmentShader, volumeVertexShader } from "lib/volumeShader";
import { useEffect, useMemo, useRef } from "react";
import { useVolumeStore } from "store/volumeStore";
import { BoxGeometry, DoubleSide, ShaderMaterial, Vector3 } from "three";
import type { JitterMethod, VolumeId, VolumeState } from "types";
import { getVolumeScale } from "./lib";

const JITTER_METHOD_MAP: Record<JitterMethod, number> = {
  none: 0,
  wang_hash: 1,
  ign: 2,
  hybrid: 3,
};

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

const INTERACTION_QUALITY = 4;

export function VolumeMaterial({ volume }: { volume: VolumeState }) {
  const materialRef = useRef<ShaderMaterial>(null);
  const invalidate = useThree((s) => s.invalidate);
  const jitterMethod = useVolumeStore((s) => s.renderingSettings.jitterMethod);
  const baseStepSizeMultiplier = useVolumeStore(
    (s) => s.renderingSettings.stepSizeMultiplier
  );
  const adaptiveQuality = useVolumeStore(
    (s) => s.renderingSettings.adaptiveQuality
  );
  const isInteracting = useVolumeStore((s) => s.isInteracting);

  // Use degraded quality (larger step size) during camera interaction if enabled
  const stepSizeMultiplier =
    adaptiveQuality && isInteracting
      ? INTERACTION_QUALITY
      : baseStepSizeMultiplier;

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
      uJitterMethod: { value: JITTER_METHOD_MAP[jitterMethod] },
      uStepSizeMultiplier: { value: stepSizeMultiplier },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- uniforms object created once, values updated via effects
    []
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

  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;

    mat.uniforms.uJitterMethod.value = JITTER_METHOD_MAP[jitterMethod];

    invalidate();
  }, [jitterMethod, invalidate]);

  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;

    mat.uniforms.uStepSizeMultiplier.value = stepSizeMultiplier;

    invalidate();
  }, [stepSizeMultiplier, invalidate]);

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
