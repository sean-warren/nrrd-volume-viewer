import styled from "styled-components";
import { theme } from "styles/theme";

export const CanvasContainer = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  background: ${theme.colors.canvasBackground};
  container-type: size;
`;
