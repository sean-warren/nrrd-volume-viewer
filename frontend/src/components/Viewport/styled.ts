import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const CanvasContainer = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  background: ${theme.colors.canvasBackground};
  container-type: size;
`;
