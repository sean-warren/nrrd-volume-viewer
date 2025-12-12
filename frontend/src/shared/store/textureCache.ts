import type { Data3DTexture } from "three";
import type { OccupancyGridState, VolumeId } from "shared/types";

export interface VolumeTextures {
  /** Main volume data texture */
  texture: Data3DTexture | null;
  /** Precomputed min/max grid for empty-space skipping */
  occupancyGrid?: OccupancyGridState;
  /** Precomputed gradient magnitude for adaptive step sizing */
  gradientTexture?: Data3DTexture;
}

/**
 * Cache for Three.js textures and GPU resources.
 * These objects are not serializable and should not be stored in Redux.
 *
 * Access via the exported functions or use the useVolumeTextures hook.
 */
const textureCache = new Map<VolumeId, VolumeTextures>();

// Change listeners for React integration
type Listener = () => void;
const listeners = new Set<Listener>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

/**
 * Get textures for a volume.
 */
export function getVolumeTextures(volumeId: VolumeId): VolumeTextures | undefined {
  return textureCache.get(volumeId);
}

/**
 * Set the main texture for a volume.
 */
export function setVolumeTexture(volumeId: VolumeId, texture: Data3DTexture): void {
  const existing = textureCache.get(volumeId);
  textureCache.set(volumeId, { ...existing, texture });
  notifyListeners();
}

/**
 * Set the occupancy grid for a volume.
 */
export function setOccupancyGrid(
  volumeId: VolumeId,
  occupancyGrid: OccupancyGridState
): void {
  const existing = textureCache.get(volumeId);
  if (existing) {
    textureCache.set(volumeId, { ...existing, occupancyGrid });
    notifyListeners();
  }
}

/**
 * Set the gradient texture for a volume.
 */
export function setGradientTexture(
  volumeId: VolumeId,
  gradientTexture: Data3DTexture
): void {
  const existing = textureCache.get(volumeId);
  if (existing) {
    textureCache.set(volumeId, { ...existing, gradientTexture });
    notifyListeners();
  }
}

/**
 * Remove textures for a volume and dispose GPU resources.
 */
export function removeVolumeTextures(volumeId: VolumeId): void {
  const textures = textureCache.get(volumeId);
  if (textures) {
    textures.texture?.dispose();
    textures.gradientTexture?.dispose();
    textures.occupancyGrid?.texture.dispose();
    textureCache.delete(volumeId);
    notifyListeners();
  }
}

/**
 * Subscribe to texture cache changes.
 * Returns unsubscribe function.
 */
export function subscribeToTextureCache(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Get a snapshot of all texture entries (for useSyncExternalStore).
 */
export function getTextureCacheSnapshot(): Map<VolumeId, VolumeTextures> {
  return textureCache;
}