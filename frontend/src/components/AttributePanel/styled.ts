import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const PanelContainer = styled.div<{ $collapsed: boolean }>`
  position: absolute;
  top: 0;
  right: 0;
  height: 100%;
  z-index: 100;
  display: flex;
  pointer-events: none;

  > * {
    pointer-events: auto;
  }
`;

export const Panel = styled.div<{ $collapsed: boolean }>`
  width: ${theme.panel.width};
  height: 100%;
  background: ${theme.colors.backgroundLight};
  border-left: 1px solid ${theme.colors.border};
  padding: ${theme.spacing.lg};
  box-sizing: border-box;
  overflow-y: auto;
  transform: translateX(${(p) => (p.$collapsed ? "100%" : "0")});
  transition: transform 0.2s ease-out;
`;

export const CollapseButton = styled.button<{ $collapsed: boolean }>`
  position: absolute;
  top: 12px;
  right: ${(p) => (p.$collapsed ? "12px" : theme.panel.width)};
  transform: translateX(${(p) => (p.$collapsed ? "0" : "50%")});
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: 1px solid ${theme.colors.border};
  background: ${theme.colors.backgroundLight};
  color: ${theme.colors.textSecondary};
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  transition: right 0.2s ease-out, transform 0.2s ease-out;
  z-index: 101;
  user-select: none;

  &:hover {
    background: ${theme.colors.backgroundLight};
    color: ${theme.colors.text};
    border-color: ${theme.colors.accent};
  }
`;
