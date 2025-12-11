import { OrthographicCamera, TrackballControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useCallback, useEffect } from "react";

const MIN_ZOOM = 300;
export const DEFAULT_ZOOM = 600;
const MAX_ZOOM = 6000;
const NEAR_CLIPPING_DISTANCE = -100;
const FAR_CLIPPING_DISTANCE = 100;
const INITIAL_CAMERA_POSITION = [0, 0, 2] as const;
const ZOOM_FACTOR = 1.1;

export function CameraControls() {
  const { setFrameloop, invalidate, camera, gl } = useThree((state) => ({
    invalidate: state.invalidate,
    setFrameloop: state.setFrameloop,
    camera: state.camera,
    gl: state.gl,
  }));

  // Handle zoom manually (TrackballControls zoom interferes with other controls)
  useEffect(() => {
    const canvas = gl.domElement;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const newZoom =
        e.deltaY > 0 ? camera.zoom / ZOOM_FACTOR : camera.zoom * ZOOM_FACTOR;

      camera.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZoom));
      camera.updateProjectionMatrix();
      invalidate();
    };
    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [gl, camera, invalidate]);

  // Invalidate on resize (needed for frameloop="demand")
  useEffect(() => {
    const canvas = gl.domElement;
    const resizeObserver = new ResizeObserver(() => {
      invalidate();
    });
    resizeObserver.observe(canvas);
    return () => resizeObserver.disconnect();
  }, [gl, invalidate]);

  const handleStart = useCallback(() => {
    setFrameloop("always");
  }, [setFrameloop]);

  const handleEnd = useCallback(() => {
    setFrameloop("demand");
  }, [setFrameloop]);

  const handleChange = useCallback(() => {
    invalidate();
  }, [invalidate]);

  useEffect(() => {
    return () => {
      setFrameloop("demand");
    };
  }, [setFrameloop]);

  return (
    <>
      <OrthographicCamera
        makeDefault
        near={NEAR_CLIPPING_DISTANCE}
        far={FAR_CLIPPING_DISTANCE}
        position={INITIAL_CAMERA_POSITION}
        zoom={DEFAULT_ZOOM}
      />
      <TrackballControls
        makeDefault
        noZoom
        staticMoving
        rotateSpeed={5}
        panSpeed={0.5}
        onStart={handleStart}
        onEnd={handleEnd}
        onChange={handleChange}
      />
    </>
  );
}
