import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const Container = styled.div``;

export const Header = styled.button<{ $collapsed: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  width: 100%;
  padding: ${theme.spacing.sm} 0;
  background: none;
  border: none;
  border-top: 1px solid ${theme.colors.border};
  border-bottom: 1px solid ${theme.colors.border};
  color: ${theme.colors.text};
  font-size: ${theme.fontSize.sm};
  font-weight: 500;
  cursor: pointer;

  &:hover {
    color: ${theme.colors.accent};
  }
`;

export const Arrow = styled.span<{ $collapsed: boolean }>`
  color: ${theme.colors.textMuted};
  font-size: 10px;
  transform: rotate(${(p) => (p.$collapsed ? "0deg" : "90deg")});
  transition: transform 0.15s ease-out;
`;

export const Content = styled.div<{ $collapsed: boolean }>`
  display: ${(p) => (p.$collapsed ? "none" : "block")};
  padding: ${theme.spacing.md} 0;
`;
