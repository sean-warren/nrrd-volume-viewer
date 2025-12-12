import { useState } from "react";
import { Arrow, Container, Content, Header } from "./styled";

export interface AccordionProps {
  /** Text displayed in the clickable header */
  title: string;
  /** Initial collapsed state (default: false) */
  defaultCollapsed?: boolean;
  /** CSS class for styled-component composition */
  className?: string;
  /** Content to show/hide */
  children: React.ReactNode;
}

/**
 * Collapsible section with animated arrow indicator.
 */
export function Accordion({
  title,
  defaultCollapsed = false,
  className,
  children,
}: AccordionProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  return (
    <Container className={className}>
      <Header $collapsed={collapsed} onClick={() => setCollapsed(!collapsed)}>
        {title}
        <Arrow $collapsed={collapsed}>▶</Arrow>
      </Header>
      <Content $collapsed={collapsed}>{children}</Content>
    </Container>
  );
}
