import {
  TransferFunctionEditor,
  type TransferFunctionValue,
} from "components/TransferFunctionEditor";
import type { TransferFunctionUpdater } from "components/TransferFunctionEditor/types";
import { useCallback, useRef } from "react";
import { useVolumeStore } from "store/volumeStore";
import { NoVolumeMessage } from "./styled";

/**
 * Volume appearance controls panel.
 * Thin wrapper that connects TransferFunctionEditor to the volume store.
 */
export function VolumeAppearanceControls() {
  const activeVolumeId = useVolumeStore((state) => state.activeVolumeId);
  const volume = useVolumeStore((state) =>
    state.activeVolumeId ? state.volumes[state.activeVolumeId] : null
  );
  const updateVolumeAppearance = useVolumeStore(
    (state) => state.updateVolumeAppearance
  );

  // Use ref to avoid recreating handleChange when values change
  const valueRef = useRef<TransferFunctionValue | null>(null);

  // Map VolumeAppearance to TransferFunctionValue
  const transferFunctionValue: TransferFunctionValue | null = volume
    ? {
        colormap: volume.appearance.colormap,
        opacity: volume.appearance.opacity,
        rangeMin: volume.appearance.rangeMin,
        rangeMax: volume.appearance.rangeMax,
        colormapMin: volume.appearance.colormapMin,
        colormapMax: volume.appearance.colormapMax,
      }
    : null;

  // Keep ref in sync
  valueRef.current = transferFunctionValue;

  // Stable callback that reads from ref
  const handleChange = useCallback(
    (updater: TransferFunctionUpdater) => {
      if (!activeVolumeId || !valueRef.current) return;

      // Handle functional update
      const newValue =
        typeof updater === "function" ? updater(valueRef.current) : updater;

      updateVolumeAppearance(activeVolumeId, {
        colormap: newValue.colormap,
        opacity: newValue.opacity,
        rangeMin: newValue.rangeMin,
        rangeMax: newValue.rangeMax,
        colormapMin: newValue.colormapMin,
        colormapMax: newValue.colormapMax,
      });
    },
    [activeVolumeId, updateVolumeAppearance]
  );

  if (!activeVolumeId || !volume || !transferFunctionValue) {
    return <NoVolumeMessage>No volume loaded</NoVolumeMessage>;
  }

  return (
    <TransferFunctionEditor
      value={transferFunctionValue}
      histogram={volume.histogram}
      onChange={handleChange}
    />
  );
}
