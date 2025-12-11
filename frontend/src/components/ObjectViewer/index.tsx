import { useState } from "react";
import { AttributePanel } from "../AttributePanel";
import { Viewport } from "../Viewport";
import { ViewCube } from "../Viewport/ViewCube";
import { useLoadVolumeFromUrl } from "./lib";
import { Container, Overlay, ViewportWrapper } from "./styled";

interface ObjectViewerProps {
  volumeUrl: string;
}

export function ObjectViewer({ volumeUrl }: ObjectViewerProps) {
  const { error } = useLoadVolumeFromUrl(volumeUrl);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  return (
    <Container $sidebarCollapsed={panelCollapsed}>
      <ViewportWrapper>
        {error && <Overlay $error>Error: {error}</Overlay>}
        <Viewport />
        <ViewCube />
      </ViewportWrapper>

      <AttributePanel collapsed={panelCollapsed} onToggle={setPanelCollapsed} />
    </Container>
  );
}
