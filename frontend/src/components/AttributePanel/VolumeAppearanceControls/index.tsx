import { ColormapRangeSlider } from "components/ColormapRangeSlider";
import { HistogramRangeSlider } from "components/HistogramRangeSlider";
import { Slider } from "components/Slider";
import { useVolumeStore } from "store/volumeStore";
import type { ColormapName } from "types";
import {
  NoVolumeMessage,
  SectionTitle,
  Select,
  SelectContainer,
  SelectLabel,
} from "./styled";

const COLORMAP_OPTIONS: { value: ColormapName; label: string }[] = [
  { value: "grayscale", label: "Grayscale" },
  { value: "turbo", label: "Turbo" },
  { value: "viridis", label: "Viridis" },
  { value: "plasma", label: "Plasma" },
];

export function VolumeAppearanceControls() {
  const activeVolumeId = useVolumeStore((state) => state.activeVolumeId);
  const volume = useVolumeStore((state) =>
    state.activeVolumeId ? state.volumes[state.activeVolumeId] : null
  );
  const updateVolumeAppearance = useVolumeStore(
    (state) => state.updateVolumeAppearance
  );

  if (!activeVolumeId || !volume) {
    return <NoVolumeMessage>No volume loaded</NoVolumeMessage>;
  }

  const { opacity, rangeMin, rangeMax, colormap, colormapMin, colormapMax } =
    volume.appearance;

  return (
    <div>
      <SectionTitle>Appearance</SectionTitle>

      <SelectContainer>
        <SelectLabel>Colormap</SelectLabel>
        <Select
          value={colormap}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            updateVolumeAppearance(activeVolumeId, {
              colormap: e.target.value as ColormapName,
            })
          }
        >
          {COLORMAP_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </SelectContainer>

      <Slider
        label="Opacity"
        value={opacity}
        min={0}
        max={1}
        step={0.01}
        onChange={(value) =>
          updateVolumeAppearance(activeVolumeId, { opacity: value })
        }
      />

      <HistogramRangeSlider
        label="Attenuation Range"
        minValue={rangeMin}
        maxValue={rangeMax}
        min={0}
        max={1}
        minGap={0.01}
        histogram={volume.histogram}
        colormap={colormap}
        colormapMin={colormapMin}
        colormapMax={colormapMax}
        onChange={(rangeMin, rangeMax) =>
          updateVolumeAppearance(activeVolumeId, {
            rangeMin,
            rangeMax,
          })
        }
      />

      <ColormapRangeSlider
        label="Colormap Range"
        colormap={colormap}
        minValue={colormapMin}
        maxValue={colormapMax}
        onChange={(colormapMin, colormapMax) =>
          updateVolumeAppearance(activeVolumeId, {
            colormapMin,
            colormapMax,
          })
        }
      />
    </div>
  );
}
