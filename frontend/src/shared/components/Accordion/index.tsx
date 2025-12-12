import { useState } from "react";
import { Arrow, Container, Content, Header } from "./styled";

interface AccordionProps {
  title: string;
  defaultCollapsed?: boolean;
  className?: string;
  children: React.ReactNode;
}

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
