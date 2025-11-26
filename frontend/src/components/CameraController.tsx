import { TrackballControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { TrackballControls as TrackballControlsType } from "three-stdlib";
import { getSliceAxes } from "../lib/sliceCamera";
import type { SliceAxis } from "../types/volume";

interface CameraControllerProps {
  targetPosition: THREE.Vector3 | null;
  onAnimationComplete: () => void;
  onCameraUpdate: (quaternion: THREE.Quaternion, position: THREE.Vector3) => void;
  sliceViewMode?: boolean;
  sliceAxis?: SliceAxis;
  slicePosition?: number;
  cropRotation?: THREE.Quaternion;
  orthographic?: boolean;
}

export function CameraController({
  targetPosition,
  onAnimationComplete,
  onCameraUpdate,
  sliceViewMode = false,
  sliceAxis = 2,
  slicePosition = 0,
  cropRotation,
  orthographic = false,
}: CameraControllerProps) {
  const { camera, invalidate } = useThree();
  const controlsRef = useRef<TrackballControlsType>(null);
  const animatingRef = useRef(false);
  const animationStartRef = useRef({ position: new THREE.Vector3(), time: 0 });
  const prevAxisRef = useRef(sliceAxis);
  const prevOrthographicRef = useRef(orthographic);
  const cameraStateRef = useRef({
    position: new THREE.Vector3(2, 2, 2),
    target: new THREE.Vector3(0, 0, 0),
    up: new THREE.Vector3(0, 1, 0),
    orthoZoom: 300,
  });
  const needsRestoreRef = useRef(false);

  // Base zoom factor to convert between perspective distance and ortho zoom
  const baseOrthoZoom = 300;
  const baseDistance = 3.46; // sqrt(2^2 + 2^2 + 2^2)

  // Mark for restore when orthographic mode changes
  useEffect(() => {
    if (orthographic !== prevOrthographicRef.current) {
      needsRestoreRef.current = true;
      prevOrthographicRef.current = orthographic;
    }
  }, [orthographic]);

  // Reset camera zoom when axis changes
  useEffect(() => {
    if (sliceAxis !== prevAxisRef.current) {
      prevAxisRef.current = sliceAxis;
      invalidate();
    }
  }, [sliceAxis, invalidate]);

  // Start animation when targetPosition changes
  useEffect(() => {
    if (targetPosition) {
      animationStartRef.current.position.copy(camera.position);
      animationStartRef.current.time = performance.now();
      animatingRef.current = true;
      invalidate(); // Trigger first frame of animation
    }
  }, [targetPosition, camera, invalidate]);

  // Update camera for slice view mode
  useEffect(() => {
    if (sliceViewMode && controlsRef.current) {
      const { axisDir, upDir } = getSliceAxes(sliceAxis, cropRotation);

      // For ortho, position camera along axis at fixed distance
      const target = axisDir.clone().multiplyScalar(slicePosition);
      const cameraPos = target.clone().add(axisDir.clone().multiplyScalar(2));

      camera.position.copy(cameraPos);
      camera.lookAt(target);
      camera.up.copy(upDir);

      controlsRef.current.target.copy(target);
      controlsRef.current.update();
      invalidate();
    }
  }, [
    sliceViewMode,
    sliceAxis,
    slicePosition,
    cropRotation,
    camera,
    invalidate,
    orthographic,
  ]);

  useFrame(() => {
    // Restore camera state after mode switch
    // Wait until camera type matches expected mode before restoring
    const isOrthoCamera = camera instanceof THREE.OrthographicCamera;
    const cameraTypeMatches = orthographic === isOrthoCamera;

    if (needsRestoreRef.current) {
      if (!cameraTypeMatches || !controlsRef.current) {
        // Camera not ready yet, skip this frame entirely
        return;
      }

      camera.position.copy(cameraStateRef.current.position);
      camera.up.copy(cameraStateRef.current.up);

      if (orthographic && isOrthoCamera) {
        camera.zoom = cameraStateRef.current.orthoZoom;
        camera.near = -100;
        camera.far = 100;
        camera.updateProjectionMatrix();
      }

      controlsRef.current.target.copy(cameraStateRef.current.target);
      controlsRef.current.update();
      needsRestoreRef.current = false;
      onCameraUpdate(camera.quaternion, camera.position);
      invalidate();
      return;
    }

    // Don't save or report if camera type doesn't match (transitioning)
    if (!cameraTypeMatches) {
      return;
    }

    onCameraUpdate(camera.quaternion, camera.position);

    // Continuously save camera state for mode switching
    cameraStateRef.current.position.copy(camera.position);
    cameraStateRef.current.up.copy(camera.up);
    if (controlsRef.current) {
      cameraStateRef.current.target.copy(controlsRef.current.target);
    }
    if (isOrthoCamera) {
      cameraStateRef.current.orthoZoom = camera.zoom;
    } else {
      // Convert perspective distance to equivalent ortho zoom
      const target = controlsRef.current?.target || cameraStateRef.current.target;
      const distance = camera.position.distanceTo(target);
      cameraStateRef.current.orthoZoom = (baseOrthoZoom * baseDistance) / distance;
    }

    // Handle view cube animation (3D mode only)
    if (!sliceViewMode && animatingRef.current && targetPosition) {
      const elapsed = performance.now() - animationStartRef.current.time;
      const t = Math.min(elapsed / 400, 1);
      const eased = 1 - Math.pow(1 - t, 3);

      camera.position.lerpVectors(
        animationStartRef.current.position,
        targetPosition,
        eased
      );
      camera.lookAt(0, 0, 0);

      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }

      invalidate();

      if (t >= 1) {
        animatingRef.current = false;
        onAnimationComplete();
      }
    }
  });

  return (
    <TrackballControls
      ref={controlsRef}
      noPan={false}
      noZoom={false}
      noRotate={sliceViewMode}
      minDistance={0.1}
      maxDistance={10}
      rotateSpeed={5}
      zoomSpeed={3}
      panSpeed={1}
    />
  );
}
