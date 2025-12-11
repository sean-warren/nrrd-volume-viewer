import { memo, useCallback } from "react";
import type { ColormapName } from "../colormaps";
import { Header, Label, Row } from "../styled";
import { Container, Select } from "./styled";

const OPTIONS: { value: ColormapName; label: string }[] = [
  { value: "grayscale", label: "Grayscale" },
  { value: "turbo", label: "Turbo" },
];

export interface ColormapSelectorProps {
  value: ColormapName;
  onChange: (colormap: ColormapName) => void;
}

/**
 * Dropdown selector for choosing a colormap.
 */
export const ColormapSelector = memo(function ColormapSelector({
  value,
  onChange,
}: ColormapSelectorProps) {
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      onChange(e.target.value as ColormapName);
    },
    [onChange]
  );

  return (
    <Row>
      <Header>
        <Label>Colormap</Label>
      </Header>
      <Container>
        <Select value={value} onChange={handleChange}>
          {OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Container>
    </Row>
  );
});
