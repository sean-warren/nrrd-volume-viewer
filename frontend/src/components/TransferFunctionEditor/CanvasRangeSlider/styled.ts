import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const Container = styled.div<{ $height?: number }>`
  position: relative;
  height: ${(p) => p.$height ?? 160}px;
`;

export const CanvasWrapper = styled.div`
  position: absolute;
  inset: 0;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid ${theme.colors.border};
`;

export const Canvas = styled.canvas`
  width: 100%;
  height: 100%;
  display: block;
`;

export const HandleArea = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
`;

export const Handle = styled.div.attrs<{ $position: number }>((props) => ({
  style: {
    left: `${props.$position * 100}%`,
  },
}))`
  position: absolute;
  top: 0;
  bottom: 0;
  width: 4px;
  background: ${theme.colors.text};
  cursor: ew-resize;
  transform: translateX(-50%);
  z-index: 2;

  &::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 12px;
    height: 12px;
    background: ${theme.colors.text};
    border: 2px solid ${theme.colors.accent};
    border-radius: 3px;
  }

  &:hover::before {
    background: ${theme.colors.accent};
  }
`;
