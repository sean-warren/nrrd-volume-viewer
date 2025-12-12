import { useSyncExternalStore } from "react";
import type { DataId } from "shared/types/document";
import type { VolumeId } from "shared/types/volume";
import {
  getGpuCacheSnapshot,
  getGpuResources,
  subscribeToGpuCache,
  type GpuResources,
} from "./gpuCache";
import {
  getTextureCacheSnapshot,
  getVolumeTextures,
  subscribeToTextureCache,
  type VolumeTextures,
} from "./textureCache";

// ============ NEW API (DataId-based) ============

/**
 * Hook to access GPU resources for a data object.
 * Re-renders when the GPU cache changes.
 */
export function useGpuResources(dataId: DataId | undefined): GpuResources | undefined {
  const cache = useSyncExternalStore(
    subscribeToGpuCache,
    getGpuCacheSnapshot,
    getGpuCacheSnapshot
  );
  return dataId ? cache.get(dataId) : undefined;
}

/**
 * Hook to access the volume texture for a data object.
 */
export function useVolumeTexture(dataId: DataId | undefined) {
  const resources = useGpuResources(dataId);
  return resources?.volumeTexture ?? null;
}

/**
 * Hook to access the occupancy grid for a data object.
 */
export function useOccupancyGrid(dataId: DataId | undefined) {
  const resources = useGpuResources(dataId);
  return resources?.occupancyGrid;
}

/**
 * Hook to access the gradient texture for a data object.
 */
export function useGradientTexture(dataId: DataId | undefined) {
  const resources = useGpuResources(dataId);
  return resources?.gradientTexture;
}

/**
 * Direct access to GPU cache (non-reactive).
 * Use for imperative code outside React components.
 */
export { getGpuResources };

// ============ LEGACY API (VolumeId-based) ============

/**
 * @deprecated Use useGpuResources with DataId instead
 */
export function useVolumeTextures(volumeId: VolumeId): VolumeTextures | undefined {
  const cache = useSyncExternalStore(
    subscribeToTextureCache,
    getTextureCacheSnapshot,
    getTextureCacheSnapshot
  );
  return cache.get(volumeId);
}

/**
 * @deprecated Use getGpuResources with DataId instead
 */
export { getVolumeTextures };
