import { OrthographicCamera } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useCallback, useMemo, useState } from "react";
import {
  selectCameraQuaternion,
  selectTargetCameraQuaternion,
  setTargetCameraQuaternion,
  setTargetZoom,
  useAppDispatch,
  useAppSelector,
} from "shared/store";
import { ZOOM_LIMITS } from "../CameraControls/lib";
import { Cube } from "./Cube";
import type { CardinalDirection, QuaternionTuple, RotationIncrement } from "./lib";
import {
  ROTATION_INCREMENTS,
  getRotatedCardinalQuaternion,
  getRotatedRollQuaternion,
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
import { useViewCubeKeyboard } from "./useViewCubeKeyboard";

function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 3, 3]} intensity={0.8} />
      <directionalLight position={[-2, -1, -2]} intensity={0.3} />
      <directionalLight position={[-3, 3, -3]} intensity={0.4} />
    </>
  );
}

export function ViewCube() {
  const dispatch = useAppDispatch();
  const cameraQuaternion = useAppSelector(selectCameraQuaternion);
  const targetCameraQuaternion = useAppSelector(selectTargetCameraQuaternion);

  const [increment, setIncrement] = useState<RotationIncrement>(45);

  // Use target quaternion if animating, otherwise use current camera quaternion.
  // This allows rapid button presses to queue rotations correctly.
  const baseQuaternion: QuaternionTuple = targetCameraQuaternion ?? cameraQuaternion;

  const handleRotateLeft = useCallback(() => {
    dispatch(setTargetCameraQuaternion(getRotatedRollQuaternion(baseQuaternion, -1, increment)));
  }, [baseQuaternion, dispatch, increment]);

  const handleRotateRight = useCallback(() => {
    dispatch(setTargetCameraQuaternion(getRotatedRollQuaternion(baseQuaternion, 1, increment)));
  }, [baseQuaternion, dispatch, increment]);

  const handleCardinal = useCallback(
    (direction: CardinalDirection) => {
      dispatch(
        setTargetCameraQuaternion(
          getRotatedCardinalQuaternion(baseQuaternion, direction, increment)
        )
      );
    },
    [baseQuaternion, dispatch, increment]
  );

  const cycleIncrement = useCallback(() => {
    setIncrement((prev) => {
      const nextIndex = (ROTATION_INCREMENTS.indexOf(prev) + 1) % ROTATION_INCREMENTS.length;
      return ROTATION_INCREMENTS[nextIndex];
    });
  }, []);

  const handleFitToView = useCallback(() => {
    dispatch(setTargetZoom(ZOOM_LIMITS.default));
  }, [dispatch]);

  const keyboardHandlers = useMemo(
    () => ({
      onCardinal: handleCardinal,
      onRotateLeft: handleRotateLeft,
      onRotateRight: handleRotateRight,
      onCycleIncrement: cycleIncrement,
      onFitToView: handleFitToView,
    }),
    [handleCardinal, handleRotateLeft, handleRotateRight, cycleIncrement, handleFitToView]
  );

  useViewCubeKeyboard(keyboardHandlers);

  const [cubeHovered, setCubeHovered] = useState(false);

  return (
    <Container>
      <RotateLeftButton onClick={handleRotateLeft} title="Rotate counter-clockwise (Alt+Q)">
        ↶
      </RotateLeftButton>
      <RotateRightButton onClick={handleRotateRight} title="Rotate clockwise (Alt+E)">
        ↷
      </RotateRightButton>

      <ArrowUp onClick={() => handleCardinal("up")} title="Rotate up (Alt+W)">
        ▲
      </ArrowUp>
      <ArrowDown onClick={() => handleCardinal("down")} title="Rotate down (Alt+S)">
        ▼
      </ArrowDown>
      <ArrowLeft onClick={() => handleCardinal("left")} title="Rotate left (Alt+A)">
        ◀
      </ArrowLeft>
      <ArrowRight onClick={() => handleCardinal("right")} title="Rotate right (Alt+D)">
        ▶
      </ArrowRight>

      <FitButton onClick={handleFitToView} title="Fit to view (Alt+F)">
        Fit
      </FitButton>
      <IncrementToggle onClick={cycleIncrement} title="Toggle rotation increment (Alt+R)">
        {increment}°
      </IncrementToggle>

      <CanvasWrapper $hovered={cubeHovered}>
        <Canvas frameloop="demand">
          <OrthographicCamera makeDefault position={[0, 0, 3]} zoom={40} near={0.1} far={10} />
          <SceneLighting />
          <Cube onHoverChange={setCubeHovered} />
        </Canvas>
      </CanvasWrapper>
    </Container>
  );
}