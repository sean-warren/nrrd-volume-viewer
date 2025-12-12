import { useRef, useState } from "react";
import type { Camera } from "three";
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

  // Shared camera ref for direct synchronization between viewport and ViewCube
  const cameraRef = useRef<Camera | null>(null);

  return (
    <Container $sidebarCollapsed={panelCollapsed}>
      <ViewportWrapper>
        {error && <Overlay $error>Error: {error}</Overlay>}
        <Viewport cameraRef={cameraRef} />
        <ViewCube cameraRef={cameraRef} />
      </ViewportWrapper>

      <AttributePanel collapsed={panelCollapsed} onToggle={setPanelCollapsed} />
    </Container>
  );
}
