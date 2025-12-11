import { EditableValue } from "components/TransferFunctionEditor/EditableValue";
import { useCallback } from "react";
import {
  SliderContainer,
  SliderHeader,
  SliderInput,
  SliderLabel,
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
  const handleSliderChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      // Round to avoid floating point noise
      const newValue = Math.round(parseFloat(e.target.value) * 100) / 100;
      onChange(newValue);
    },
    [onChange]
  );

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
      <SliderInput
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={handleSliderChange}
      />
    </SliderContainer>
  );
};
