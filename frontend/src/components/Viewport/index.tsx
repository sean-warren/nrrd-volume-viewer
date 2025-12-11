import { Stats } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useVolumeStore } from "shared/store/volumeStore";
import { theme } from "shared/styles/theme";
import { VolumeRenderer } from "../ObjectViewer/renderers/VolumeRenderer";
import { CameraControls } from "./CameraControls";
import { LoadingIndicator } from "./LoadingIndicator";
import { CanvasContainer } from "./styled";

const IS_DEBUG = import.meta.env.VITE_DEBUG === "true";

export function Viewport() {
  const activeVolumeId = useVolumeStore((state) => state.activeVolumeId);

  return (
    <CanvasContainer>
      {IS_DEBUG && <Stats />}
      <Canvas dpr={[1, 2]} gl={{ antialias: true }} frameloop="demand">
        <color attach="background" args={[theme.colors.canvasBackground]} />

        <CameraControls />

        {activeVolumeId && <VolumeRenderer volumeId={activeVolumeId} />}
      </Canvas>
      <LoadingIndicator />
    </CanvasContainer>
  );
}
