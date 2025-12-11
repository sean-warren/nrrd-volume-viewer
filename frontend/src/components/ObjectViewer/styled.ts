import styled from "styled-components";
import { theme } from "styles/theme";

export const Container = styled.div`
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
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
