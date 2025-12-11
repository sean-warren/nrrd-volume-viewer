import {
  TransferFunctionEditor,
  type TransferFunctionValue,
} from "components/TransferFunctionEditor";
import type { TransferFunctionUpdater } from "components/TransferFunctionEditor/types";
import { useCallback, useRef } from "react";
import { defaultAttributes, useVolumeStore } from "shared/store/volumeStore";

/**
 * Volume attribute panel.
 * Thin wrapper that connects TransferFunctionEditor to the volume store.
 * Renders immediately with defaults, updates when volume loads.
 */
export function VolumeAttributePanel() {
  const activeVolumeId = useVolumeStore((state) => state.activeVolumeId);
  const volume = useVolumeStore((state) =>
    state.activeVolumeId ? state.volumes[state.activeVolumeId] : null
  );
  const updateVolumeAttributes = useVolumeStore(
    (state) => state.updateVolumeAttributes
  );

  // Use ref to avoid recreating handleChange when values change
  const valueRef = useRef<TransferFunctionValue | null>(null);

  // Use volume attributes if loaded, otherwise use defaults
  const attributes = volume?.attributes ?? defaultAttributes;
  const transferFunctionValue: TransferFunctionValue = {
    colormap: attributes.colormap,
    opacity: attributes.opacity,
    rangeMin: attributes.rangeMin,
    rangeMax: attributes.rangeMax,
    colormapMin: attributes.colormapMin,
    colormapMax: attributes.colormapMax,
  };

  // Keep ref in sync
  valueRef.current = transferFunctionValue;

  const handleChange = useCallback(
    (updater: TransferFunctionUpdater) => {
      if (!activeVolumeId || !valueRef.current) return;

      // Handle functional update
      const newValue =
        typeof updater === "function" ? updater(valueRef.current) : updater;

      updateVolumeAttributes(activeVolumeId, {
        colormap: newValue.colormap,
        opacity: newValue.opacity,
        rangeMin: newValue.rangeMin,
        rangeMax: newValue.rangeMax,
        colormapMin: newValue.colormapMin,
        colormapMax: newValue.colormapMax,
      });
    },
    [activeVolumeId, updateVolumeAttributes]
  );

  return (
    <TransferFunctionEditor
      value={transferFunctionValue}
      histogram={volume?.histogram}
      onChange={handleChange}
    />
  );
}
