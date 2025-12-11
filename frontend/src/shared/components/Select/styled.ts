import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const Container = styled.div`
  margin-bottom: ${theme.spacing.md};
`;

export const Label = styled.label`
  display: block;
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSize.sm};
  margin-bottom: ${theme.spacing.xs};
`;

export const SelectInput = styled.select`
  width: 100%;
  padding: ${theme.spacing.sm};
  background: ${theme.colors.backgroundLight};
  border: 1px solid ${theme.colors.border};
  border-radius: 4px;
  color: ${theme.colors.text};
  font-size: ${theme.fontSize.sm};
  cursor: pointer;

  &:hover {
    border-color: ${theme.colors.accent};
  }

  &:focus {
    outline: none;
    border-color: ${theme.colors.accent};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;
