import { OrthographicCamera } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import type { RefObject } from "react";
import { useCallback, useMemo, useState } from "react";
import {
  selectActiveViewportId,
  selectActiveViewportTargetQuaternion,
  updateViewportCamera,
  useAppDispatch,
  useAppSelector,
} from "shared/store";
import type { QuaternionTuple } from "shared/types/viewport";
import type { Camera } from "three";
import { ZOOM_LIMITS } from "../CameraControls/lib";
import { Cube } from "./Cube";
import type { CardinalDirection, RotationIncrement } from "./lib";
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

interface ViewCubeProps {
  cameraRef?: RefObject<Camera | null>;
}

export function ViewCube({ cameraRef }: ViewCubeProps) {
  const dispatch = useAppDispatch();
  const activeViewportId = useAppSelector(selectActiveViewportId);
  const targetCameraQuaternion = useAppSelector(
    selectActiveViewportTargetQuaternion
  );

  const [increment, setIncrement] = useState<RotationIncrement>(45);

  const updateCamera = useCallback(
    (updates: {
      targetQuaternion?: QuaternionTuple | null;
      targetZoom?: number | null;
    }) => {
      if (activeViewportId) {
        dispatch(updateViewportCamera(activeViewportId, updates));
      }
    },
    [activeViewportId, dispatch]
  );

  // Get current quaternion: use target if animating, otherwise read directly from camera
  const getBaseQuaternion = useCallback((): QuaternionTuple => {
    if (targetCameraQuaternion) return targetCameraQuaternion;
    const cam = cameraRef?.current;
    if (cam) {
      const q = cam.quaternion;
      return [q.x, q.y, q.z, q.w];
    }
    return [0, 0, 0, 1];
  }, [targetCameraQuaternion, cameraRef]);

  const handleRotateLeft = useCallback(() => {
    updateCamera({
      targetQuaternion: getRotatedRollQuaternion(
        getBaseQuaternion(),
        -1,
        increment
      ),
    });
  }, [getBaseQuaternion, updateCamera, increment]);

  const handleRotateRight = useCallback(() => {
    updateCamera({
      targetQuaternion: getRotatedRollQuaternion(
        getBaseQuaternion(),
        1,
        increment
      ),
    });
  }, [getBaseQuaternion, updateCamera, increment]);

  const handleCardinal = useCallback(
    (direction: CardinalDirection) => {
      updateCamera({
        targetQuaternion: getRotatedCardinalQuaternion(
          getBaseQuaternion(),
          direction,
          increment
        ),
      });
    },
    [getBaseQuaternion, updateCamera, increment]
  );

  const cycleIncrement = useCallback(() => {
    setIncrement((prev) => {
      const nextIndex =
        (ROTATION_INCREMENTS.indexOf(prev) + 1) % ROTATION_INCREMENTS.length;
      return ROTATION_INCREMENTS[nextIndex];
    });
  }, []);

  const handleFitToView = useCallback(() => {
    updateCamera({ targetZoom: ZOOM_LIMITS.default });
  }, [updateCamera]);

  const keyboardHandlers = useMemo(
    () => ({
      onCardinal: handleCardinal,
      onRotateLeft: handleRotateLeft,
      onRotateRight: handleRotateRight,
      onCycleIncrement: cycleIncrement,
      onFitToView: handleFitToView,
    }),
    [
      handleCardinal,
      handleRotateLeft,
      handleRotateRight,
      cycleIncrement,
      handleFitToView,
    ]
  );

  useViewCubeKeyboard(keyboardHandlers);

  const [cubeHovered, setCubeHovered] = useState(false);

  return (
    <Container>
      <RotateLeftButton
        onClick={handleRotateLeft}
        title="Rotate counter-clockwise (Alt+Q)"
      >
        ↶
      </RotateLeftButton>
      <RotateRightButton
        onClick={handleRotateRight}
        title="Rotate clockwise (Alt+E)"
      >
        ↷
      </RotateRightButton>

      <ArrowUp onClick={() => handleCardinal("up")} title="Rotate up (Alt+W)">
        ▲
      </ArrowUp>
      <ArrowDown
        onClick={() => handleCardinal("down")}
        title="Rotate down (Alt+S)"
      >
        ▼
      </ArrowDown>
      <ArrowLeft
        onClick={() => handleCardinal("left")}
        title="Rotate left (Alt+A)"
      >
        ◀
      </ArrowLeft>
      <ArrowRight
        onClick={() => handleCardinal("right")}
        title="Rotate right (Alt+D)"
      >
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

      <CanvasWrapper $hovered={cubeHovered}>
        <Canvas frameloop="always">
          <OrthographicCamera
            makeDefault
            position={[0, 0, 3]}
            zoom={40}
            near={0.1}
            far={10}
          />
          <SceneLighting />
          <Cube cameraRef={cameraRef} onHoverChange={setCubeHovered} />
        </Canvas>
      </CanvasWrapper>
    </Container>
  );
}
