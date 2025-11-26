import { useVolumeStore } from "../../store/volumeStore";
import type { FilterType, NoiseType } from "../../types/volume";

interface QualityControlsProps {
  blurLoading?: boolean;
}

export function QualityControls({ blurLoading = false }: QualityControlsProps) {
  const {
    isosurface,
    setIsosurface,
    stepMultiplier,
    setStepMultiplier,
    jitter,
    setJitter,
    noiseType,
    setNoiseType,
    filter,
    setFilter,
    gaussianRadius,
    setGaussianRadius,
  } = useVolumeStore();

  return (
    <>
      <label
        style={{
          color: "#ccc",
          fontSize: "12px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          checked={isosurface}
          onChange={(e) => setIsosurface(e.target.checked)}
          style={{ width: "16px", height: "16px", cursor: "pointer" }}
        />
        Isosurface Mode
      </label>

      <label style={{ color: "#ccc", fontSize: "12px" }}>
        Step Size: {stepMultiplier}x
        <select
          value={stepMultiplier}
          onChange={(e) => setStepMultiplier(parseFloat(e.target.value))}
          style={{
            width: "100%",
            marginTop: "4px",
            padding: "4px",
            backgroundColor: "#3a3a3a",
            color: "#fff",
            border: "1px solid #555",
            borderRadius: "4px",
          }}
        >
          <option value="0.25">0.25x (high quality)</option>
          <option value="0.5">0.5x</option>
          <option value="0.75">0.75x</option>
          <option value="1">1x (default)</option>
          <option value="2">2x</option>
          <option value="4">4x (fast)</option>
        </select>
      </label>

      <label style={{ color: "#ccc", fontSize: "12px" }}>
        Banding Correction: {jitter.toFixed(2)}
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={jitter}
          onChange={(e) => setJitter(parseFloat(e.target.value))}
          style={{ width: "100%", marginTop: "4px" }}
        />
      </label>

      <label style={{ color: "#ccc", fontSize: "12px" }}>
        Noise Type
        <select
          value={noiseType}
          onChange={(e) => setNoiseType(e.target.value as NoiseType)}
          style={{
            width: "100%",
            marginTop: "4px",
            padding: "4px",
            backgroundColor: "#3a3a3a",
            color: "#fff",
            border: "1px solid #555",
            borderRadius: "4px",
          }}
        >
          <option value="ign">IGN (Interleaved Gradient)</option>
          <option value="hash">Hash</option>
          <option value="blue">Blue Noise</option>
          <option value="hybrid">Hybrid (IGN + Hash)</option>
          <option value="wang">Wang Hash (Averaged)</option>
        </select>
      </label>

      <label style={{ color: "#ccc", fontSize: "12px" }}>
        Interpolation
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as FilterType)}
          style={{
            width: "100%",
            marginTop: "4px",
            padding: "4px",
            backgroundColor: "#3a3a3a",
            color: "#fff",
            border: "1px solid #555",
            borderRadius: "4px",
          }}
        >
          <option value="nearest">Nearest Neighbor</option>
          <option value="trilinear">Trilinear</option>
        </select>
      </label>

      <label style={{ color: "#ccc", fontSize: "12px" }}>
        <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          Gaussian Blur:{" "}
          {gaussianRadius === 0
            ? "Off"
            : `${gaussianRadius} voxel${gaussianRadius !== 1 ? "s" : ""}`}
          {blurLoading && (
            <span
              style={{
                display: "inline-block",
                width: "12px",
                height: "12px",
                border: "2px solid #555",
                borderTopColor: "#fff",
                borderRadius: "50%",
                animation: "spin 1s linear infinite",
              }}
            />
          )}
        </span>
        <select
          value={gaussianRadius}
          onChange={(e) => setGaussianRadius(parseFloat(e.target.value))}
          style={{
            width: "100%",
            marginTop: "4px",
            padding: "4px",
            backgroundColor: "#3a3a3a",
            color: "#fff",
            border: "1px solid #555",
            borderRadius: "4px",
          }}
        >
          <option value="0">Off</option>
          <option value="1">1 voxel</option>
          <option value="1.5">1.5 voxels</option>
          <option value="2">2 voxels</option>
        </select>
      </label>
    </>
  );
}
