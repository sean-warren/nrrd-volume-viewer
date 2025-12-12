import { theme } from "shared/styles/theme";
import styled, { css } from "styled-components";

export const Container = styled.div`
  position: absolute;
  top: ${theme.spacing.md};
  background-color: ${theme.colors.backgroundLightTransparent};
  border-radius: 4px;
  padding: 6px;
  right: var(--sidebar-offset, 48px);
  width: 100px;
  height: 100px;
  transition: right 0.2s ease-out;
  z-index: 1;
  user-select: none;
`;

export const CanvasWrapper = styled.div<{ $hovered?: boolean }>`
  position: absolute;
  top: 10px;
  left: 10px;
  width: 80px;
  height: 80px;
  cursor: ${(p) => (p.$hovered ? "pointer" : "default")};
`;

const buttonBase = css`
  position: absolute;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  color: ${theme.colors.textMuted};
  opacity: 0.8;
  line-height: 1;
  user-select: none;
  transition: color 0.15s ease;
  z-index: 1;

  &:hover {
    color: ${theme.colors.text};
  }

  &:active {
    opacity: 0.9;
  }
`;

const IconButton = styled.button`
  ${buttonBase}
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
`;

export const RotateLeftButton = styled(IconButton)`
  top: 10px;
  left: 10px;
  transform: rotate(-45deg);
`;

export const RotateRightButton = styled(IconButton)`
  top: 10px;
  right: 10px;
  transform: rotate(45deg);
`;

export const ArrowUp = styled(IconButton)`
  top: -2px;
  left: 50%;
  transform: translateX(-50%);
`;

export const ArrowDown = styled(IconButton)`
  bottom: -2px;
  left: 50%;
  transform: translateX(-50%);
`;

export const ArrowLeft = styled(IconButton)`
  top: 50%;
  left: -2px;
  font-size: 14px;
  transform: translateY(-50%);
`;

export const ArrowRight = styled(IconButton)`
  top: 50%;
  right: -2px;
  font-size: 14px;
  transform: translateY(-50%);
`;

const TextButton = styled.button`
  ${buttonBase}
  padding: 3px 4px;
  font-size: 10px;
  border-radius: 4px;

  &:hover {
    background-color: rgba(140, 140, 140, 0.3);
  }
`;

export const FitButton = styled(TextButton)`
  bottom: 4px;
  left: 4px;
`;

export const IncrementToggle = styled(TextButton)`
  bottom: 4px;
  right: 4px;
`;
