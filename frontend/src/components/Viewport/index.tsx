import { Stats } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import type { RefObject } from "react";
import { selectActiveViewport, useAppSelector } from "shared/store";
import { theme } from "shared/styles/theme";
import type { Camera } from "three";
import { VolumeRenderer } from "../ObjectViewer/renderers/VolumeRenderer";
import { CameraControls } from "./CameraControls";
import { LoadingIndicator } from "./LoadingIndicator";
import { CanvasContainer } from "./styled";

const IS_DEBUG = import.meta.env.VITE_DEBUG === "true";

interface ViewportProps {
  cameraRef?: RefObject<Camera | null>;
}

export function Viewport({ cameraRef }: ViewportProps) {
  const activeViewport = useAppSelector(selectActiveViewport);
  const documentId = activeViewport?.documentId;

  return (
    <CanvasContainer>
      {IS_DEBUG && <Stats />}
      <Canvas dpr={[1, 2]} gl={{ antialias: true }} frameloop="demand">
        <color attach="background" args={[theme.colors.canvasBackground]} />

        <CameraControls cameraRef={cameraRef} />

        {documentId && <VolumeRenderer documentId={documentId} />}
      </Canvas>
      <LoadingIndicator />
    </CanvasContainer>
  );
}
