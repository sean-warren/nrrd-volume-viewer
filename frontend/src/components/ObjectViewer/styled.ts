import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const Container = styled.div<{ $sidebarCollapsed?: boolean }>`
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  --sidebar-offset: ${(p) =>
    p.$sidebarCollapsed ? "48px" : `calc(${theme.panel.width} + 32px)`};
`;

export const ViewportWrapper = styled.div`
  position: absolute;
  inset: 0;
`;

export const Overlay = styled.div<{ $error?: boolean }>`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${theme.colors.canvasBackground};
  color: ${(props) =>
    props.$error ? theme.colors.error : theme.colors.textSecondary};
  font-size: ${theme.fontSize.md};
  z-index: 10;
`;
