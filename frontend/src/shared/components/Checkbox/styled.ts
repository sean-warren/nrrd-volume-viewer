import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const Container = styled.label`
  display: flex;
  align-items: center;
  gap: ${theme.spacing.sm};
  cursor: pointer;

  &:not(:last-child) {
    margin-bottom: ${theme.spacing.md};
  }
`;

export const CheckboxInput = styled.input`
  width: 16px;
  height: 16px;
  cursor: pointer;
  accent-color: ${theme.colors.accent};
`;

export const Label = styled.span`
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSize.sm};
`;
