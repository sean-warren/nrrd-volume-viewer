import { memo, useCallback } from "react";
import { Slider } from "shared/components/Slider";
import type { TransferFunctionUpdater } from "../types";

interface OpacitySectionProps {
  opacity: number;
  onChange: (updater: TransferFunctionUpdater) => void;
}

export const OpacitySection = memo(function OpacitySection({
  opacity,
  onChange,
}: OpacitySectionProps) {
  const handleChange = useCallback(
    (newOpacity: number) => {
      onChange((prev) => ({ ...prev, opacity: newOpacity }));
    },
    [onChange]
  );

  return (
    <Slider
      label="Opacity"
      value={opacity}
      min={0}
      max={1}
      step={0.01}
      onChange={handleChange}
    />
  );
});
