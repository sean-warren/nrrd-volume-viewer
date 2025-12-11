import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const Wrapper = styled.span`
  display: inline-block;
  position: relative;
`;

export const Display = styled.span<{ $hidden?: boolean }>`
  color: ${theme.colors.textMuted};
  font-size: ${theme.fontSize.sm};
  cursor: text;
  padding: 1px 2px;
  border-radius: 2px;
  visibility: ${(p) => (p.$hidden ? "hidden" : "visible")};

  &:hover {
    background: rgba(255, 255, 255, 0.05);
  }
`;

export const Input = styled.input`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  color: ${theme.colors.textMuted};
  font-size: ${theme.fontSize.sm};
  background: transparent;
  border: none;
  outline: none;
  padding: 1px 2px;
  margin: 0;
  font-family: inherit;
  width: 100%;
  text-align: inherit;

  &::selection {
    background: ${theme.colors.accent};
  }
`;
