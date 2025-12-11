import { RangeSlider } from "components/RangeSlider";
import { useVolumeStore } from "store/volumeStore";
import {
  Checkbox,
  CheckboxContainer,
  CheckboxLabel,
  SectionTitle,
} from "../VolumeAppearanceControls/styled";

export function CropBoxControls() {
  const cropBox = useVolumeStore((s) => s.renderingSettings.cropBox);
  const updateCropBox = useVolumeStore((s) => s.updateCropBox);

  // Convert center + extents to min/max for UI
  const minX = cropBox.center[0] - cropBox.extents[0] / 2;
  const maxX = cropBox.center[0] + cropBox.extents[0] / 2;
  const minY = cropBox.center[1] - cropBox.extents[1] / 2;
  const maxY = cropBox.center[1] + cropBox.extents[1] / 2;
  const minZ = cropBox.center[2] - cropBox.extents[2] / 2;
  const maxZ = cropBox.center[2] + cropBox.extents[2] / 2;

  const handleXChange = (newMin: number, newMax: number) => {
    const center: [number, number, number] = [
      (newMin + newMax) / 2,
      cropBox.center[1],
      cropBox.center[2],
    ];
    const extents: [number, number, number] = [
      newMax - newMin,
      cropBox.extents[1],
      cropBox.extents[2],
    ];
    updateCropBox({ center, extents });
  };

  const handleYChange = (newMin: number, newMax: number) => {
    const center: [number, number, number] = [
      cropBox.center[0],
      (newMin + newMax) / 2,
      cropBox.center[2],
    ];
    const extents: [number, number, number] = [
      cropBox.extents[0],
      newMax - newMin,
      cropBox.extents[2],
    ];
    updateCropBox({ center, extents });
  };

  const handleZChange = (newMin: number, newMax: number) => {
    const center: [number, number, number] = [
      cropBox.center[0],
      cropBox.center[1],
      (newMin + newMax) / 2,
    ];
    const extents: [number, number, number] = [
      cropBox.extents[0],
      cropBox.extents[1],
      newMax - newMin,
    ];
    updateCropBox({ center, extents });
  };

  return (
    <div>
      <SectionTitle>Crop Box</SectionTitle>

      <CheckboxContainer>
        <Checkbox
          type="checkbox"
          checked={cropBox.enabled}
          onChange={(e) => updateCropBox({ enabled: e.target.checked })}
        />
        <CheckboxLabel>Enable crop box</CheckboxLabel>
      </CheckboxContainer>

      {cropBox.enabled && (
        <>
          <RangeSlider
            label="X Range"
            min={0}
            max={1}
            minValue={minX}
            maxValue={maxX}
            minGap={0.01}
            onChange={handleXChange}
          />
          <RangeSlider
            label="Y Range"
            min={0}
            max={1}
            minValue={minY}
            maxValue={maxY}
            minGap={0.01}
            onChange={handleYChange}
          />
          <RangeSlider
            label="Z Range"
            min={0}
            max={1}
            minValue={minZ}
            maxValue={maxZ}
            minGap={0.01}
            onChange={handleZChange}
          />
        </>
      )}
    </div>
  );
}
