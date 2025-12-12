import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { DEFAULT_MACRO_SIZE } from "shared/lib/occupancyGrid";
import { createTransferFunctionTexture } from "shared/lib/transferFunction";
import {
  volumeFragmentShader,
  volumeVertexShader,
} from "shared/lib/volumeShader";
import {
  selectAdaptiveStepping,
  selectDataMetadata,
  selectDocumentById,
  selectJitterMethod,
  selectOccupancyDebugMode,
  selectOccupancySkipping,
  selectStepSizeMultiplier,
  selectVolumeFilter,
  useAppSelector,
  useGradientTexture,
  useOccupancyGrid,
  useVolumeTexture,
} from "shared/store";
import type { DocumentId, VolumeDocument } from "shared/types/document";
import type { JitterMethod } from "shared/types";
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
  documentId: DocumentId;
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
export function VolumeMaterial({ documentId }: Props) {
  const materialRef = useRef<ShaderMaterial>(null);
  const invalidate = useThree((s) => s.invalidate);

  // Global rendering technique settings
  const jitterMethod = useAppSelector(selectJitterMethod);
  const stepSizeMultiplier = useAppSelector(selectStepSizeMultiplier);
  const volumeFilter = useAppSelector(selectVolumeFilter);
  const occupancySkipping = useAppSelector(selectOccupancySkipping);
  const occupancyDebugMode = useAppSelector(selectOccupancyDebugMode);
  const adaptiveStepping = useAppSelector(selectAdaptiveStepping);

  // Document state from Redux (per-object appearance settings)
  const document = useAppSelector((state) =>
    selectDocumentById(state, documentId)
  ) as VolumeDocument | undefined;
  const dataId = document?.dataId;

  // Data metadata for shape
  const dataMetadata = useAppSelector((state) =>
    dataId ? selectDataMetadata(state, dataId) : undefined
  );

  // CropBox from document settings (per-object)
  const cropBox = document?.settings.cropBox;

  // GPU resources from cache
  const texture = useVolumeTexture(dataId);
  const occupancyGrid = useOccupancyGrid(dataId);
  const gradientTexture = useGradientTexture(dataId);

  // Appearance settings from document
  const {
    colormap,
    opacity,
    rangeMin,
    rangeMax,
    colormapMin,
    colormapMax,
  } = document?.settings ?? {
    colormap: "turbo" as const,
    opacity: 0.8,
    rangeMin: 0,
    rangeMax: 1,
    colormapMin: 0,
    colormapMax: 1,
  };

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
    if (!mat || !texture || !dataMetadata?.shape) return;

    mat.uniforms.uVolume.value = texture;
    mat.uniforms.uVolumeSize.value.set(...dataMetadata.shape);

    invalidate();
  }, [texture, dataMetadata?.shape, invalidate]);

  useEffect(() => {
    if (!texture) return;

    const filter = VOLUME_FILTER_MAP[volumeFilter];
    texture.minFilter = filter;
    texture.magFilter = filter;
    texture.needsUpdate = true;

    invalidate();
  }, [texture, volumeFilter, invalidate]);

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

    if (occupancyGrid && occupancySkipping) {
      mat.uniforms.uOccupancyGrid.value = occupancyGrid.texture.texture;
      mat.uniforms.uOccupancyGridDims.value.set(...occupancyGrid.gridDims);
      mat.uniforms.uMacroSize.value = occupancyGrid.macroSize;
      mat.uniforms.uUseOccupancyGrid.value = true;
    } else {
      mat.uniforms.uUseOccupancyGrid.value = false;
    }

    invalidate();
  }, [occupancyGrid, occupancySkipping, invalidate]);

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

    if (gradientTexture && adaptiveStepping) {
      mat.uniforms.uGradientMagnitude.value = gradientTexture;
      mat.uniforms.uUseAdaptiveStepping.value = true;
    } else {
      mat.uniforms.uUseAdaptiveStepping.value = false;
    }

    invalidate();
  }, [gradientTexture, adaptiveStepping, invalidate]);

  // Update crop box uniforms
  useEffect(() => {
    const mat = materialRef.current;
    if (!mat || !cropBox) return;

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
