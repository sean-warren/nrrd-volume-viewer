import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const SliderContainer = styled.div`
  margin-bottom: ${theme.spacing.md};
`;

export const SliderHeader = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: ${theme.spacing.xs};
`;

export const SliderLabel = styled.label`
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSize.sm};
`;

export const SliderTrack = styled.div`
  position: relative;
  height: 20px;
  display: flex;
  align-items: center;
`;

export const SliderTrackBackground = styled.div`
  position: absolute;
  width: 100%;
  height: 4px;
  background: ${theme.colors.border};
  border-radius: 2px;
`;

export const SliderTrackFill = styled.div.attrs<{ $width: number }>(
  (props) => ({
    style: {
      width: `${props.$width}%`,
    },
  })
)`
  position: absolute;
  height: 4px;
  background: ${theme.colors.accent};
  border-radius: 2px;
`;

export const SliderHandle = styled.div.attrs<{ $position: number }>(
  (props) => ({
    style: {
      left: `${props.$position}%`,
    },
  })
)`
  position: absolute;
  width: 14px;
  height: 14px;
  background: ${theme.colors.text};
  border: 2px solid ${theme.colors.accent};
  border-radius: 50%;
  cursor: pointer;
  transform: translateX(-50%);
  z-index: 2;

  &:hover {
    background: ${theme.colors.accent};
  }

  &:active {
    background: ${theme.colors.accentHover};
  }
`;
