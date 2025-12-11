import { Container, Label, SelectInput } from "./styled";

interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface SelectProps<T extends string | number> {
  label: string;
  value: T;
  options: SelectOption<T>[];
  disabled?: boolean;
  onChange: (value: T) => void;
}

export function Select<T extends string | number>({
  label,
  value,
  options,
  disabled = false,
  onChange,
}: SelectProps<T>) {
  return (
    <Container>
      <Label>{label}</Label>
      <SelectInput
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </SelectInput>
    </Container>
  );
}
