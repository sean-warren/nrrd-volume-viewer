import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const Container = styled.span`
  color: ${theme.colors.textMuted};
  font-size: ${theme.fontSize.sm};
  display: inline-flex;
  align-items: center;
`;

export const Separator = styled.span`
  margin: 0 2px;
`;
