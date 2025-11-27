import styled from "styled-components";
import { theme } from "../../styles/theme";

export const RangeSliderContainer = styled.div`
  margin-bottom: ${theme.spacing.md};
`;

export const RangeSliderHeader = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: ${theme.spacing.xs};
`;

export const RangeSliderLabel = styled.label`
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSize.sm};
`;

export const RangeSliderValues = styled.span`
  color: ${theme.colors.textMuted};
  font-size: ${theme.fontSize.sm};
`;

export const RangeTrack = styled.div`
  position: relative;
  height: 20px;
  display: flex;
  align-items: center;
`;

export const RangeTrackBackground = styled.div`
  position: absolute;
  width: 100%;
  height: 4px;
  background: ${theme.colors.border};
  border-radius: 2px;
`;

export const RangeTrackFill = styled.div<{ $left: number; $width: number }>`
  position: absolute;
  height: 4px;
  background: ${theme.colors.accent};
  border-radius: 2px;
  left: ${(props) => props.$left}%;
  width: ${(props) => props.$width}%;
`;

export const RangeHandle = styled.div<{ $position: number }>`
  position: absolute;
  width: 14px;
  height: 14px;
  background: ${theme.colors.text};
  border: 2px solid ${theme.colors.accent};
  border-radius: 50%;
  cursor: pointer;
  left: ${(props) => props.$position}%;
  transform: translateX(-50%);
  z-index: 2;

  &:hover {
    background: ${theme.colors.accent};
  }

  &:active {
    background: ${theme.colors.accentHover};
  }
`;
