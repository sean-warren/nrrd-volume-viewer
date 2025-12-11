import { CollapsibleSection } from "./CollapsibleSection";
import { CropBoxControls } from "./CropBoxControls";
import { RenderingControls } from "./RenderingControls";
import { CollapseButton, Panel, PanelContainer } from "./styled";
import { VolumeAttributePanel } from "./VolumeAttributePanel";

interface AttributePanelProps {
  collapsed: boolean;
  onToggle: (collapsed: boolean) => void;
}

export function AttributePanel({ collapsed, onToggle }: AttributePanelProps) {
  return (
    <PanelContainer $collapsed={collapsed}>
      <Panel $collapsed={collapsed}>
        <CollapsibleSection title="Transfer Function">
          <VolumeAttributePanel />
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
        onClick={() => onToggle(!collapsed)}
        title={collapsed ? "Show panel" : "Hide panel"}
      >
        {collapsed ? "<" : ">"}
      </CollapseButton>
    </PanelContainer>
  );
}
