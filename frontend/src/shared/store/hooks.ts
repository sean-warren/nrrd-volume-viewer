import { useSyncExternalStore } from "react";
import type { VolumeId } from "shared/types";
import {
  getTextureCacheSnapshot,
  getVolumeTextures,
  subscribeToTextureCache,
  type VolumeTextures,
} from "./textureCache";

/**
 * Hook to access Three.js textures for a volume.
 * Re-renders when the texture cache changes.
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
 * Hook to access a specific texture for a volume.
 * More efficient than useVolumeTextures if you only need one texture.
 */
export function useVolumeTexture(volumeId: VolumeId) {
  const textures = useVolumeTextures(volumeId);
  return textures?.texture ?? null;
}

/**
 * Hook to access the occupancy grid for a volume.
 */
export function useOccupancyGrid(volumeId: VolumeId) {
  const textures = useVolumeTextures(volumeId);
  return textures?.occupancyGrid;
}

/**
 * Hook to access the gradient texture for a volume.
 */
export function useGradientTexture(volumeId: VolumeId) {
  const textures = useVolumeTextures(volumeId);
  return textures?.gradientTexture;
}

/**
 * Direct access to texture cache (non-reactive).
 * Use for imperative code outside React components.
 */
export { getVolumeTextures };
