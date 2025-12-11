import { useCallback, useEffect, useState } from "react";
import { loadVolume } from "shared/lib/loaders/VolumeLoader";
import { ensureError, logDebug, logError } from "shared/lib/logger";
import { useVolumeStore } from "shared/store/volumeStore";

export function useLoadVolumeFromUrl(volumeUrl: string): {
  error: string | null;
} {
  const [error, setError] = useState<string | null>(null);
  const addVolume = useVolumeStore((state) => state.addVolume);
  const setLoadingVolume = useVolumeStore((state) => state.setLoadingVolume);

  const handleLoadVolume = useCallback(async () => {
    try {
      setLoadingVolume(true);
      setError(null);
      logDebug(`Loading volume from: ${volumeUrl}`);
      const volume = await loadVolume(volumeUrl);
      addVolume(volume);
    } catch (err) {
      const error = ensureError(err);
      logError("Failed to load volume:", error);
      setError(error.message);
    } finally {
      setLoadingVolume(false);
    }
  }, [volumeUrl, addVolume, setLoadingVolume]);

  useEffect(() => {
    handleLoadVolume();
  }, [handleLoadVolume]);

  return { error };
}
