import { TrackballControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";

export function Controls() {
  const { invalidate, setFrameloop } = useThree((state) => ({
    invalidate: state.invalidate,
    setFrameloop: state.setFrameloop,
  }));

  return (
    <TrackballControls
      makeDefault
      rotateSpeed={5}
      zoomSpeed={1}
      panSpeed={0.5}
      minDistance={0.1}
      maxDistance={10}
      onStart={() => setFrameloop("always")}
      onEnd={() => {
        setFrameloop("demand");
        invalidate();
      }}
    />
  );
}
