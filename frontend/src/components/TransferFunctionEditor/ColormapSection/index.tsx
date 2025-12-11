import { memo, useCallback } from "react";
import { ColormapSelector } from "../ColormapSelector";
import type { ColormapName } from "../colormaps";
import type { TransferFunctionUpdater } from "../types";

interface ColormapSectionProps {
  colormap: ColormapName;
  onChange: (updater: TransferFunctionUpdater) => void;
}

export const ColormapSection = memo(function ColormapSection({
  colormap,
  onChange,
}: ColormapSectionProps) {
  const handleChange = useCallback(
    (newColormap: ColormapName) => {
      onChange((prev) => ({ ...prev, colormap: newColormap }));
    },
    [onChange]
  );

  return <ColormapSelector value={colormap} onChange={handleChange} />;
});
