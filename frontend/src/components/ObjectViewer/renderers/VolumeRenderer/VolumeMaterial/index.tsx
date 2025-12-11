import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { DEFAULT_MACRO_SIZE } from "shared/lib/occupancyGrid";
import { createTransferFunctionTexture } from "shared/lib/transferFunction";
import {
  volumeFragmentShader,
  volumeVertexShader,
} from "shared/lib/volumeShader";
import { useVolumeStore } from "shared/store/volumeStore";
import type { JitterMethod, VolumeState } from "shared/types";
import {
  DoubleSide,
  LinearFilter,
  NearestFilter,
  ShaderMaterial,
  Vector3,
} from "three";

const VOLUME_FILTER_MAP = {
  linear: LinearFilter,
  nearest: NearestFilter,
} as const;

const JITTER_METHOD_MAP: Record<JitterMethod, number> = {
  none: 0,
  wang_hash: 1,
  ign: 2,
  hybrid: 3,
};

interface Props {
  volume: VolumeState;
}

/**
 * Shader material for volume ray marching.
 *
 * Uniforms are created once on mount, then updated via useEffects. Setting uniform.value
 * auto-syncs to GPU - no needsUpdate required. But texture properties (i.e.
 * filter mode) do need needsUpdate since those are baked at upload time.
 *
 * To add a uniform: add it to the shader, add initial value in useMemo,
 * add a useEffect to update it, and call invalidate() after (on-demand rendering).
 */
export function VolumeMaterial({ volume }: Props) {
  const materialRef = useRef<ShaderMaterial>(null);
  const invalidate = useThree((s) => s.invalidate);
  const jitterMethod = useVolumeStore((s) => s.renderingSettings.jitterMethod);
  const stepSizeMultiplier = useVolumeStore(
    (s) => s.renderingSettings.stepSizeMultiplier
  );
  const volumeFilter = useVolumeStore((s) => s.renderingSettings.volumeFilter);
  const occupancySkipping = useVolumeStore(
    (s) => s.renderingSettings.occupancySkipping
  );
  const occupancyDebugMode = useVolumeStore(
    (s) => s.renderingSettings.occupancyDebugMode
  );
  const adaptiveStepping = useVolumeStore(
    (s) => s.renderingSettings.adaptiveStepping
  );
  const cropBox = useVolumeStore((s) => s.renderingSettings.cropBox);

  const {
    attributes: {
      colormap,
      opacity,
      rangeMin,
      rangeMax,
      colormapMin,
      colormapMax,
    },
  } = volume;

  const transferFunctionParams = useMemo(
    () => ({
      colormap,
      opacity,
      rangeMin,
      rangeMax,
      colormapMin,
      colormapMax,
    }),
    [colormap, opacity, rangeMin, rangeMax, colormapMin, colormapMax]
  );

  const transferFunctionTexture = useMemo(
    () => createTransferFunctionTexture(transferFunctionParams),
    [transferFunctionParams]
  );

  const uniforms = useMemo(
    () => ({
      uVolume: { value: null },
      uVolumeSize: { value: new Vector3() },
      uRangeMin: { value: 0 },
      uRangeMax: { value: 1 },
      uTransferFunction: { value: null },
      uJitterMethod: { value: JITTER_METHOD_MAP[jitterMethod] },
      uStepSizeMultiplier: { value: stepSizeMultiplier },
      // Occupancy grid uniforms for empty-space skipping
      uOccupancyGrid: { value: null },
      uOccupancyGridDims: { value: new Vector3() },
      uMacroSize: { value: DEFAULT_MACRO_SIZE },
      uUseOccupancyGrid: { value: false },
      uOccupancyDebugMode: { value: 0 },
      // Gradient magnitude uniforms for adaptive step sizing
      uGradientMagnitude: { value: null },
      uUseAdaptiveStepping: { value: false },
      // Crop box uniforms
      uCropBoxEnabled: { value: false },
      uCropBoxMin: { value: new Vector3(0, 0, 0) },
      uCropBoxMax: { value: new Vector3(1, 1, 1) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- uniforms object created once, values updated via effects
    []
  );

  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;

    mat.uniforms.uRangeMin.value = rangeMin;
    mat.uniforms.uRangeMax.value = rangeMax;
    mat.uniforms.uTransferFunction.value = transferFunctionTexture;

    invalidate();
  }, [rangeMin, rangeMax, transferFunctionTexture, invalidate]);

  useEffect(() => {
    const mat = materialRef.current;
    if (!mat || !volume.texture) return;

    mat.uniforms.uVolume.value = volume.texture;
    mat.uniforms.uVolumeSize.value.set(...volume.shape);

    invalidate();
  }, [volume.texture, volume.shape, invalidate]);

  useEffect(() => {
    if (!volume.texture) return;

    const filter = VOLUME_FILTER_MAP[volumeFilter];
    volume.texture.minFilter = filter;
    volume.texture.magFilter = filter;
    volume.texture.needsUpdate = true;

    invalidate();
  }, [volume.texture, volumeFilter, invalidate]);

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

  // Update occupancy grid uniforms
  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;

    const grid = volume.occupancyGrid;
    if (grid && occupancySkipping) {
      mat.uniforms.uOccupancyGrid.value = grid.texture.texture;
      mat.uniforms.uOccupancyGridDims.value.set(...grid.gridDims);
      mat.uniforms.uMacroSize.value = grid.macroSize;
      mat.uniforms.uUseOccupancyGrid.value = true;
    } else {
      mat.uniforms.uUseOccupancyGrid.value = false;
    }

    invalidate();
  }, [volume.occupancyGrid, occupancySkipping, invalidate]);

  // Update occupancy debug mode
  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;

    mat.uniforms.uOccupancyDebugMode.value = occupancyDebugMode ? 1 : 0;

    invalidate();
  }, [occupancyDebugMode, invalidate]);

  // Update gradient magnitude texture for adaptive stepping
  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;

    if (volume.gradientTexture && adaptiveStepping) {
      mat.uniforms.uGradientMagnitude.value = volume.gradientTexture;
      mat.uniforms.uUseAdaptiveStepping.value = true;
    } else {
      mat.uniforms.uUseAdaptiveStepping.value = false;
    }

    invalidate();
  }, [volume.gradientTexture, adaptiveStepping, invalidate]);

  // Update crop box uniforms
  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;

    mat.uniforms.uCropBoxEnabled.value = cropBox.enabled;

    // Convert center + extents to min/max
    const minX = cropBox.center[0] - cropBox.extents[0] / 2;
    const minY = cropBox.center[1] - cropBox.extents[1] / 2;
    const minZ = cropBox.center[2] - cropBox.extents[2] / 2;
    const maxX = cropBox.center[0] + cropBox.extents[0] / 2;
    const maxY = cropBox.center[1] + cropBox.extents[1] / 2;
    const maxZ = cropBox.center[2] + cropBox.extents[2] / 2;

    mat.uniforms.uCropBoxMin.value.set(minX, minY, minZ);
    mat.uniforms.uCropBoxMax.value.set(maxX, maxY, maxZ);

    invalidate();
  }, [cropBox, invalidate]);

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
