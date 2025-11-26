import { useState } from "react";
import { useVolumeStore } from "../../store/volumeStore";

export function CropControls() {
  const { cropBox, setCropEnabled, setCropCenter, setCropSize, setCropRotation } =
    useVolumeStore();

  // Local state for rotation UI (axis-angle is more intuitive than quaternion)
  const [rotationAxis, setRotationAxis] = useState<[number, number, number]>([0, 1, 0]);
  const [rotationAngle, setRotationAngle] = useState(0);

  const handleAxisChange = (axis: [number, number, number]) => {
    setRotationAxis(axis);
    setCropRotation(axis, rotationAngle);
  };

  const handleAngleChange = (angle: number) => {
    setRotationAngle(angle);
    setCropRotation(rotationAxis, angle);
  };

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
          checked={cropBox.enabled}
          onChange={(e) => setCropEnabled(e.target.checked)}
          style={{ width: "16px", height: "16px", cursor: "pointer" }}
        />
        Crop Box
      </label>

      {cropBox.enabled && (
        <>
          <div style={{ color: "#888", fontSize: "11px", marginBottom: "8px" }}>
            Center
          </div>
          {(["X", "Y", "Z"] as const).map((axis, i) => (
            <label
              key={axis}
              style={{
                color: "#ccc",
                fontSize: "11px",
                display: "block",
                marginBottom: "4px",
              }}
            >
              {axis}: {cropBox.center[i].toFixed(2)}
              <input
                type="range"
                min="-0.5"
                max="0.5"
                step="0.01"
                value={cropBox.center[i]}
                onChange={(e) => {
                  const newCenter = [...cropBox.center] as [number, number, number];
                  newCenter[i] = parseFloat(e.target.value);
                  setCropCenter(newCenter);
                }}
                style={{ width: "100%", marginTop: "2px" }}
              />
            </label>
          ))}

          <div
            style={{
              color: "#888",
              fontSize: "11px",
              marginTop: "12px",
              marginBottom: "8px",
            }}
          >
            Size (half-extents)
          </div>
          {(["X", "Y", "Z"] as const).map((axis, i) => (
            <label
              key={axis}
              style={{
                color: "#ccc",
                fontSize: "11px",
                display: "block",
                marginBottom: "4px",
              }}
            >
              {axis}: {cropBox.size[i].toFixed(2)}
              <input
                type="range"
                min="0.05"
                max="0.5"
                step="0.01"
                value={cropBox.size[i]}
                onChange={(e) => {
                  const newSize = [...cropBox.size] as [number, number, number];
                  newSize[i] = parseFloat(e.target.value);
                  setCropSize(newSize);
                }}
                style={{ width: "100%", marginTop: "2px" }}
              />
            </label>
          ))}

          <div
            style={{
              color: "#888",
              fontSize: "11px",
              marginTop: "12px",
              marginBottom: "8px",
            }}
          >
            Rotation
          </div>
          <label
            style={{
              color: "#ccc",
              fontSize: "11px",
              display: "block",
              marginBottom: "4px",
            }}
          >
            Axis
            <select
              value={rotationAxis.join(",")}
              onChange={(e) => {
                const [x, y, z] = e.target.value.split(",").map(Number);
                handleAxisChange([x, y, z]);
              }}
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
              <option value="1,0,0">X Axis</option>
              <option value="0,1,0">Y Axis</option>
              <option value="0,0,1">Z Axis</option>
            </select>
          </label>
          <label
            style={{
              color: "#ccc",
              fontSize: "11px",
              display: "block",
              marginBottom: "4px",
            }}
          >
            Angle: {rotationAngle}°
            <input
              type="range"
              min="0"
              max="180"
              step="1"
              value={rotationAngle}
              onChange={(e) => handleAngleChange(parseFloat(e.target.value))}
              style={{ width: "100%", marginTop: "2px" }}
            />
          </label>
        </>
      )}
    </div>
  );
}
