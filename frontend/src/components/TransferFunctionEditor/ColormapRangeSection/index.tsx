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
  // EditableRange works with display values (0-100), convert to/from normalized (0-1)
  const handleRangeChange = useCallback(
    (newMin: number, newMax: number) => {
      onChange((prev) => ({
        ...prev,
        colormapMin: newMin / 100,
        colormapMax: newMax / 100,
      }));
    },
    [onChange]
  );

  const handleSliderChange = useCallback(
    ([min, max]: [number, number]) => {
      onChange((prev) => ({
        ...prev,
        colormapMin: min,
        colormapMax: max,
      }));
    },
    [onChange]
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
          minValue={colormapMin * 100}
          maxValue={colormapMax * 100}
          min={0}
          max={100}
          precision={0}
          unit="%"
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
