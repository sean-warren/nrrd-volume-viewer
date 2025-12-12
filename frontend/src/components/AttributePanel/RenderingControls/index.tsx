import { Checkbox, Select } from "shared/components";
import {
  selectAdaptiveStepping,
  selectJitterMethod,
  selectMacroCellSize,
  selectOccupancyDebugMode,
  selectOccupancySkipping,
  selectStepSizeMultiplier,
  selectVolumeFilter,
  setAdaptiveStepping,
  setJitterMethod,
  setMacroCellSize,
  setOccupancyDebugMode,
  setOccupancySkipping,
  setStepSizeMultiplier,
  setVolumeFilter,
  useAppDispatch,
  useAppSelector,
} from "shared/store";
import type {
  JitterMethod,
  MacroCellSize,
  StepSizeMultiplier,
  VolumeFilter,
} from "shared/types";

const JITTER_OPTIONS: { value: JitterMethod; label: string }[] = [
  { value: "none", label: "None" },
  { value: "wang_hash", label: "Wang Hash" },
  { value: "ign", label: "Interleaved Gradient Noise" },
  { value: "hybrid", label: "Hybrid" },
];

const STEP_SIZE_OPTIONS: { value: StepSizeMultiplier; label: string }[] = [
  { value: 0.25, label: "0.25 (Highest Quality)" },
  { value: 0.5, label: "0.5" },
  { value: 1, label: "1 (Default)" },
  { value: 2, label: "2" },
  { value: 4, label: "4 (Fastest)" },
];

const VOLUME_FILTER_OPTIONS: { value: VolumeFilter; label: string }[] = [
  { value: "linear", label: "Linear (Smooth)" },
  { value: "nearest", label: "Nearest (Sharp)" },
];

const MACRO_CELL_SIZE_OPTIONS: { value: MacroCellSize; label: string }[] = [
  { value: 4, label: "4 (Fine)" },
  { value: 8, label: "8" },
  { value: 16, label: "16 (Default)" },
  { value: 32, label: "32 (Coarse)" },
];

export function RenderingControls() {
  const dispatch = useAppDispatch();
  const jitterMethod = useAppSelector(selectJitterMethod);
  const stepSizeMultiplier = useAppSelector(selectStepSizeMultiplier);
  const adaptiveStepping = useAppSelector(selectAdaptiveStepping);
  const volumeFilter = useAppSelector(selectVolumeFilter);
  const occupancySkipping = useAppSelector(selectOccupancySkipping);
  const occupancyDebugMode = useAppSelector(selectOccupancyDebugMode);
  const macroCellSize = useAppSelector(selectMacroCellSize);

  return (
    <div>
      <Checkbox
        label="Gradient-adaptive step sizing"
        checked={adaptiveStepping}
        onChange={(checked) => dispatch(setAdaptiveStepping(checked))}
      />

      <Select
        label="Step Size (voxels)"
        value={stepSizeMultiplier}
        options={STEP_SIZE_OPTIONS}
        disabled={adaptiveStepping}
        onChange={(value) =>
          dispatch(setStepSizeMultiplier(Number(value) as StepSizeMultiplier))
        }
      />

      <Select
        label="Jitter Method"
        value={jitterMethod}
        options={JITTER_OPTIONS}
        onChange={(value) => dispatch(setJitterMethod(value as JitterMethod))}
      />

      <Select
        label="Volume Filter"
        value={volumeFilter}
        options={VOLUME_FILTER_OPTIONS}
        onChange={(value) => dispatch(setVolumeFilter(value as VolumeFilter))}
      />

      <Checkbox
        label="Empty-space skipping"
        checked={occupancySkipping}
        onChange={(checked) => dispatch(setOccupancySkipping(checked))}
      />

      {occupancySkipping && (
        <>
          <Select
            label="Grid Cell Size"
            value={macroCellSize}
            options={MACRO_CELL_SIZE_OPTIONS}
            onChange={(value) =>
              dispatch(setMacroCellSize(Number(value) as MacroCellSize))
            }
          />

          <Checkbox
            label="Show occupancy grid debug"
            checked={occupancyDebugMode}
            onChange={(checked) => dispatch(setOccupancyDebugMode(checked))}
          />
        </>
      )}
    </div>
  );
}
