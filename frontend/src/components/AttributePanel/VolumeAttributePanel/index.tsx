import {
  TransferFunctionEditor,
  type TransferFunctionValue,
} from "components/TransferFunctionEditor";
import type { TransferFunctionUpdater } from "components/TransferFunctionEditor/types";
import { useCallback, useRef } from "react";
import {
  defaultAttributes,
  selectActiveVolume,
  selectActiveVolumeId,
  updateVolumeAttributes,
  useAppDispatch,
  useAppSelector,
} from "shared/store";
import { CollapsibleSection } from "../CollapsibleSection";
import { CropBoxControls } from "../CropBoxControls";
import { RenderingControls } from "../RenderingControls";

/**
 * Volume attribute panel.
 * Contains all volume-specific controls: transfer function, crop, and rendering settings.
 */
export function VolumeAttributePanel() {
  const dispatch = useAppDispatch();
  const activeVolumeId = useAppSelector(selectActiveVolumeId);
  const volume = useAppSelector(selectActiveVolume);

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

      dispatch(
        updateVolumeAttributes(activeVolumeId, {
          colormap: newValue.colormap,
          opacity: newValue.opacity,
          rangeMin: newValue.rangeMin,
          rangeMax: newValue.rangeMax,
          colormapMin: newValue.colormapMin,
          colormapMax: newValue.colormapMax,
        })
      );
    },
    [activeVolumeId, dispatch]
  );

  return (
    <>
      <CollapsibleSection title="Transfer Function">
        <TransferFunctionEditor
          value={transferFunctionValue}
          histogram={volume?.histogram}
          onChange={handleChange}
        />
      </CollapsibleSection>
      <CollapsibleSection title="Crop">
        <CropBoxControls />
      </CollapsibleSection>
      <CollapsibleSection title="Advanced Rendering Settings" defaultCollapsed>
        <RenderingControls />
      </CollapsibleSection>
    </>
  );
}
