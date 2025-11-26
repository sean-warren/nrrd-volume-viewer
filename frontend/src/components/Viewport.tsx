import { OrthographicCamera, Stats } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useCallback, useMemo, useState } from "react";
import * as THREE from "three";
import type { ColormapType, CropBox, NoiseType, SlicePlane } from "../types/volume";
import { AxisIndicator } from "./AxisIndicator";
import { CameraController } from "./CameraController";
import { CropBoxWireframe } from "./CropBoxWireframe";
import { SlicePlaneHelper } from "./SlicePlaneHelper";
import { ViewCubeOverlay } from "./ViewCubeOverlay";
import { VolumeRenderer } from "./VolumeRenderer";

export interface ViewportProps {
  texture3D: THREE.Data3DTexture | null;
  opacity: number;
  colormap: ColormapType;
  jitter: number;
  noiseType: NoiseType;
  windowMin: number;
  windowMax: number;
  stepMultiplier: number;
  isosurface: boolean;
  cropBox: CropBox;
  slicePlane: SlicePlane;
  initialCameraPosition?: [number, number, number];
  showStats?: boolean;
  showSlicePlaneHelper?: boolean;
  sliceViewMode?: boolean;
}

export function Viewport({
  texture3D,
  opacity,
  colormap,
  jitter,
  noiseType,
  windowMin,
  windowMax,
  stepMultiplier,
  isosurface,
  cropBox,
  slicePlane,
  initialCameraPosition = [2, 2, 2],
  showStats = false,
  showSlicePlaneHelper = false,
  sliceViewMode = false,
}: ViewportProps) {
  const [cameraQuaternion, setCameraQuaternion] = useState(
    () => new THREE.Quaternion()
  );
  const [targetCameraPosition, setTargetCameraPosition] =
    useState<THREE.Vector3 | null>(null);
  const [orthographic, setOrthographic] = useState(false);
  const [savedCameraPosition, setSavedCameraPosition] = useState<[number, number, number]>(initialCameraPosition);

  // Convert crop box quaternion array to THREE.Quaternion
  const cropRotation = useMemo(() => {
    const [x, y, z, w] = cropBox.quaternion;
    return new THREE.Quaternion(x, y, z, w);
  }, [cropBox.quaternion]);

  const handleCameraUpdate = useCallback((q: THREE.Quaternion, pos: THREE.Vector3) => {
    setCameraQuaternion(q.clone());
    setSavedCameraPosition([pos.x, pos.y, pos.z]);
  }, []);

  const handleViewSelect = useCallback((position: THREE.Vector3) => {
    setTargetCameraPosition(position);
  }, []);

  const handleAnimationComplete = useCallback(() => {
    setTargetCameraPosition(null);
  }, []);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <Canvas
        camera={{ position: initialCameraPosition, fov: 50 }}
        gl={{ antialias: true }}
        frameloop="demand"
      >
        <color attach="background" args={["#000000"]} />
        {orthographic && (
          <OrthographicCamera
            makeDefault
            near={-100}
            far={100}
            position={savedCameraPosition}
          />
        )}
        <VolumeRenderer
          texture3D={texture3D}
          opacity={opacity}
          colormap={colormap}
          jitter={jitter}
          noiseType={noiseType}
          windowMin={windowMin}
          windowMax={windowMax}
          stepMultiplier={stepMultiplier}
          isosurface={isosurface}
          cropBox={cropBox}
          slicePlane={slicePlane}
          orthographic={orthographic}
        />
        {!sliceViewMode && <CropBoxWireframe cropBox={cropBox} />}
        {showSlicePlaneHelper && (
          <SlicePlaneHelper
            axis={slicePlane.axis}
            position={slicePlane.position}
            cropBox={cropBox}
          />
        )}
        <AxisIndicator />
        <CameraController
          targetPosition={targetCameraPosition}
          onAnimationComplete={handleAnimationComplete}
          onCameraUpdate={handleCameraUpdate}
          sliceViewMode={sliceViewMode}
          sliceAxis={slicePlane.axis}
          slicePosition={slicePlane.position}
          cropRotation={cropRotation}
          orthographic={orthographic}
        />
        {showStats && <Stats />}
      </Canvas>
      <ViewCubeOverlay
        cameraQuaternion={cameraQuaternion}
        onSelectView={handleViewSelect}
        orthographic={orthographic}
      />
      <button
        onClick={() => setOrthographic(!orthographic)}
        style={{
          position: "absolute",
          top: "10px",
          right: "140px",
          width: "32px",
          height: "32px",
          padding: 0,
          border: "none",
          borderRadius: "4px",
          backgroundColor: orthographic ? "#4a7" : "#555",
          color: "#fff",
          fontSize: "11px",
          fontWeight: "bold",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
        title={orthographic ? "Orthographic (click for Perspective)" : "Perspective (click for Orthographic)"}
      >
        {orthographic ? "O" : "P"}
      </button>
    </div>
  );
}
