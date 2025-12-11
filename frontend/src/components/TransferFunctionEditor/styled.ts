import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${theme.spacing.md};
`;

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

export const OverlayButton = styled.button`
  position: absolute;
  top: 4px;
  right: 4px;
  width: 24px;
  height: 18px;
  padding: 0;
  background: rgba(0, 0, 0, 0.6);
  border: 1px solid ${theme.colors.border};
  border-radius: 3px;
  color: ${theme.colors.textMuted};
  font-size: 10px;
  font-weight: 500;
  cursor: pointer;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background: rgba(0, 0, 0, 0.8);
    color: ${theme.colors.text};
    border-color: ${theme.colors.accent};
  }
`;
