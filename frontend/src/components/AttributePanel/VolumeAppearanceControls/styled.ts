import styled from "styled-components";
import { theme } from "styles/theme";

export const SectionTitle = styled.h3`
  color: ${theme.colors.text};
  font-size: ${theme.fontSize.md};
  margin-bottom: ${theme.spacing.lg};
  font-weight: 500;
`;

export const NoVolumeMessage = styled.div`
  color: ${theme.colors.textMuted};
  font-size: ${theme.fontSize.sm};
`;

export const SelectContainer = styled.div`
  margin-bottom: ${theme.spacing.md};
`;

export const SelectLabel = styled.label`
  display: block;
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSize.sm};
  margin-bottom: ${theme.spacing.xs};
`;

export const Select = styled.select`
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
`;

export const CheckboxContainer = styled.label`
  display: flex;
  align-items: center;
  gap: ${theme.spacing.sm};
  cursor: pointer;

  &:not(:last-child) {
    margin-bottom: ${theme.spacing.md};
  }
`;

export const Checkbox = styled.input`
  width: 16px;
  height: 16px;
  cursor: pointer;
  accent-color: ${theme.colors.accent};
`;

export const CheckboxLabel = styled.span`
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSize.sm};
`;
