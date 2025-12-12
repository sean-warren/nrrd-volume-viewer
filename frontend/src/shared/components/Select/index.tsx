import { Container, Label, SelectInput } from "./styled";

export interface SelectOption<T extends string | number> {
  /** Value passed to onChange when selected */
  value: T;
  /** Display text for the option */
  label: string;
}

export interface SelectProps<T extends string | number> {
  /** Label displayed above the select */
  label: string;
  /** Currently selected value */
  value: T;
  /** Available options */
  options: SelectOption<T>[];
  /** Disables interaction when true (default: false) */
  disabled?: boolean;
  /** Called when selection changes */
  onChange: (value: T) => void;
  /** CSS class for styled-component composition */
  className?: string;
}

/**
 * Dropdown select with label.
 */
export function Select<T extends string | number>({
  label,
  value,
  options,
  disabled = false,
  onChange,
  className,
}: SelectProps<T>) {
  return (
    <Container className={className}>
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
