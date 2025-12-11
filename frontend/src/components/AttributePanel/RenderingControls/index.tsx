import { useVolumeStore } from "store/volumeStore";
import type {
  JitterMethod,
  MacroCellSize,
  StepSizeMultiplier,
  VolumeFilter,
} from "types";
import {
  Checkbox,
  CheckboxContainer,
  CheckboxLabel,
  SectionTitle,
  Select,
  SelectContainer,
  SelectLabel,
} from "../VolumeAppearanceControls/styled";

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
      <SectionTitle>Rendering</SectionTitle>

      <CheckboxContainer>
        <Checkbox
          type="checkbox"
          checked={adaptiveStepping}
          onChange={(e) => setAdaptiveStepping(e.target.checked)}
        />
        <CheckboxLabel>Gradient-adaptive step sizing</CheckboxLabel>
      </CheckboxContainer>

      <SelectContainer>
        <SelectLabel>Step Size (voxels)</SelectLabel>
        <Select
          disabled={adaptiveStepping}
          value={stepSizeMultiplier}
          onChange={(e) =>
            setStepSizeMultiplier(Number(e.target.value) as StepSizeMultiplier)
          }
        >
          {STEP_SIZE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </SelectContainer>

      <SelectContainer>
        <SelectLabel>Jitter Method</SelectLabel>
        <Select
          value={jitterMethod}
          onChange={(e) => setJitterMethod(e.target.value as JitterMethod)}
        >
          {JITTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </SelectContainer>

      <SelectContainer>
        <SelectLabel>Volume Filter</SelectLabel>
        <Select
          value={volumeFilter}
          onChange={(e) => setVolumeFilter(e.target.value as VolumeFilter)}
        >
          {VOLUME_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </SelectContainer>

      <CheckboxContainer>
        <Checkbox
          type="checkbox"
          checked={occupancySkipping}
          onChange={(e) => setOccupancySkipping(e.target.checked)}
        />
        <CheckboxLabel>Empty-space skipping</CheckboxLabel>
      </CheckboxContainer>

      {occupancySkipping && (
        <>
          <SelectContainer>
            <SelectLabel>Grid Cell Size</SelectLabel>
            <Select
              value={macroCellSize}
              onChange={(e) =>
                setMacroCellSize(Number(e.target.value) as MacroCellSize)
              }
            >
              {MACRO_CELL_SIZE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </SelectContainer>

          <CheckboxContainer>
            <Checkbox
              type="checkbox"
              checked={occupancyDebugMode}
              onChange={(e) => setOccupancyDebugMode(e.target.checked)}
            />
            <CheckboxLabel>Show occupancy grid debug</CheckboxLabel>
          </CheckboxContainer>
        </>
      )}
    </div>
  );
}
