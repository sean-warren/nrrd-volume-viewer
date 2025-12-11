import { memo, useCallback } from "react";
import { EditableValue } from "../EditableValue";
import { Container, Separator } from "./styled";

export interface EditableRangeProps {
  /** Current min value */
  minValue: number;
  /** Current max value */
  maxValue: number;
  /** Minimum allowed value */
  min?: number;
  /** Maximum allowed value */
  max?: number;
  /** Minimum gap between min and max */
  minGap?: number;
  /** Number of decimal places to display */
  precision?: number;
  /** Whether to show as percentage (multiplies display by 100) */
  asPercent?: boolean;
  /** Called when range changes */
  onChange: (min: number, max: number) => void;
}

/**
 * Inline editable range display (e.g., "0.25 - 0.75").
 * Each value can be double-clicked to edit.
 */
export const EditableRange = memo(function EditableRange({
  minValue,
  maxValue,
  min = 0,
  max = 1,
  minGap = 0.01,
  precision = 2,
  asPercent = false,
  onChange,
}: EditableRangeProps) {
  const displayMultiplier = asPercent ? 100 : 1;
  const suffix = asPercent ? "%" : "";

  const formatValue = (v: number) =>
    `${(v * displayMultiplier).toFixed(asPercent ? 0 : precision)}${suffix}`;

  const handleMinChange = useCallback(
    (newMin: number) => {
      const actualMin = asPercent ? newMin / 100 : newMin;
      const clampedMin = Math.min(actualMin, maxValue - minGap);
      onChange(Math.max(min, clampedMin), maxValue);
    },
    [asPercent, maxValue, minGap, min, onChange]
  );

  const handleMaxChange = useCallback(
    (newMax: number) => {
      const actualMax = asPercent ? newMax / 100 : newMax;
      const clampedMax = Math.max(actualMax, minValue + minGap);
      onChange(minValue, Math.min(max, clampedMax));
    },
    [asPercent, minValue, minGap, max, onChange]
  );

  return (
    <Container>
      <EditableValue
        displayValue={formatValue(minValue)}
        value={asPercent ? minValue * 100 : minValue}
        min={asPercent ? min * 100 : min}
        max={asPercent ? (maxValue - minGap) * 100 : maxValue - minGap}
        onChange={handleMinChange}
      />
      <Separator>-</Separator>
      <EditableValue
        displayValue={formatValue(maxValue)}
        value={asPercent ? maxValue * 100 : maxValue}
        min={asPercent ? (minValue + minGap) * 100 : minValue + minGap}
        max={asPercent ? max * 100 : max}
        onChange={handleMaxChange}
      />
    </Container>
  );
});
