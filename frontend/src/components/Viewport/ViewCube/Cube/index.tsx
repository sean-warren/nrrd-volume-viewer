import { useFrame } from "@react-three/fiber";
import type { RefObject } from "react";
import { useCallback, useMemo, useRef } from "react";
import {
  selectActiveViewportId,
  updateViewportCamera,
  useAppDispatch,
  useAppSelector,
} from "shared/store";
import type { QuaternionTuple } from "shared/types/viewport";
import type { Camera } from "three";
import { Mesh, MeshStandardMaterial } from "three";
import type { FaceIndex } from "../lib";
import {
  AXIS_COLORS,
  FACE_LABELS,
  createFaceTexture,
  getQuaternionForFace,
} from "../lib";

interface CubeProps {
  cameraRef?: RefObject<Camera | null>;
  onHoverChange?: (hovered: boolean) => void;
}

export function Cube({ cameraRef, onHoverChange }: CubeProps) {
  const meshRef = useRef<Mesh>(null);
  const dispatch = useAppDispatch();
  const activeViewportId = useAppSelector(selectActiveViewportId);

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

  // Sync cube rotation with main camera (inverted so cube shows what camera sees)
  useFrame(() => {
    const mainCamera = cameraRef?.current;
    if (!meshRef.current || !mainCamera) return;

    const q = mainCamera.quaternion.clone().normalize().invert();
    meshRef.current.quaternion.copy(q);
  });

  const handleClick = useCallback(
    (event: { stopPropagation: () => void; faceIndex?: number }) => {
      event.stopPropagation();
      if (event.faceIndex === undefined || !activeViewportId) return;

      const faceIndex = Math.floor(event.faceIndex / 2) as FaceIndex;
      const targetQ = getQuaternionForFace(faceIndex);
      const tuple: QuaternionTuple = [
        targetQ.x,
        targetQ.y,
        targetQ.z,
        targetQ.w,
      ];
      dispatch(
        updateViewportCamera(activeViewportId, { targetQuaternion: tuple })
      );
    },
    [dispatch, activeViewportId]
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
