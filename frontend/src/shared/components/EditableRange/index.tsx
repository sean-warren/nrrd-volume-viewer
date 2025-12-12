import { memo, useCallback } from "react";
import { EditableValue } from "../EditableValue";
import { Container, Separator } from "./styled";

export interface EditableRangeProps {
  /** Current minimum value of the range */
  minValue: number;
  /** Current maximum value of the range */
  maxValue: number;
  /** Absolute minimum allowed (default: 0) */
  min?: number;
  /** Absolute maximum allowed (default: 1) */
  max?: number;
  /** Minimum gap between min and max values (default: 0.01) */
  minGap?: number;
  /** Decimal places for display (default: 2) */
  precision?: number;
  /** Unit suffix to display (e.g., "mm", "%") */
  unit?: string;
  /** Text between min and max values (default: "-") */
  separator?: string;
  /** Called when either value changes with (min, max) */
  onChange: (min: number, max: number) => void;
  /** CSS class for styled-component composition */
  className?: string;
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
  unit,
  separator = "-",
  onChange,
  className,
}: EditableRangeProps) {
  const suffix = unit ? (unit === "%" ? unit : ` ${unit}`) : "";

  const formatValue = (v: number) => `${v.toFixed(precision)}${suffix}`;

  const handleMinChange = useCallback(
    (newMin: number) => {
      const clampedMin = Math.min(newMin, maxValue - minGap);
      onChange(Math.max(min, clampedMin), maxValue);
    },
    [maxValue, minGap, min, onChange]
  );

  const handleMaxChange = useCallback(
    (newMax: number) => {
      const clampedMax = Math.max(newMax, minValue + minGap);
      onChange(minValue, Math.min(max, clampedMax));
    },
    [minValue, minGap, max, onChange]
  );

  return (
    <Container className={className}>
      <EditableValue
        displayValue={formatValue(minValue)}
        value={minValue}
        min={min}
        max={maxValue - minGap}
        onChange={handleMinChange}
      />
      <Separator>{separator}</Separator>
      <EditableValue
        displayValue={formatValue(maxValue)}
        value={maxValue}
        min={minValue + minGap}
        max={max}
        onChange={handleMaxChange}
      />
    </Container>
  );
});
