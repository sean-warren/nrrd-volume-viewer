import { TrackballControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useVolumeStore } from "store/volumeStore";
import { theme } from "styles/theme";
import { VolumeRenderer } from "../ObjectViewer/renderers/VolumeRenderer";
import { ViewportContainer } from "./styled";

export function Viewport() {
  const activeVolumeId = useVolumeStore((state) => state.activeVolumeId);

  return (
    <ViewportContainer>
      <Canvas
        camera={{
          position: [0, 0, 2],
          fov: 50,
          near: 0.01,
          far: 100,
        }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={[theme.colors.background]} />

        <TrackballControls
          rotateSpeed={5}
          zoomSpeed={3}
          panSpeed={1}
          minDistance={0.1}
          maxDistance={10}
        />

        {activeVolumeId && <VolumeRenderer volumeId={activeVolumeId} />}
      </Canvas>
    </ViewportContainer>
  );
}
