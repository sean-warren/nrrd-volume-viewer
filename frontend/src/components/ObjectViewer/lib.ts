import { useCallback, useEffect, useState } from "react";
import { loadVolumeWithViewport } from "shared/lib/loaders/DocumentLoader";
import { ensureError, logDebug, logError } from "shared/lib/logger";

export function useLoadVolumeFromUrl(volumeUrl: string): {
  error: string | null;
} {
  const [error, setError] = useState<string | null>(null);

  const handleLoadVolume = useCallback(async () => {
    try {
      setError(null);
      logDebug(`Loading volume from: ${volumeUrl}`);
      // This handles document creation, data loading, texture creation,
      // viewport creation, and gradient computation
      await loadVolumeWithViewport(volumeUrl);
    } catch (err) {
      const error = ensureError(err);
      logError("Failed to load volume:", error);
      setError(error.message);
    }
  }, [volumeUrl]);

  useEffect(() => {
    handleLoadVolume();
  }, [handleLoadVolume]);

  return { error };
}
