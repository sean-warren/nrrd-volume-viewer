import { memo, useCallback, useState } from "react";
import { CanvasRangeSlider } from "../CanvasRangeSlider";
import type { ColormapName } from "../colormaps";
import { EditableRange } from "shared/components";
import { clearCanvas, renderHistogram } from "../lib";
import { Header, Label, OverlayButton, Row } from "../styled";
import type { TransferFunctionUpdater } from "../types";

interface AttenuationSectionProps {
  rangeMin: number;
  rangeMax: number;
  colormap: ColormapName;
  colormapMin: number;
  colormapMax: number;
  opacity: number;
  histogram?: Float32Array;
  onChange: (updater: TransferFunctionUpdater) => void;
}

export const AttenuationSection = memo(function AttenuationSection({
  rangeMin,
  rangeMax,
  colormap,
  colormapMin,
  colormapMax,
  opacity,
  histogram,
  onChange,
}: AttenuationSectionProps) {
  const [useLogScale, setUseLogScale] = useState(true);

  const handleRangeChange = useCallback(
    (newRangeMin: number, newRangeMax: number) => {
      onChange((prev) => ({
        ...prev,
        rangeMin: newRangeMin,
        rangeMax: newRangeMax,
      }));
    },
    [onChange]
  );

  const handleSliderChange = useCallback(
    ([min, max]: [number, number]) => handleRangeChange(min, max),
    [handleRangeChange]
  );

  const toggleLogScale = useCallback(() => {
    setUseLogScale((prev) => !prev);
  }, []);

  const renderCanvas = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      clearCanvas(ctx, width, height);
      if (histogram) {
        renderHistogram(ctx, width, height, {
          histogram,
          logScale: useLogScale,
          activeRange: [rangeMin, rangeMax],
          colormap,
          colormapRange: [colormapMin, colormapMax],
          opacity,
        });
      }
    },
    [
      histogram,
      useLogScale,
      rangeMin,
      rangeMax,
      colormap,
      colormapMin,
      colormapMax,
      opacity,
    ]
  );

  return (
    <Row>
      <Header>
        <Label>Attenuation Range</Label>
        <EditableRange
          minValue={rangeMin}
          maxValue={rangeMax}
          onChange={handleRangeChange}
        />
      </Header>
      <CanvasRangeSlider
        value={[rangeMin, rangeMax]}
        height={140}
        onChange={handleSliderChange}
        renderCanvas={renderCanvas}
      >
        <OverlayButton
          onClick={toggleLogScale}
          title={useLogScale ? "Switch to linear scale" : "Switch to log scale"}
        >
          {useLogScale ? "log" : "lin"}
        </OverlayButton>
      </CanvasRangeSlider>
    </Row>
  );
});
