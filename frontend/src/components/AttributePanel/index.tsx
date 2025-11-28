import { Panel } from "./styled";
import { RenderingControls } from "./RenderingControls";
import { VolumeAppearanceControls } from "./VolumeAppearanceControls";

export function AttributePanel() {
  return (
    <Panel>
      <VolumeAppearanceControls />
      <RenderingControls />
    </Panel>
  );
}
