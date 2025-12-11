import { EditableValue } from "shared/components";
import { useCallback, useRef } from "react";
import {
  SliderContainer,
  SliderHandle,
  SliderHeader,
  SliderLabel,
  SliderTrack,
  SliderTrackBackground,
  SliderTrackFill,
} from "./styled";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

export const Slider = ({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: SliderProps) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const getValueFromPosition = useCallback(
    (clientX: number): number => {
      if (!trackRef.current) return min;
      const rect = trackRef.current.getBoundingClientRect();
      const percent = Math.max(
        0,
        Math.min(1, (clientX - rect.left) / rect.width)
      );
      const rawValue = min + percent * (max - min);
      // Snap to step
      const snapped = Math.round(rawValue / step) * step;
      // Round to avoid floating point noise
      return Math.round(snapped * 1000) / 1000;
    },
    [min, max, step]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      draggingRef.current = true;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        if (!draggingRef.current) return;
        const newValue = getValueFromPosition(moveEvent.clientX);
        const clamped = Math.max(min, Math.min(max, newValue));
        onChange(clamped);
      };

      const handleMouseUp = () => {
        draggingRef.current = false;
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [getValueFromPosition, min, max, onChange]
  );

  const percent = ((value - min) / (max - min)) * 100;

  return (
    <SliderContainer>
      <SliderHeader>
        <SliderLabel>{label}</SliderLabel>
        <EditableValue
          displayValue={value.toFixed(2)}
          value={value}
          min={min}
          max={max}
          onChange={onChange}
        />
      </SliderHeader>
      <SliderTrack ref={trackRef}>
        <SliderTrackBackground />
        <SliderTrackFill $width={percent} />
        <SliderHandle $position={percent} onMouseDown={handleMouseDown} />
      </SliderTrack>
    </SliderContainer>
  );
};
