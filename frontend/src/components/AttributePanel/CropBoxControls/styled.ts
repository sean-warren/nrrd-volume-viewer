import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const CheckboxRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: ${theme.spacing.md};
`;

export const VisibilityButton = styled.button<{ $visible: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  padding: ${theme.spacing.xs};
  cursor: pointer;
  color: ${({ $visible }) =>
    $visible ? theme.colors.accent : theme.colors.textSecondary};
  opacity: ${({ $visible }) => ($visible ? 1 : 0.5)};
  transition: opacity 0.15s, color 0.15s;

  &:hover {
    opacity: 1;
    color: ${theme.colors.accent};
  }
`;
