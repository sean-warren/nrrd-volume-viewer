import { OrthographicCamera, TrackballControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { RefObject } from "react";
import { useCallback, useEffect, useRef } from "react";
import {
  selectActiveViewportId,
  selectActiveViewportTargetQuaternion,
  selectActiveViewportTargetZoom,
  updateViewportCamera,
  useAppDispatch,
  useAppSelector,
} from "shared/store";
import type { QuaternionTuple } from "shared/types/viewport";
import type { Camera } from "three";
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

interface CameraControlsProps {
  cameraRef?: RefObject<Camera | null>;
}

export function CameraControls({ cameraRef }: CameraControlsProps) {
  const dispatch = useAppDispatch();
  const activeViewportId = useAppSelector(selectActiveViewportId);
  const targetCameraQuaternion = useAppSelector(
    selectActiveViewportTargetQuaternion
  );
  const targetZoom = useAppSelector(selectActiveViewportTargetZoom);

  const { setFrameloop, invalidate, camera, gl, controls } = useThree(
    (state) => ({
      invalidate: state.invalidate,
      setFrameloop: state.setFrameloop,
      camera: state.camera,
      gl: state.gl,
      controls: state.controls as TrackballControlsImpl | null,
    })
  );

  const animationRef = useRef<AnimationState | null>(null);

  // Set the camera ref for external access (e.g., ViewCube)
  useEffect(() => {
    if (cameraRef) {
      (cameraRef as React.MutableRefObject<Camera | null>).current = camera;
    }
    return () => {
      if (cameraRef) {
        (cameraRef as React.MutableRefObject<Camera | null>).current = null;
      }
    };
  }, [camera, cameraRef]);

  // Use refs for stable callback access (prevents re-render issues during drag)
  const activeViewportIdRef = useRef(activeViewportId);
  activeViewportIdRef.current = activeViewportId;

  const updateCamera = useCallback(
    (updates: {
      quaternion?: QuaternionTuple;
      targetQuaternion?: QuaternionTuple | null;
      targetZoom?: number | null;
    }) => {
      if (activeViewportIdRef.current) {
        dispatch(updateViewportCamera(activeViewportIdRef.current, updates));
      }
    },
    [dispatch]
  );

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

  const handleControlsStart = useCallback(() => {
    animationRef.current = null;
    setFrameloop("always");
  }, [setFrameloop]);

  const handleControlsEnd = useCallback(() => {
    const finalQ = quaternionToTuple(camera.quaternion);
    updateCamera({ quaternion: finalQ, targetQuaternion: null });
    setFrameloop("demand");
  }, [camera, updateCamera, setFrameloop]);

  const handleControlsChange = useCallback(() => {
    invalidate();
  }, [invalidate]);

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
    updateCamera({ targetZoom: null });
  }, [targetZoom, camera, invalidate, updateCamera]);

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

    if (progress >= 1) {
      applyCameraOrientation(camera, targetQ.normalize(), controls);
      updateCamera({
        quaternion: quaternionToTuple(targetQ),
        targetQuaternion: null,
      });

      animationRef.current = null;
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
