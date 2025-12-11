import { Checkbox, Select } from "shared/components";
import { useVolumeStore } from "shared/store/volumeStore";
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
  const jitterMethod = useVolumeStore((s) => s.renderingSettings.jitterMethod);
  const setJitterMethod = useVolumeStore((s) => s.setJitterMethod);
  const stepSizeMultiplier = useVolumeStore(
    (s) => s.renderingSettings.stepSizeMultiplier
  );
  const setStepSizeMultiplier = useVolumeStore((s) => s.setStepSizeMultiplier);
  const adaptiveStepping = useVolumeStore(
    (s) => s.renderingSettings.adaptiveStepping
  );
  const setAdaptiveStepping = useVolumeStore((s) => s.setAdaptiveStepping);
  const volumeFilter = useVolumeStore((s) => s.renderingSettings.volumeFilter);
  const setVolumeFilter = useVolumeStore((s) => s.setVolumeFilter);
  const occupancySkipping = useVolumeStore(
    (s) => s.renderingSettings.occupancySkipping
  );
  const setOccupancySkipping = useVolumeStore((s) => s.setOccupancySkipping);
  const occupancyDebugMode = useVolumeStore(
    (s) => s.renderingSettings.occupancyDebugMode
  );
  const setOccupancyDebugMode = useVolumeStore((s) => s.setOccupancyDebugMode);
  const macroCellSize = useVolumeStore(
    (s) => s.renderingSettings.macroCellSize
  );
  const setMacroCellSize = useVolumeStore((s) => s.setMacroCellSize);

  return (
    <div>
      <Checkbox
        label="Gradient-adaptive step sizing"
        checked={adaptiveStepping}
        onChange={setAdaptiveStepping}
      />

      <Select
        label="Step Size (voxels)"
        value={stepSizeMultiplier}
        options={STEP_SIZE_OPTIONS}
        disabled={adaptiveStepping}
        onChange={(value) =>
          setStepSizeMultiplier(Number(value) as StepSizeMultiplier)
        }
      />

      <Select
        label="Jitter Method"
        value={jitterMethod}
        options={JITTER_OPTIONS}
        onChange={(value) => setJitterMethod(value as JitterMethod)}
      />

      <Select
        label="Volume Filter"
        value={volumeFilter}
        options={VOLUME_FILTER_OPTIONS}
        onChange={(value) => setVolumeFilter(value as VolumeFilter)}
      />

      <Checkbox
        label="Empty-space skipping"
        checked={occupancySkipping}
        onChange={setOccupancySkipping}
      />

      {occupancySkipping && (
        <>
          <Select
            label="Grid Cell Size"
            value={macroCellSize}
            options={MACRO_CELL_SIZE_OPTIONS}
            onChange={(value) =>
              setMacroCellSize(Number(value) as MacroCellSize)
            }
          />

          <Checkbox
            label="Show occupancy grid debug"
            checked={occupancyDebugMode}
            onChange={setOccupancyDebugMode}
          />
        </>
      )}
    </div>
  );
}
