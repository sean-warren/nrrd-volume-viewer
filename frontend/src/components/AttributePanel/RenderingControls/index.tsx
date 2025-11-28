import { useVolumeStore } from "store/volumeStore";
import type { JitterMethod } from "types";
import {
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

export function RenderingControls() {
  const jitterMethod = useVolumeStore((s) => s.renderingSettings.jitterMethod);
  const setJitterMethod = useVolumeStore((s) => s.setJitterMethod);

  return (
    <div>
      <SectionTitle>Rendering</SectionTitle>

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
    </div>
  );
}
