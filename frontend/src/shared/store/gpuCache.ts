import type { Data3DTexture } from "three";
import type { DataId } from "shared/types/document";
import type { OccupancyGridState } from "shared/types/volume";

/**
 * GPU resources for a data object.
 * These are non-serializable Three.js objects that cannot be stored in Redux.
 */
export interface GpuResources {
  /** Main volume data texture */
  volumeTexture?: Data3DTexture;
  /** Precomputed min/max grid for empty-space skipping */
  occupancyGrid?: OccupancyGridState;
  /** Precomputed gradient magnitude for adaptive step sizing */
  gradientTexture?: Data3DTexture;
  // Future: mesh geometry, etc.
}

/**
 * Cache for GPU resources indexed by DataId.
 * These objects are not serializable and should not be stored in Redux.
 *
 * Access via the exported functions or use the hooks in hooks.ts.
 */
const gpuCache = new Map<DataId, GpuResources>();

// Change listeners for React integration
type Listener = () => void;
const listeners = new Set<Listener>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

/**
 * Get GPU resources for a data object.
 */
export function getGpuResources(dataId: DataId): GpuResources | undefined {
  return gpuCache.get(dataId);
}

/**
 * Set the volume texture for a data object.
 */
export function setVolumeTexture(
  dataId: DataId,
  volumeTexture: Data3DTexture
): void {
  const existing = gpuCache.get(dataId) ?? {};
  gpuCache.set(dataId, { ...existing, volumeTexture });
  notifyListeners();
}

/**
 * Set the occupancy grid for a data object.
 */
export function setOccupancyGrid(
  dataId: DataId,
  occupancyGrid: OccupancyGridState
): void {
  const existing = gpuCache.get(dataId);
  if (existing) {
    gpuCache.set(dataId, { ...existing, occupancyGrid });
    notifyListeners();
  }
}

/**
 * Set the gradient texture for a data object.
 */
export function setGradientTexture(
  dataId: DataId,
  gradientTexture: Data3DTexture
): void {
  const existing = gpuCache.get(dataId);
  if (existing) {
    gpuCache.set(dataId, { ...existing, gradientTexture });
    notifyListeners();
  }
}

/**
 * Remove GPU resources for a data object and dispose them.
 */
export function removeGpuResources(dataId: DataId): void {
  const resources = gpuCache.get(dataId);
  if (resources) {
    resources.volumeTexture?.dispose();
    resources.gradientTexture?.dispose();
    resources.occupancyGrid?.texture.dispose();
    gpuCache.delete(dataId);
    notifyListeners();
  }
}

/**
 * Subscribe to GPU cache changes.
 * Returns unsubscribe function.
 */
export function subscribeToGpuCache(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Get a snapshot of all cache entries (for useSyncExternalStore).
 */
export function getGpuCacheSnapshot(): Map<DataId, GpuResources> {
  return gpuCache;
}
