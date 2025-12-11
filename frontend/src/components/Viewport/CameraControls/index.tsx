import { OrthographicCamera, TrackballControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef } from "react";
import { useVolumeStore } from "shared/store/volumeStore";
import { Quaternion, Vector3 } from "three";
import type { TrackballControls as TrackballControlsImpl } from "three-stdlib";

const MIN_ZOOM = 300;
export const DEFAULT_ZOOM = 600;
const MAX_ZOOM = 6000;
const NEAR_CLIPPING_DISTANCE = -100;
const FAR_CLIPPING_DISTANCE = 100;
const INITIAL_CAMERA_POSITION = [0, 0, 2] as const;
const ZOOM_FACTOR = 1.1;
const ANIMATION_DURATION = 0.3; // seconds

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

  const setCameraQuaternion = useVolumeStore(
    (state) => state.setCameraQuaternion
  );
  const targetCameraQuaternion = useVolumeStore(
    (state) => state.targetCameraQuaternion
  );
  const setTargetCameraQuaternion = useVolumeStore(
    (state) => state.setTargetCameraQuaternion
  );
  const targetZoom = useVolumeStore((state) => state.targetZoom);
  const setTargetZoom = useVolumeStore((state) => state.setTargetZoom);

  // Animation state
  const animationRef = useRef<{
    startQ: Quaternion;
    targetQ: Quaternion;
    elapsed: number;
  } | null>(null);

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
    // Clear any animation target when user starts interacting
    setTargetCameraQuaternion(null);
    setFrameloop("always");
  }, [setTargetCameraQuaternion, setFrameloop]);

  const handleEnd = useCallback(() => {
    setFrameloop("demand");
  }, [setFrameloop]);

  const handleChange = useCallback(() => {
    const q = camera.quaternion.clone().normalize();
    setCameraQuaternion([q.x, q.y, q.z, q.w]);
    invalidate();
  }, [camera, setCameraQuaternion, invalidate]);

  useEffect(() => {
    return () => {
      setFrameloop("demand");
    };
  }, [setFrameloop]);

  // Handle target zoom
  useEffect(() => {
    if (targetZoom !== null) {
      const clampedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetZoom));
      // eslint-disable-next-line react-hooks/immutability
      camera.zoom = clampedZoom;
      camera.updateProjectionMatrix();
      invalidate();
      setTargetZoom(null);
    }
  }, [targetZoom, camera, invalidate, setTargetZoom]);

  // Start animation when target is set
  useEffect(() => {
    if (targetCameraQuaternion) {
      const targetQ = new Quaternion(...targetCameraQuaternion);
      targetQ.normalize();

      // Start from current camera position (not previous animation start)
      const startQ = camera.quaternion.clone();
      startQ.normalize();

      // Ensure we take the shortest path - flip target if dot product is negative
      if (startQ.dot(targetQ) < 0) {
        targetQ.set(-targetQ.x, -targetQ.y, -targetQ.z, -targetQ.w);
      }

      animationRef.current = { startQ, targetQ, elapsed: 0 };
      setFrameloop("always");
    }
  }, [targetCameraQuaternion, camera, setFrameloop]);

  // Animate camera toward target quaternion (linear interpolation)
  useFrame((_, delta) => {
    if (!animationRef.current) return;

    const { startQ, targetQ } = animationRef.current;
    animationRef.current.elapsed += delta;

    const t = Math.min(1, animationRef.current.elapsed / ANIMATION_DURATION);

    // Linear slerp from start to target
    const newQ = new Quaternion();
    newQ.slerpQuaternions(startQ, targetQ, t);

    // Update camera position based on new quaternion
    const distance = camera.position.length();
    const direction = new Vector3(0, 0, 1).applyQuaternion(newQ);
    camera.position.copy(direction.multiplyScalar(distance));
    camera.quaternion.copy(newQ);

    // Compute the up vector from the quaternion (camera's local Y in world space)
    const up = new Vector3(0, 1, 0).applyQuaternion(newQ);
    camera.up.copy(up);

    camera.updateMatrixWorld();

    // Update TrackballControls internal state
    if (controls) {
      controls.target.set(0, 0, 0);
      // Update the controls' internal up vector to match our desired roll
      controls.object.up.copy(up);
      controls.update();
    }

    // Update store (for ViewCube sync) - normalize to prevent floating point drift
    newQ.normalize();
    setCameraQuaternion([newQ.x, newQ.y, newQ.z, newQ.w]);

    // Check if done
    if (t >= 1) {
      // Snap to exact target quaternion
      const finalQ = targetQ.clone().normalize();
      camera.quaternion.copy(finalQ);
      const finalUp = new Vector3(0, 1, 0).applyQuaternion(finalQ);
      camera.up.copy(finalUp);

      const finalDirection = new Vector3(0, 0, 1).applyQuaternion(finalQ);
      camera.position.copy(finalDirection.multiplyScalar(distance));
      camera.updateMatrixWorld();

      if (controls) {
        controls.object.up.copy(finalUp);
        controls.update();
      }

      setCameraQuaternion([finalQ.x, finalQ.y, finalQ.z, finalQ.w]);

      animationRef.current = null;
      setTargetCameraQuaternion(null);
      setFrameloop("demand");
    }
  });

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
