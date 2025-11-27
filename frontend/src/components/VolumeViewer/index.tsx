import { AttributePanel } from "../controls/AttributePanel";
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
      <AttributePanel />

      <ViewportWrapper>
        {loading && <Overlay>Loading volume...</Overlay>}
        {error && <Overlay $error>Error: {error}</Overlay>}
        <Viewport />
      </ViewportWrapper>
    </Container>
  );
}
