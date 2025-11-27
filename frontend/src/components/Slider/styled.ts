import styled from "styled-components";
import { theme } from "../../styles/theme";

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

export const SliderValue = styled.span`
  color: ${theme.colors.textMuted};
  font-size: ${theme.fontSize.sm};
`;

export const SliderInput = styled.input`
  width: 100%;
`;
