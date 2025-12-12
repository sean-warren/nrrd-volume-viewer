import { CollapseButton, Panel, PanelContainer } from "./styled";
import { VolumeAttributePanel } from "./VolumeAttributePanel";

interface AttributePanelProps {
  collapsed: boolean;
  onToggle: (collapsed: boolean) => void;
}

/**
 * Top-level attribute panel container.
 * Responsible for selecting which attribute panel to show based on active object type.
 * Currently only supports volumes, but can be extended for other object types.
 */
export function AttributePanel({ collapsed, onToggle }: AttributePanelProps) {
  return (
    <PanelContainer $collapsed={collapsed}>
      <Panel $collapsed={collapsed}>
        <VolumeAttributePanel />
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
