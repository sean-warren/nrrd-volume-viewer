import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  selectCameraQuaternion,
  setTargetCameraQuaternion,
  useAppDispatch,
  useAppSelector,
  type QuaternionTuple,
} from "shared/store";
import { Mesh, MeshStandardMaterial, Quaternion } from "three";
import type { FaceIndex } from "./lib";
import {
  AXIS_COLORS,
  FACE_LABELS,
  createFaceTexture,
  getQuaternionForFace,
} from "./lib";

interface CubeProps {
  onHoverChange?: (hovered: boolean) => void;
}

/**
 * Interactive 3D cube that displays axis-labeled faces and responds to clicks.
 * The cube's rotation is synchronized with the main viewport camera (inverted).
 */
export function Cube({ onHoverChange }: CubeProps) {
  const meshRef = useRef<Mesh>(null);
  const cameraQuaternion = useAppSelector(selectCameraQuaternion);
  const dispatch = useAppDispatch();
  const invalidate = useThree((s) => s.invalidate);

  const materials = useMemo(
    () =>
      [
        createFaceTexture(FACE_LABELS.positiveX, AXIS_COLORS.x),
        createFaceTexture(FACE_LABELS.negativeX, AXIS_COLORS.x),
        createFaceTexture(FACE_LABELS.positiveY, AXIS_COLORS.y),
        createFaceTexture(FACE_LABELS.negativeY, AXIS_COLORS.y),
        createFaceTexture(FACE_LABELS.positiveZ, AXIS_COLORS.z),
        createFaceTexture(FACE_LABELS.negativeZ, AXIS_COLORS.z),
      ].map(
        (texture) =>
          new MeshStandardMaterial({
            map: texture,
            roughness: 0.8,
            metalness: 0,
          })
      ),
    []
  );

  // Request re-render when camera orientation changes
  useEffect(() => {
    invalidate();
  }, [cameraQuaternion, invalidate]);

  // Sync cube rotation with camera (inverted so cube shows what camera sees)
  useFrame(() => {
    if (!meshRef.current) return;

    const q = new Quaternion(...cameraQuaternion).normalize().invert();
    meshRef.current.quaternion.copy(q);
  });

  const handleClick = useCallback(
    (event: { stopPropagation: () => void; faceIndex?: number }) => {
      event.stopPropagation();
      if (event.faceIndex === undefined) return;

      // BoxGeometry uses 2 triangles per face, so divide by 2 to get face index
      const faceIndex = Math.floor(event.faceIndex / 2) as FaceIndex;
      const targetQ = getQuaternionForFace(faceIndex);
      const tuple: QuaternionTuple = [
        targetQ.x,
        targetQ.y,
        targetQ.z,
        targetQ.w,
      ];
      dispatch(setTargetCameraQuaternion(tuple));
    },
    [dispatch]
  );

  const handlePointerOver = useCallback(() => {
    onHoverChange?.(true);
  }, [onHoverChange]);

  const handlePointerOut = useCallback(() => {
    onHoverChange?.(false);
  }, [onHoverChange]);

  return (
    <mesh
      ref={meshRef}
      material={materials}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <boxGeometry args={[1, 1, 1]} />
    </mesh>
  );
}
