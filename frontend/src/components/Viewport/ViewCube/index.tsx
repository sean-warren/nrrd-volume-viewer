import { OrthographicCamera } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useVolumeStore } from "shared/store/volumeStore";
import { Mesh, MeshStandardMaterial, Quaternion } from "three";
import type { CardinalDirection, RotationIncrement } from "./lib";
import {
  AXIS_COLORS,
  createFaceTexture,
  FACE_LABELS,
  getQuaternionForFace,
  getRotatedCardinalQuaternion,
  getRotatedRollQuaternion,
  ROTATION_INCREMENTS,
} from "./lib";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CanvasWrapper,
  Container,
  FitButton,
  IncrementToggle,
  RotateLeftButton,
  RotateRightButton,
} from "./styled";

const { x: RED, y: GREEN, z: BLUE } = AXIS_COLORS;

function Cube() {
  const meshRef = useRef<Mesh>(null);
  const cameraQuaternion = useVolumeStore((state) => state.cameraQuaternion);
  const setTargetCameraQuaternion = useVolumeStore(
    (state) => state.setTargetCameraQuaternion
  );
  const invalidate = useThree((state) => state.invalidate);

  // Create face materials once
  const materials = useMemo(() => {
    return [
      createFaceTexture(FACE_LABELS.positiveX, RED), // +X
      createFaceTexture(FACE_LABELS.negativeX, RED), // -X
      createFaceTexture(FACE_LABELS.positiveY, GREEN), // +Y
      createFaceTexture(FACE_LABELS.negativeY, GREEN), // -Y
      createFaceTexture(FACE_LABELS.positiveZ, BLUE), // +Z
      createFaceTexture(FACE_LABELS.negativeZ, BLUE), // -Z
    ].map(
      (texture) =>
        new MeshStandardMaterial({ map: texture, roughness: 0.8, metalness: 0 })
    );
  }, []);

  // Invalidate when quaternion changes
  useEffect(() => {
    invalidate();
  }, [cameraQuaternion, invalidate]);

  // Sync cube rotation with camera (inverted so cube shows what camera sees)
  useFrame(() => {
    if (meshRef.current) {
      const q = new Quaternion(...cameraQuaternion);
      q.normalize(); // Ensure quaternion is normalized to prevent distortion
      q.invert();
      meshRef.current.quaternion.copy(q);
    }
  });

  const handleClick = useCallback(
    (event: { stopPropagation: () => void; faceIndex?: number }) => {
      event.stopPropagation();
      if (event.faceIndex === undefined) return;
      const faceIndex = Math.floor(event.faceIndex / 2);
      const targetQ = getQuaternionForFace(faceIndex);
      setTargetCameraQuaternion([targetQ.x, targetQ.y, targetQ.z, targetQ.w]);
    },
    [setTargetCameraQuaternion]
  );

  return (
    <mesh ref={meshRef} material={materials} onClick={handleClick}>
      <boxGeometry args={[1, 1, 1]} />
    </mesh>
  );
}

export function ViewCube() {
  const cameraQuaternion = useVolumeStore((state) => state.cameraQuaternion);
  const targetCameraQuaternion = useVolumeStore(
    (state) => state.targetCameraQuaternion
  );
  const setTargetCameraQuaternion = useVolumeStore(
    (state) => state.setTargetCameraQuaternion
  );
  const setTargetZoom = useVolumeStore((state) => state.setTargetZoom);
  const [increment, setIncrement] = useState<RotationIncrement>(45);

  // Use target quaternion if animating, otherwise use current camera quaternion
  const baseQuaternion = targetCameraQuaternion ?? cameraQuaternion;

  const cycleIncrement = useCallback(() => {
    setIncrement((prev) => {
      const currentIndex = ROTATION_INCREMENTS.indexOf(prev);
      const nextIndex = (currentIndex + 1) % ROTATION_INCREMENTS.length;
      return ROTATION_INCREMENTS[nextIndex];
    });
  }, []);

  const handleRotateLeft = useCallback(() => {
    const newQ = getRotatedRollQuaternion(baseQuaternion, -1, increment);
    setTargetCameraQuaternion(newQ);
  }, [baseQuaternion, setTargetCameraQuaternion, increment]);

  const handleRotateRight = useCallback(() => {
    const newQ = getRotatedRollQuaternion(baseQuaternion, 1, increment);
    setTargetCameraQuaternion(newQ);
  }, [baseQuaternion, setTargetCameraQuaternion, increment]);

  const handleCardinal = useCallback(
    (direction: CardinalDirection) => {
      const newQ = getRotatedCardinalQuaternion(
        baseQuaternion,
        direction,
        increment
      );
      setTargetCameraQuaternion(newQ);
    },
    [baseQuaternion, setTargetCameraQuaternion, increment]
  );

  const handleFitToView = useCallback(() => {
    // Volume is normalized to fit in a unit cube, DEFAULT_ZOOM (600) shows it well
    setTargetZoom(600);
  }, [setTargetZoom]);

  // Keyboard shortcuts (all Alt+key)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;

      let handled = true;
      switch (e.key.toLowerCase()) {
        case "arrowup":
        case "w":
          handleCardinal("up");
          break;
        case "arrowdown":
        case "s":
          handleCardinal("down");
          break;
        case "arrowleft":
        case "a":
          handleCardinal("left");
          break;
        case "arrowright":
        case "d":
          handleCardinal("right");
          break;
        case "q":
          handleRotateLeft();
          break;
        case "e":
          handleRotateRight();
          break;
        case "r":
          cycleIncrement();
          break;
        case "f":
          handleFitToView();
          break;
        default:
          handled = false;
      }

      if (handled) {
        e.preventDefault();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    handleCardinal,
    handleRotateLeft,
    handleRotateRight,
    cycleIncrement,
    handleFitToView,
  ]);

  return (
    <Container>
      <RotateLeftButton
        onClick={handleRotateLeft}
        title="Rotate counter-clockwise"
      >
        ↶
      </RotateLeftButton>
      <RotateRightButton onClick={handleRotateRight} title="Rotate clockwise">
        ↷
      </RotateRightButton>
      <ArrowUp onClick={() => handleCardinal("up")} title="Rotate up">
        ▲
      </ArrowUp>
      <ArrowDown onClick={() => handleCardinal("down")} title="Rotate down">
        ▼
      </ArrowDown>
      <ArrowLeft onClick={() => handleCardinal("left")} title="Rotate left">
        ◀
      </ArrowLeft>
      <ArrowRight onClick={() => handleCardinal("right")} title="Rotate right">
        ▶
      </ArrowRight>
      <FitButton onClick={handleFitToView} title="Fit to view (Alt+F)">
        Fit
      </FitButton>
      <IncrementToggle
        onClick={cycleIncrement}
        title="Toggle rotation increment (Alt+R)"
      >
        {increment}°
      </IncrementToggle>
      <CanvasWrapper>
        <Canvas frameloop="demand">
          <OrthographicCamera
            makeDefault
            position={[0, 0, 3]}
            zoom={40}
            near={0.1}
            far={10}
          />
          <ambientLight intensity={0.6} />
          <directionalLight position={[3, 3, 3]} intensity={0.8} />
          <directionalLight position={[-2, -1, -2]} intensity={0.3} />
          <directionalLight position={[-3, 3, -3]} intensity={0.4} />
          <Cube />
        </Canvas>
      </CanvasWrapper>
    </Container>
  );
}
