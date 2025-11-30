import { AttributePanel } from "../AttributePanel";
import { Viewport } from "../Viewport";
import { useLoadVolumeFromUrl } from "./lib";
import { Container, Overlay, ViewportWrapper } from "./styled";

interface ObjectViewerProps {
  volumeUrl: string;
}

export function ObjectViewer({ volumeUrl }: ObjectViewerProps) {
  const { loading, error } = useLoadVolumeFromUrl(volumeUrl);

  return (
    <Container>
      <ViewportWrapper>
        {loading && <Overlay>Loading volume...</Overlay>}
        {error && <Overlay $error>Error: {error}</Overlay>}
        <Viewport />
      </ViewportWrapper>

      <AttributePanel />
    </Container>
  );
}
