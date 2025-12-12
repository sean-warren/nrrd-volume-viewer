import { Container, HiddenInput, Label, Toggle, ToggleKnob } from "./styled";

interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Checkbox({ label, checked, onChange }: CheckboxProps) {
  return (
    <Container>
      <HiddenInput
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <Toggle $checked={checked}>
        <ToggleKnob $checked={checked} />
      </Toggle>
      <Label>{label}</Label>
    </Container>
  );
}
