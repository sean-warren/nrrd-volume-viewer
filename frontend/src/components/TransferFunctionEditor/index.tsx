import { AttenuationSection } from "./AttenuationSection";
import { ColormapRangeSection } from "./ColormapRangeSection";
import { ColormapSection } from "./ColormapSection";
import { OpacitySection } from "./OpacitySection";
import { Container } from "./styled";
import type { TransferFunctionEditorProps } from "./types";

export type {
  TransferFunctionEditorProps,
  TransferFunctionUpdater,
  TransferFunctionValue,
} from "./types";

/**
 * Self-contained transfer function editor component.
 *
 * Provides controls for:
 * - Colormap selection
 * - Opacity adjustment
 * - Attenuation range (with histogram visualization)
 * - Colormap range (which portion of colormap to use)
 */
export function TransferFunctionEditor({
  value,
  histogram,
  onChange,
}: TransferFunctionEditorProps) {
  return (
    <Container>
      <ColormapSection colormap={value.colormap} onChange={onChange} />
      <OpacitySection opacity={value.opacity} onChange={onChange} />
      <AttenuationSection
        rangeMin={value.rangeMin}
        rangeMax={value.rangeMax}
        colormap={value.colormap}
        colormapMin={value.colormapMin}
        colormapMax={value.colormapMax}
        opacity={value.opacity}
        histogram={histogram}
        onChange={onChange}
      />
      <ColormapRangeSection
        colormap={value.colormap}
        colormapMin={value.colormapMin}
        colormapMax={value.colormapMax}
        onChange={onChange}
      />
    </Container>
  );
}
