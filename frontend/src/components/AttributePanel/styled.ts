import styled from "styled-components";
import { theme } from "../../styles/theme";

export const Panel = styled.div`
  width: ${theme.panel.width};
  height: 100%;
  background: ${theme.colors.backgroundLight};
  border-right: 1px solid ${theme.colors.border};
  padding: ${theme.spacing.lg};
  box-sizing: border-box;
  overflow-y: auto;
`;
