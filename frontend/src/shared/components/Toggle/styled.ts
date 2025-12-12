import { theme } from "shared/styles/theme";
import styled from "styled-components";

const TOGGLE_WIDTH = 32;
const TOGGLE_HEIGHT = 18;
const KNOB_SIZE = 14;
const KNOB_OFFSET = 2;

export const Container = styled.label`
  display: flex;
  align-items: center;
  gap: ${theme.spacing.sm};
  cursor: pointer;
`;

export const HiddenInput = styled.input`
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
`;

export const StyledToggle = styled.div<{ $checked: boolean }>`
  position: relative;
  width: ${TOGGLE_WIDTH}px;
  height: ${TOGGLE_HEIGHT}px;
  background: ${({ $checked }) =>
    $checked ? theme.colors.accent : theme.colors.border};
  border-radius: ${TOGGLE_HEIGHT / 2}px;
  transition: background 0.2s ease;
  flex-shrink: 0;
`;

export const ToggleKnob = styled.div<{ $checked: boolean }>`
  position: absolute;
  top: ${KNOB_OFFSET}px;
  left: ${({ $checked }) =>
    $checked ? TOGGLE_WIDTH - KNOB_SIZE - KNOB_OFFSET : KNOB_OFFSET}px;
  width: ${KNOB_SIZE}px;
  height: ${KNOB_SIZE}px;
  background: ${theme.colors.text};
  border-radius: 50%;
  transition: left 0.2s ease;
`;

export const Label = styled.span`
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSize.sm};
`;
