import {
  TransferFunctionEditor,
  type TransferFunctionValue,
} from "components/TransferFunctionEditor";
import type { TransferFunctionUpdater } from "components/TransferFunctionEditor/types";
import { useCallback, useRef } from "react";
import {
  selectActiveViewport,
  selectDataMetadata,
  selectDocumentById,
  updateVolumeSettings,
  useAppDispatch,
  useAppSelector,
} from "shared/store";
import {
  defaultVolumeSettings,
  type VolumeDocument,
} from "shared/types/document";
import { CropBoxControls } from "../CropBoxControls";
import { RenderingControls } from "../RenderingControls";
import { PanelAccordion } from "./styled";

/**
 * Volume attribute panel.
 * Contains all volume-specific controls: transfer function, crop, and rendering settings.
 */
export function VolumeAttributePanel() {
  const dispatch = useAppDispatch();

  // Get active document via viewport
  const activeViewport = useAppSelector(selectActiveViewport);
  const documentId = activeViewport?.documentId;
  const document = useAppSelector((state) =>
    selectDocumentById(state, documentId ?? null)
  ) as VolumeDocument | undefined;

  // Get data metadata for histogram
  const dataId = document?.dataId;
  const dataMetadata = useAppSelector((state) =>
    dataId ? selectDataMetadata(state, dataId) : undefined
  );

  // Use ref to avoid recreating handleChange when values change
  const valueRef = useRef<TransferFunctionValue | null>(null);

  // Use document settings if loaded, otherwise use defaults
  const settings = document?.settings ?? defaultVolumeSettings;
  const transferFunctionValue: TransferFunctionValue = {
    colormap: settings.colormap,
    opacity: settings.opacity,
    rangeMin: settings.rangeMin,
    rangeMax: settings.rangeMax,
    colormapMin: settings.colormapMin,
    colormapMax: settings.colormapMax,
  };

  // Keep ref in sync
  valueRef.current = transferFunctionValue;

  const handleChange = useCallback(
    (updater: TransferFunctionUpdater) => {
      if (!documentId || !valueRef.current) return;

      // Handle functional update
      const newValue =
        typeof updater === "function" ? updater(valueRef.current) : updater;

      dispatch(
        updateVolumeSettings(documentId, {
          colormap: newValue.colormap,
          opacity: newValue.opacity,
          rangeMin: newValue.rangeMin,
          rangeMax: newValue.rangeMax,
          colormapMin: newValue.colormapMin,
          colormapMax: newValue.colormapMax,
        })
      );
    },
    [documentId, dispatch]
  );

  return (
    <>
      <PanelAccordion title="Transfer Function">
        <TransferFunctionEditor
          value={transferFunctionValue}
          histogram={dataMetadata?.histogram}
          onChange={handleChange}
        />
      </PanelAccordion>
      <PanelAccordion title="Crop">
        <CropBoxControls />
      </PanelAccordion>
      <PanelAccordion title="Advanced Rendering Settings" defaultCollapsed>
        <RenderingControls />
      </PanelAccordion>
    </>
  );
}
