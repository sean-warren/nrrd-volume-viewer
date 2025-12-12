import { EditableRange } from "shared/components";
import { useCallback, useRef } from "react";
import {
  RangeHandle,
  RangeSliderContainer,
  RangeSliderHeader,
  RangeSliderLabel,
  RangeTrack,
  RangeTrackBackground,
  RangeTrackFill,
} from "./styled";

export interface RangeSliderProps {
  /** Label displayed above the slider */
  label: string;
  /** Current minimum value */
  minValue: number;
  /** Current maximum value */
  maxValue: number;
  /** Absolute minimum allowed */
  min: number;
  /** Absolute maximum allowed */
  max: number;
  /** Minimum gap between min and max values */
  minGap: number;
  /** Disables interaction when true (default: false) */
  disabled?: boolean;
  /** Unit suffix for display (e.g., "mm", "%") */
  unit?: string;
  /** Called when either handle is dragged or values edited */
  onChange: (minValue: number, maxValue: number) => void;
  /** CSS class for styled-component composition */
  className?: string;
}

/**
 * Dual-handle range slider with label and editable values.
 */
export const RangeSlider = ({
  label,
  minValue,
  maxValue,
  min,
  max,
  minGap,
  disabled = false,
  unit,
  onChange,
  className,
}: RangeSliderProps) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<"min" | "max" | null>(null);

  const getValueFromPosition = useCallback(
    (clientX: number): number => {
      if (!trackRef.current) return 0;
      const rect = trackRef.current.getBoundingClientRect();
      const percent = Math.max(
        0,
        Math.min(1, (clientX - rect.left) / rect.width)
      );
      const value = min + percent * (max - min);
      // Round to 3 decimal places to avoid floating point noise
      return Math.round(value * 1000) / 1000;
    },
    [min, max]
  );

  const handleMouseDown = useCallback(
    (handle: "min" | "max") => (e: React.MouseEvent) => {
      e.preventDefault();
      draggingRef.current = handle;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const newValue = getValueFromPosition(moveEvent.clientX);

        if (draggingRef.current === "min") {
          const clampedMin = Math.min(newValue, maxValue - minGap);
          onChange(Math.max(min, clampedMin), maxValue);
        } else if (draggingRef.current === "max") {
          const clampedMax = Math.max(newValue, minValue + minGap);
          onChange(minValue, Math.min(max, clampedMax));
        }
      };

      const handleMouseUp = () => {
        draggingRef.current = null;
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [getValueFromPosition, minValue, maxValue, min, max, minGap, onChange]
  );

  const minPercent = ((minValue - min) / (max - min)) * 100;
  const maxPercent = ((maxValue - min) / (max - min)) * 100;

  return (
    <RangeSliderContainer $disabled={disabled} className={className}>
      <RangeSliderHeader>
        <RangeSliderLabel>{label}</RangeSliderLabel>
        <EditableRange
          minValue={minValue}
          maxValue={maxValue}
          min={min}
          max={max}
          minGap={minGap}
          unit={unit}
          onChange={onChange}
        />
      </RangeSliderHeader>
      <RangeTrack ref={trackRef}>
        <RangeTrackBackground />
        <RangeTrackFill $left={minPercent} $width={maxPercent - minPercent} />
        <RangeHandle
          $position={minPercent}
          onMouseDown={handleMouseDown("min")}
        />
        <RangeHandle
          $position={maxPercent}
          onMouseDown={handleMouseDown("max")}
        />
      </RangeTrack>
    </RangeSliderContainer>
  );
};
