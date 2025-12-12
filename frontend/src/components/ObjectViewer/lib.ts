import { useCallback, useEffect, useState } from "react";
import { loadVolume } from "shared/lib/loaders/VolumeLoader";
import { ensureError, logDebug, logError } from "shared/lib/logger";
import { addVolume, setLoadingVolume, useAppDispatch } from "shared/store";

export function useLoadVolumeFromUrl(volumeUrl: string): {
  error: string | null;
} {
  const [error, setError] = useState<string | null>(null);
  const dispatch = useAppDispatch();

  const handleLoadVolume = useCallback(async () => {
    try {
      dispatch(setLoadingVolume(true));
      setError(null);
      logDebug(`Loading volume from: ${volumeUrl}`);
      const volume = await loadVolume(volumeUrl);
      dispatch(addVolume(volume));
    } catch (err) {
      const error = ensureError(err);
      logError("Failed to load volume:", error);
      setError(error.message);
    } finally {
      dispatch(setLoadingVolume(false));
    }
  }, [volumeUrl, dispatch]);

  useEffect(() => {
    handleLoadVolume();
  }, [handleLoadVolume]);

  return { error };
}
