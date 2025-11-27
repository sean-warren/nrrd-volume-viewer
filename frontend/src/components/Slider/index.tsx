import {
  SliderContainer,
  SliderHeader,
  SliderInput,
  SliderLabel,
  SliderValue,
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
  return (
    <SliderContainer>
      <SliderHeader>
        <SliderLabel>{label}</SliderLabel>
        <SliderValue>{value.toFixed(2)}</SliderValue>
      </SliderHeader>
      <SliderInput
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          onChange(parseFloat(e.target.value))
        }
      />
    </SliderContainer>
  );
};
