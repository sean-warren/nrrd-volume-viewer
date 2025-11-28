import { useVolumeStore } from "store/volumeStore";
import type { JitterMethod, StepSizeMultiplier } from "types";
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

export function RenderingControls() {
  const jitterMethod = useVolumeStore((s) => s.renderingSettings.jitterMethod);
  const setJitterMethod = useVolumeStore((s) => s.setJitterMethod);
  const stepSizeMultiplier = useVolumeStore(
    (s) => s.renderingSettings.stepSizeMultiplier
  );
  const setStepSizeMultiplier = useVolumeStore((s) => s.setStepSizeMultiplier);
  const adaptiveQuality = useVolumeStore(
    (s) => s.renderingSettings.adaptiveQuality
  );
  const setAdaptiveQuality = useVolumeStore((s) => s.setAdaptiveQuality);

  return (
    <div>
      <SectionTitle>Rendering</SectionTitle>

      <SelectContainer>
        <SelectLabel>Step Size (voxels)</SelectLabel>
        <Select
          value={stepSizeMultiplier}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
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
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            setJitterMethod(e.target.value as JitterMethod)
          }
        >
          {JITTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </SelectContainer>

      <CheckboxContainer>
        <Checkbox
          type="checkbox"
          checked={adaptiveQuality}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setAdaptiveQuality(e.target.checked)
          }
        />
        <CheckboxLabel>Adaptive quality during interaction</CheckboxLabel>
      </CheckboxContainer>
    </div>
  );
}
