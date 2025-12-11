import { memo, useCallback } from "react";
import { CanvasRangeSlider } from "../CanvasRangeSlider";
import type { ColormapName } from "../colormaps";
import { EditableRange } from "shared/components";
import { renderColormapGradient } from "../lib";
import { Header, Label, Row } from "../styled";
import type { TransferFunctionUpdater } from "../types";

interface ColormapRangeSectionProps {
  colormap: ColormapName;
  colormapMin: number;
  colormapMax: number;
  onChange: (updater: TransferFunctionUpdater) => void;
}

export const ColormapRangeSection = memo(function ColormapRangeSection({
  colormap,
  colormapMin,
  colormapMax,
  onChange,
}: ColormapRangeSectionProps) {
  const handleRangeChange = useCallback(
    (newColormapMin: number, newColormapMax: number) => {
      onChange((prev) => ({
        ...prev,
        colormapMin: newColormapMin,
        colormapMax: newColormapMax,
      }));
    },
    [onChange]
  );

  const handleSliderChange = useCallback(
    ([min, max]: [number, number]) => handleRangeChange(min, max),
    [handleRangeChange]
  );

  const renderCanvas = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      renderColormapGradient(ctx, width, height, {
        colormap,
        activeRange: [colormapMin, colormapMax],
      });
    },
    [colormap, colormapMin, colormapMax]
  );

  return (
    <Row>
      <Header>
        <Label>Colormap Range</Label>
        <EditableRange
          minValue={colormapMin}
          maxValue={colormapMax}
          asPercent
          onChange={handleRangeChange}
        />
      </Header>
      <CanvasRangeSlider
        value={[colormapMin, colormapMax]}
        height={32}
        onChange={handleSliderChange}
        renderCanvas={renderCanvas}
      />
    </Row>
  );
});
