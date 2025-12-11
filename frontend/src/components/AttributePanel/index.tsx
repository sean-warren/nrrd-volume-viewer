import { useState } from "react";
import { CollapsibleSection } from "./CollapsibleSection";
import { CropBoxControls } from "./CropBoxControls";
import { CollapseButton, Panel, PanelContainer } from "./styled";
import { RenderingControls } from "./RenderingControls";
import { VolumeAppearanceControls } from "./VolumeAppearanceControls";

export function AttributePanel() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <PanelContainer $collapsed={collapsed}>
      <Panel $collapsed={collapsed}>
        <CollapsibleSection title="Transfer Function">
          <VolumeAppearanceControls />
        </CollapsibleSection>
        <CollapsibleSection title="Crop">
          <CropBoxControls />
        </CollapsibleSection>
        <CollapsibleSection title="Advanced Rendering Settings" defaultCollapsed>
          <RenderingControls />
        </CollapsibleSection>
      </Panel>
      <CollapseButton
        $collapsed={collapsed}
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? "Show panel" : "Hide panel"}
      >
        {collapsed ? "<" : ">"}
      </CollapseButton>
    </PanelContainer>
  );
}
