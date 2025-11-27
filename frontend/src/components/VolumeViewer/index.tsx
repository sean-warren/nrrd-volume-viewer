import { ControlsPanel } from "../controls/ControlsPanel";
import { Viewport } from "../Viewport";
import { useLoadVolumeFromUrl } from "./lib";
import { Container, Overlay, ViewportWrapper } from "./styled";

interface VolumeViewerProps {
  volumeUrl: string;
}

export function VolumeViewer({ volumeUrl }: VolumeViewerProps) {
  const { loading, error } = useLoadVolumeFromUrl(volumeUrl);

  return (
    <Container>
      <ControlsPanel />

      <ViewportWrapper>
        {loading && <Overlay>Loading volume...</Overlay>}
        {error && <Overlay $error>Error: {error}</Overlay>}
        <Viewport />
      </ViewportWrapper>
    </Container>
  );
}
