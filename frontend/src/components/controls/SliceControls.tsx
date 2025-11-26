import { useVolumeStore } from "../../store/volumeStore";
import type { SliceAxis } from "../../types/volume";

export function SliceControls() {
  const { slicePlane, setSliceEnabled, setSliceAxis, setSlicePosition, setSliceFullPlane } =
    useVolumeStore();

  return (
    <div style={{ borderTop: "1px solid #444", paddingTop: "16px" }}>
      <label
        style={{
          color: "#ccc",
          fontSize: "12px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          cursor: "pointer",
          marginBottom: "12px",
        }}
      >
        <input
          type="checkbox"
          checked={slicePlane.enabled}
          onChange={(e) => setSliceEnabled(e.target.checked)}
          style={{ width: "16px", height: "16px", cursor: "pointer" }}
        />
        Slice Plane
      </label>

      {slicePlane.enabled && (
        <>
          <label
            style={{
              color: "#ccc",
              fontSize: "11px",
              display: "block",
              marginBottom: "8px",
            }}
          >
            Axis
            <select
              value={slicePlane.axis}
              onChange={(e) => setSliceAxis(parseInt(e.target.value) as SliceAxis)}
              style={{
                width: "100%",
                marginTop: "2px",
                padding: "4px",
                backgroundColor: "#3a3a3a",
                color: "#fff",
                border: "1px solid #555",
                borderRadius: "4px",
              }}
            >
              <option value="0">X Axis</option>
              <option value="1">Y Axis</option>
              <option value="2">Z Axis</option>
            </select>
          </label>
          <label
            style={{
              color: "#ccc",
              fontSize: "11px",
              display: "block",
              marginBottom: "8px",
            }}
          >
            Position: {slicePlane.position.toFixed(2)}
            <input
              type="range"
              min="-1.0"
              max="1.0"
              step="0.01"
              value={slicePlane.position}
              onChange={(e) => setSlicePosition(parseFloat(e.target.value))}
              style={{ width: "100%", marginTop: "2px" }}
            />
          </label>
          <label
            style={{
              color: "#ccc",
              fontSize: "11px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={slicePlane.fullPlane}
              onChange={(e) => setSliceFullPlane(e.target.checked)}
              style={{ width: "14px", height: "14px", cursor: "pointer" }}
            />
            Full Plane (ignore crop)
          </label>
        </>
      )}
    </div>
  );
}
