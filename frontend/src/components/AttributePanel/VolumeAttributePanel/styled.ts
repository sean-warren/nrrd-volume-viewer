import { Accordion } from "shared/components";
import { theme } from "shared/styles/theme";
import styled from "styled-components";

export const PanelAccordion = styled(Accordion)`
  & > button {
    width: calc(100% + ${theme.spacing.lg} * 2);
    margin: 0 -${theme.spacing.lg};
    padding-left: ${theme.spacing.lg};
    padding-right: ${theme.spacing.lg};
  }
`;
