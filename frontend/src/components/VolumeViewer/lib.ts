import { useCallback, useEffect, useState } from "react";
import { loadVolume } from "../../lib/loaders/VolumeLoader";
import { ensureError, logDebug, logError } from "../../lib/logger";
import { useVolumeStore } from "../../store/volumeStore";

export function useLoadVolumeFromUrl(volumeUrl: string): {
  loading: boolean;
  error: string | null;
} {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const addVolume = useVolumeStore((state) => state.addVolume);

  const handleLoadVolume = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      logDebug(`Loading volume from: ${volumeUrl}`);
      const volume = await loadVolume(volumeUrl);
      addVolume(volume);
    } catch (err) {
      const error = ensureError(err);
      logError("Failed to load volume:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }, [volumeUrl, addVolume]);

  useEffect(() => {
    handleLoadVolume();
  }, [handleLoadVolume]);

  return { loading, error };
}
