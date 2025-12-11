import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const Container = styled.div``;

export const Header = styled.button<{ $collapsed: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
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
  text-align: left;
  margin: 0 -${theme.spacing.lg};
  padding-left: ${theme.spacing.lg};
  padding-right: ${theme.spacing.lg};
  width: calc(100% + ${theme.spacing.lg} * 2);

  &:hover {
    color: ${theme.colors.accent};
  }
`;

export const Arrow = styled.span<{ $collapsed: boolean }>`
  font-size: 10px;
  color: ${theme.colors.textMuted};
  transform: rotate(${(p) => (p.$collapsed ? "0deg" : "90deg")});
  transition: transform 0.15s ease-out;
`;

export const Content = styled.div<{ $collapsed: boolean }>`
  display: ${(p) => (p.$collapsed ? "none" : "block")};
  padding: ${theme.spacing.md} 0;
`;
