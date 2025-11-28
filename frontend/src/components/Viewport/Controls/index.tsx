import { TrackballControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { useVolumeStore } from "store/volumeStore";

export function Controls() {
  const { invalidate, setFrameloop } = useThree((state) => ({
    invalidate: state.invalidate,
    setFrameloop: state.setFrameloop,
  }));

  const setIsInteracting = useVolumeStore((s) => s.setIsInteracting);

  const handleStart = () => {
    setFrameloop("always");
    setIsInteracting(true);
  };

  const handleEnd = () => {
    setFrameloop("demand");
    setIsInteracting(false);
    invalidate();
  };

  useEffect(() => {
    return () => {
      setFrameloop("demand");
      setIsInteracting(false);
    };
  }, [setFrameloop, setIsInteracting]);

  return (
    <TrackballControls
      makeDefault
      staticMoving
      rotateSpeed={5}
      zoomSpeed={1}
      panSpeed={0.5}
      minDistance={0.1}
      maxDistance={10}
      onStart={handleStart}
      onEnd={handleEnd}
    />
  );
}
