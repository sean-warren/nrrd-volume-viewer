import type { VolumeData } from "../../lib/nrrdLoader";
import { AppearanceControls } from "./AppearanceControls";
import { CropControls } from "./CropControls";
import { QualityControls } from "./QualityControls";
import { SliceControls } from "./SliceControls";

interface ControlsPanelProps {
  volumeData: VolumeData;
  blurLoading?: boolean;
}

export function ControlsPanel({ volumeData, blurLoading }: ControlsPanelProps) {
  return (
    <div
      style={{
        width: "200px",
        padding: "16px",
        backgroundColor: "#2a2a2a",
        borderLeft: "1px solid #444",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        overflowY: "auto",
      }}
    >
      <h3 style={{ margin: 0, color: "#fff", fontSize: "14px" }}>Controls</h3>

      <QualityControls blurLoading={blurLoading} />

      <div style={{ borderTop: "1px solid #444", paddingTop: "16px" }}>
        <div style={{ color: "#888", fontSize: "11px", marginBottom: "12px" }}>
          Appearance
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <AppearanceControls volumeData={volumeData} />
        </div>
      </div>

      <CropControls />
      <SliceControls />
    </div>
  );
}
