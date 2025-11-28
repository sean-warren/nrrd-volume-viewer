import { Stats } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useVolumeStore } from "store/volumeStore";
import { theme } from "styles/theme";
import { VolumeRenderer } from "../ObjectViewer/renderers/VolumeRenderer";
import { Controls } from "./Controls";
import { ViewportContainer } from "./styled";

export function Viewport() {
  const activeVolumeId = useVolumeStore((state) => state.activeVolumeId);

  return (
    <ViewportContainer>
      <Stats />
      <Canvas
        camera={{
          position: [0, 0, 2],
          fov: 50,
          near: 0.01,
          far: 100,
        }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
        frameloop="demand"
      >
        <color attach="background" args={[theme.colors.background]} />

        <Controls />

        {activeVolumeId && <VolumeRenderer volumeId={activeVolumeId} />}
      </Canvas>
    </ViewportContainer>
  );
}
