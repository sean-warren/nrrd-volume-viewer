import { Eye, EyeOff } from "lucide-react";
import { useCallback, useMemo } from "react";
import { RangeSlider, Toggle } from "shared/components";
import {
  selectActiveVolume,
  selectCropBox,
  updateCropBox,
  useAppDispatch,
  useAppSelector,
} from "shared/store";
import { ToggleGroup, VisibilityButton } from "./styled";

type Axis = 0 | 1 | 2;

const AXIS_LABELS: Record<Axis, string> = {
  0: "X",
  1: "Y",
  2: "Z",
};

export function CropBoxControls() {
  const dispatch = useAppDispatch();
  const cropBox = useAppSelector(selectCropBox);
  const volume = useAppSelector(selectActiveVolume);

  // Calculate real world dimensions from volume
  const worldSize = useMemo<[number, number, number]>(() => {
    if (!volume) return [1, 1, 1];
    return [
      volume.shape[0] * volume.voxelSize,
      volume.shape[1] * volume.voxelSize,
      volume.shape[2] * volume.voxelSize,
    ];
  }, [volume]);

  // Convert normalized (0-1) to world coordinates
  const toWorld = (normalized: number, axis: Axis) =>
    normalized * worldSize[axis];

  // Convert center + extents to min/max in world coordinates
  const getRange = (axis: Axis): [number, number] => {
    const halfExtent = cropBox.extents[axis] / 2;
    const normalizedMin = cropBox.center[axis] - halfExtent;
    const normalizedMax = cropBox.center[axis] + halfExtent;
    return [toWorld(normalizedMin, axis), toWorld(normalizedMax, axis)];
  };

  // Create handler for a specific axis (receives world coords, stores normalized)
  const handleAxisChange = useCallback(
    (axis: Axis) => (worldMin: number, worldMax: number) => {
      const normalizedMin = worldMin / worldSize[axis];
      const normalizedMax = worldMax / worldSize[axis];
      const center = [...cropBox.center] as [number, number, number];
      const extents = [...cropBox.extents] as [number, number, number];
      center[axis] = (normalizedMin + normalizedMax) / 2;
      extents[axis] = normalizedMax - normalizedMin;
      dispatch(updateCropBox({ center, extents }));
    },
    [cropBox.center, cropBox.extents, dispatch, worldSize]
  );

  const [minX, maxX] = getRange(0);
  const [minY, maxY] = getRange(1);
  const [minZ, maxZ] = getRange(2);

  // Minimum gap is 1 voxel in world units
  const minGap = volume?.voxelSize ?? 0.01;

  return (
    <div>
      <ToggleGroup>
        <Toggle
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
      </ToggleGroup>

      <RangeSlider
        label={AXIS_LABELS[0]}
        min={0}
        max={worldSize[0]}
        minValue={minX}
        maxValue={maxX}
        minGap={minGap}
        disabled={!cropBox.enabled}
        unit="mm"
        onChange={handleAxisChange(0)}
      />
      <RangeSlider
        label={AXIS_LABELS[1]}
        min={0}
        max={worldSize[1]}
        minValue={minY}
        maxValue={maxY}
        minGap={minGap}
        disabled={!cropBox.enabled}
        unit="mm"
        onChange={handleAxisChange(1)}
      />
      <RangeSlider
        label={AXIS_LABELS[2]}
        min={0}
        max={worldSize[2]}
        minValue={minZ}
        maxValue={maxZ}
        minGap={minGap}
        disabled={!cropBox.enabled}
        unit="mm"
        onChange={handleAxisChange(2)}
      />
    </div>
  );
}
