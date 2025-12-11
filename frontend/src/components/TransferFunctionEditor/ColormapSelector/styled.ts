import styled from "styled-components";
import { theme } from "styles/theme";

export const Row = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${theme.spacing.xs};
`;

export const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

export const Label = styled.label`
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSize.sm};
`;

export const Container = styled.div`
  display: flex;
  align-items: center;
  gap: ${theme.spacing.sm};
`;

export const Select = styled.select`
  flex: 1;
  padding: 4px 8px;
  background: ${theme.colors.backgroundLight};
  border: 1px solid ${theme.colors.border};
  border-radius: 4px;
  color: ${theme.colors.text};
  font-size: ${theme.fontSize.sm};

  &:focus {
    outline: none;
    border-color: ${theme.colors.accent};
  }
`;
