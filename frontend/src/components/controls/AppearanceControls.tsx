import type { VolumeData } from "../../lib/nrrdLoader";
import { useVolumeStore } from "../../store/volumeStore";
import type { ColormapType } from "../../types/volume";
import { RangeMapper } from "../RangeMapper";

interface AppearanceControlsProps {
  volumeData: VolumeData;
}

export function AppearanceControls({ volumeData }: AppearanceControlsProps) {
  const {
    opacity,
    setOpacity,
    colormap,
    setColormap,
    windowMin,
    windowMax,
    setWindow,
    isosurface,
  } = useVolumeStore();

  const disabled = isosurface;

  return (
    <>
      <RangeMapper
        data={volumeData.data}
        min={windowMin}
        max={windowMax}
        onChange={setWindow}
      />

      <label style={{ color: disabled ? "#666" : "#ccc", fontSize: "12px" }}>
        Opacity: {opacity.toFixed(2)}
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={opacity}
          onChange={(e) => setOpacity(parseFloat(e.target.value))}
          style={{ width: "100%", marginTop: "4px" }}
          disabled={disabled}
        />
      </label>

      <label style={{ color: disabled ? "#666" : "#ccc", fontSize: "12px" }}>
        Colormap
        <select
          value={colormap}
          onChange={(e) => setColormap(e.target.value as ColormapType)}
          style={{
            width: "100%",
            marginTop: "4px",
            padding: "4px",
            backgroundColor: disabled ? "#2a2a2a" : "#3a3a3a",
            color: disabled ? "#666" : "#fff",
            border: "1px solid #555",
            borderRadius: "4px",
          }}
          disabled={disabled}
        >
          <option value="grayscale">Grayscale</option>
          <option value="turbo">Turbo Rainbow</option>
          <option value="viridis">Viridis</option>
          <option value="plasma">Plasma</option>
        </select>
      </label>
    </>
  );
}
