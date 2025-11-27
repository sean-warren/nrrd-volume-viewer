import { useCallback, useRef } from "react";
import {
  RangeHandle,
  RangeSliderContainer,
  RangeSliderHeader,
  RangeSliderLabel,
  RangeSliderValues,
  RangeTrack,
  RangeTrackBackground,
  RangeTrackFill,
} from "./styled";

interface RangeSliderProps {
  label: string;
  minValue: number;
  maxValue: number;
  min: number;
  max: number;
  minGap: number;
  onChange: (minValue: number, maxValue: number) => void;
}

export const RangeSlider = ({
  label,
  minValue,
  maxValue,
  min,
  max,
  minGap,
  onChange,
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
      return min + percent * (max - min);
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
    <RangeSliderContainer>
      <RangeSliderHeader>
        <RangeSliderLabel>{label}</RangeSliderLabel>
        <RangeSliderValues>
          {minValue.toFixed(2)} - {maxValue.toFixed(2)}
        </RangeSliderValues>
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
