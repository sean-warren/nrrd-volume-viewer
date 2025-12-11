import { useState } from "react";
import { Arrow, Container, Content, Header } from "./styled";

interface CollapsibleSectionProps {
  title: string;
  defaultCollapsed?: boolean;
  children: React.ReactNode;
}

export function CollapsibleSection({
  title,
  defaultCollapsed = false,
  children,
}: CollapsibleSectionProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  return (
    <Container>
      <Header $collapsed={collapsed} onClick={() => setCollapsed(!collapsed)}>
        {title}
        <Arrow $collapsed={collapsed}>▶</Arrow>
      </Header>
      <Content $collapsed={collapsed}>{children}</Content>
    </Container>
  );
}
