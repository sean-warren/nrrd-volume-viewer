import { Stats } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useVolumeStore } from "store/volumeStore";
import { theme } from "styles/theme";
import { VolumeRenderer } from "../ObjectViewer/renderers/VolumeRenderer";
import { CameraControls } from "./CameraControls";
import { GradientProgressIndicator } from "./GradientProgressIndicator";
import { CanvasContainer } from "./styled";

export function Viewport() {
  const activeVolumeId = useVolumeStore((state) => state.activeVolumeId);

  return (
    <CanvasContainer>
      <Stats />
      <Canvas dpr={[1, 2]} gl={{ antialias: true }} frameloop="demand">
        <color attach="background" args={[theme.colors.canvasBackground]} />

        <CameraControls />

        {activeVolumeId && <VolumeRenderer volumeId={activeVolumeId} />}
      </Canvas>
      <GradientProgressIndicator />
    </CanvasContainer>
  );
}
