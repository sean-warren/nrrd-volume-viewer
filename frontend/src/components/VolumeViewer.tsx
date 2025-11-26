import { useEffect, useState } from "react";
import { loadNrrd, type VolumeData } from "../lib/nrrdLoader";
import { useFilteredVolume } from "../lib/useFilteredVolume";
import { useVolumeStore } from "../store/volumeStore";
import { ControlsPanel } from "./controls/ControlsPanel";
import { Viewport } from "./Viewport";

interface VolumeViewerProps {
  nrrdUrl: string;
}

export function VolumeViewer({ nrrdUrl }: VolumeViewerProps) {
  const [volumeData, setVolumeData] = useState<VolumeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Get state from zustand store
  const {
    opacity,
    colormap,
    jitter,
    noiseType,
    filter,
    windowMin,
    windowMax,
    stepMultiplier,
    gaussianRadius,
    isosurface,
    cropBox,
    slicePlane,
  } = useVolumeStore();

  // Create shared texture for both viewports
  const { texture: sharedTexture, loading: blurLoading } = useFilteredVolume(
    volumeData,
    gaussianRadius,
    filter
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    loadNrrd(nrrdUrl)
      .then((data) => {
        if (!cancelled) {
          setVolumeData(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [nrrdUrl]);

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
          color: "white",
        }}
      >
        Loading volume...
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
          color: "red",
        }}
      >
        Error: {error}
      </div>
    );
  }

  if (!volumeData) return null;

  const sliceEnabled = slicePlane.enabled;

  return (
    <div style={{ display: "flex", width: "100%", height: "100%" }}>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "row",
          minWidth: 0,
        }}
      >
        {/* Slice view */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            minWidth: 0,
            borderRight: sliceEnabled ? "1px solid #444" : "none",
          }}
        >
          <Viewport
            texture3D={sharedTexture}
            opacity={opacity}
            colormap={colormap}
            jitter={jitter}
            noiseType={noiseType}
            windowMin={windowMin}
            windowMax={windowMax}
            stepMultiplier={stepMultiplier}
            isosurface={sliceEnabled ? false : isosurface}
            cropBox={cropBox}
            slicePlane={slicePlane}
            sliceViewMode={sliceEnabled}
          />
        </div>
        {/* 3D view with slice indicator */}
        <div
          style={{
            flex: sliceEnabled ? 1 : 0,
            minHeight: 0,
            minWidth: 0,
            width: sliceEnabled ? "auto" : 0,
            overflow: "hidden",
          }}
        >
          <Viewport
            texture3D={sharedTexture}
            opacity={opacity}
            colormap={colormap}
            jitter={jitter}
            noiseType={noiseType}
            windowMin={windowMin}
            windowMax={windowMax}
            stepMultiplier={stepMultiplier}
            isosurface={isosurface}
            cropBox={cropBox}
            slicePlane={{ ...slicePlane, enabled: false }}
            showSlicePlaneHelper={sliceEnabled}
          />
        </div>
      </div>
      <ControlsPanel volumeData={volumeData} blurLoading={blurLoading} />
    </div>
  );
}
