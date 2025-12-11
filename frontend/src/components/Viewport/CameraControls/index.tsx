import { OrthographicCamera, TrackballControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef } from "react";
import { useVolumeStore } from "shared/store/volumeStore";
import { Quaternion } from "three";
import type { TrackballControls as TrackballControlsImpl } from "three-stdlib";
import {
  type AnimationState,
  CAMERA_DEFAULTS,
  CLIPPING_PLANES,
  ZOOM_LIMITS,
  applyCameraOrientation,
  clampZoom,
  ensureShortestPath,
  quaternionToTuple,
  tupleToQuaternion,
} from "./lib";

export function CameraControls() {
  const { setFrameloop, invalidate, camera, gl, controls } = useThree(
    (state) => ({
      invalidate: state.invalidate,
      setFrameloop: state.setFrameloop,
      camera: state.camera,
      gl: state.gl,
      controls: state.controls as TrackballControlsImpl | null,
    })
  );

  const setCameraQuaternion = useVolumeStore((s) => s.setCameraQuaternion);
  const targetCameraQuaternion = useVolumeStore(
    (s) => s.targetCameraQuaternion
  );
  const setTargetCameraQuaternion = useVolumeStore(
    (s) => s.setTargetCameraQuaternion
  );
  const targetZoom = useVolumeStore((s) => s.targetZoom);
  const setTargetZoom = useVolumeStore((s) => s.setTargetZoom);

  const animationRef = useRef<AnimationState | null>(null);

  // Manual zoom handling (TrackballControls zoom interferes with other controls)
  useEffect(() => {
    const canvas = gl.domElement;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomDirection = e.deltaY > 0 ? -1 : 1;
      const newZoom =
        zoomDirection > 0
          ? camera.zoom * CAMERA_DEFAULTS.zoomFactor
          : camera.zoom / CAMERA_DEFAULTS.zoomFactor;

      camera.zoom = clampZoom(newZoom);
      camera.updateProjectionMatrix();
      invalidate();
    };

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", handleWheel);
  }, [gl, camera, invalidate]);

  // Resize invalidation (needed for frameloop="demand")
  useEffect(() => {
    const canvas = gl.domElement;
    const resizeObserver = new ResizeObserver(() => invalidate());
    resizeObserver.observe(canvas);
    return () => resizeObserver.disconnect();
  }, [gl, invalidate]);

  // TrackballControls event handlers
  const handleControlsStart = useCallback(() => {
    setTargetCameraQuaternion(null); // Cancel any ongoing animation
    setFrameloop("always");
  }, [setTargetCameraQuaternion, setFrameloop]);

  const handleControlsEnd = useCallback(() => {
    setFrameloop("demand");
  }, [setFrameloop]);

  const handleControlsChange = useCallback(() => {
    setCameraQuaternion(quaternionToTuple(camera.quaternion));
    invalidate();
  }, [camera, setCameraQuaternion, invalidate]);

  // Ensure frameloop is reset on unmount
  useEffect(() => {
    return () => setFrameloop("demand");
  }, [setFrameloop]);

  // Programmatic zoom (from ViewCube "Fit" button)
  useEffect(() => {
    if (targetZoom === null) return;

    // eslint-disable-next-line react-hooks/immutability
    camera.zoom = clampZoom(targetZoom);
    camera.updateProjectionMatrix();
    invalidate();
    setTargetZoom(null);
  }, [targetZoom, camera, invalidate, setTargetZoom]);

  // Animation initialization
  useEffect(() => {
    if (!targetCameraQuaternion) return;

    const targetQ = tupleToQuaternion(targetCameraQuaternion);
    const startQ = camera.quaternion.clone().normalize();

    ensureShortestPath(startQ, targetQ);

    animationRef.current = { startQ, targetQ, elapsed: 0 };
    setFrameloop("always");
  }, [targetCameraQuaternion, camera, setFrameloop]);

  // Animation loop
  useFrame((_, delta) => {
    const animation = animationRef.current;
    if (!animation) return;

    const { startQ, targetQ } = animation;
    animation.elapsed += delta;

    const progress = Math.min(
      1,
      animation.elapsed / CAMERA_DEFAULTS.animationDuration
    );
    const interpolatedQ = new Quaternion().slerpQuaternions(
      startQ,
      targetQ,
      progress
    );

    applyCameraOrientation(camera, interpolatedQ, controls);
    setCameraQuaternion(quaternionToTuple(interpolatedQ));

    // Animation complete
    if (progress >= 1) {
      applyCameraOrientation(camera, targetQ.normalize(), controls);
      setCameraQuaternion(quaternionToTuple(targetQ));

      animationRef.current = null;
      setTargetCameraQuaternion(null);
      setFrameloop("demand");
    }
  });

  return (
    <>
      <OrthographicCamera
        makeDefault
        near={CLIPPING_PLANES.near}
        far={CLIPPING_PLANES.far}
        position={CAMERA_DEFAULTS.position}
        zoom={ZOOM_LIMITS.default}
      />
      <TrackballControls
        makeDefault
        noZoom
        staticMoving
        rotateSpeed={5}
        panSpeed={0.5}
        onStart={handleControlsStart}
        onEnd={handleControlsEnd}
        onChange={handleControlsChange}
      />
    </>
  );
}
