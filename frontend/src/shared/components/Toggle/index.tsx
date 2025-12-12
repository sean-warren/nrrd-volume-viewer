import {
  Container,
  HiddenInput,
  Label,
  StyledToggle,
  ToggleKnob,
} from "./styled";

export interface ToggleProps {
  /** Label displayed next to the toggle */
  label: string;
  /** Current checked state */
  checked: boolean;
  /** Called when toggled */
  onChange: (checked: boolean) => void;
  /** CSS class for styled-component composition */
  className?: string;
}

/**
 * Toggle switch for boolean values. Controlled component only.
 */
export function Toggle({ label, checked, onChange, className }: ToggleProps) {
  return (
    <Container className={className}>
      <HiddenInput
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <StyledToggle $checked={checked}>
        <ToggleKnob $checked={checked} />
      </StyledToggle>
      <Label>{label}</Label>
    </Container>
  );
}
