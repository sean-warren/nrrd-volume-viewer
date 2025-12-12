import { Eye, EyeOff } from "lucide-react";
import { useCallback } from "react";
import { Checkbox } from "shared/components";
import { RangeSlider } from "shared/components/RangeSlider";
import {
  selectCropBox,
  updateCropBox,
  useAppDispatch,
  useAppSelector,
} from "shared/store";
import { CheckboxRow, VisibilityButton } from "./styled";

type Axis = 0 | 1 | 2;

const AXIS_LABELS: Record<Axis, string> = {
  0: "X Range",
  1: "Y Range",
  2: "Z Range",
};

export function CropBoxControls() {
  const dispatch = useAppDispatch();
  const cropBox = useAppSelector(selectCropBox);

  // Convert center + extents to min/max for a given axis
  const getRange = (axis: Axis): [number, number] => {
    const halfExtent = cropBox.extents[axis] / 2;
    return [
      cropBox.center[axis] - halfExtent,
      cropBox.center[axis] + halfExtent,
    ];
  };

  // Create handler for a specific axis
  const handleAxisChange = useCallback(
    (axis: Axis) => (newMin: number, newMax: number) => {
      const center = [...cropBox.center] as [number, number, number];
      const extents = [...cropBox.extents] as [number, number, number];
      center[axis] = (newMin + newMax) / 2;
      extents[axis] = newMax - newMin;
      dispatch(updateCropBox({ center, extents }));
    },
    [cropBox.center, cropBox.extents, dispatch]
  );

  const [minX, maxX] = getRange(0);
  const [minY, maxY] = getRange(1);
  const [minZ, maxZ] = getRange(2);

  return (
    <div>
      <CheckboxRow>
        <Checkbox
          label="Apply crop"
          checked={cropBox.enabled}
          onChange={(checked) => dispatch(updateCropBox({ enabled: checked }))}
        />
        <VisibilityButton
          onClick={() =>
            dispatch(updateCropBox({ showBounds: !cropBox.showBounds }))
          }
          $visible={cropBox.showBounds}
          title={cropBox.showBounds ? "Hide bounds" : "Show bounds"}
        >
          {cropBox.showBounds ? <Eye size={16} /> : <EyeOff size={16} />}
        </VisibilityButton>
      </CheckboxRow>

      <RangeSlider
        label={AXIS_LABELS[0]}
        min={0}
        max={1}
        minValue={minX}
        maxValue={maxX}
        minGap={0.01}
        disabled={!cropBox.enabled}
        onChange={handleAxisChange(0)}
      />
      <RangeSlider
        label={AXIS_LABELS[1]}
        min={0}
        max={1}
        minValue={minY}
        maxValue={maxY}
        minGap={0.01}
        disabled={!cropBox.enabled}
        onChange={handleAxisChange(1)}
      />
      <RangeSlider
        label={AXIS_LABELS[2]}
        min={0}
        max={1}
        minValue={minZ}
        maxValue={maxZ}
        minGap={0.01}
        disabled={!cropBox.enabled}
        onChange={handleAxisChange(2)}
      />
    </div>
  );
}
