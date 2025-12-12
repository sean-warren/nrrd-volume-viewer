import { memo, useCallback, useEffect, useRef } from "react";
import { setupCanvas } from "./lib";
import { Canvas, CanvasWrapper, Container, Handle, HandleArea } from "./styled";

export interface CanvasRangeSliderProps {
  /** Current range value [min, max] in [0, 1] */
  value: [number, number];
  /** Minimum gap between handles */
  minGap?: number;
  /** Height of the slider in pixels */
  height?: number;
  /** Called when range changes */
  onChange: (value: [number, number]) => void;
  /** Render function for canvas content */
  renderCanvas: (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ) => void;
  /** Optional overlay content (e.g., toggle buttons) */
  children?: React.ReactNode;
}

/**
 * Dual-handle range slider with canvas-based visualization.
 * The canvas content is rendered via the renderCanvas prop.
 */
export const CanvasRangeSlider = memo(function CanvasRangeSlider({
  value,
  minGap = 0.01,
  height = 160,
  onChange,
  renderCanvas,
  children,
}: CanvasRangeSliderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<"min" | "max" | null>(null);

  const [minValue, maxValue] = value;

  // Render canvas content
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = setupCanvas(canvas, ctx);
    renderCanvas(ctx, width, height);
  }, [renderCanvas]);

  // Convert mouse position to value [0, 1]
  const getValueFromPosition = useCallback((clientX: number): number => {
    if (!containerRef.current) return 0;
    const rect = containerRef.current.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  }, []);

  // Handle mouse interaction
  const handleMouseDown = useCallback(
    (handle: "min" | "max") => (e: React.MouseEvent) => {
      e.preventDefault();
      draggingRef.current = handle;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const newValue = getValueFromPosition(moveEvent.clientX);

        if (draggingRef.current === "min") {
          const clampedMin = Math.min(newValue, maxValue - minGap);
          onChange([Math.max(0, clampedMin), maxValue]);
        } else if (draggingRef.current === "max") {
          const clampedMax = Math.max(newValue, minValue + minGap);
          onChange([minValue, Math.min(1, clampedMax)]);
        }
      };

      const handleMouseUp = () => {
        draggingRef.current = null;
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [getValueFromPosition, minValue, maxValue, minGap, onChange]
  );

  return (
    <Container ref={containerRef} $height={height}>
      <CanvasWrapper>
        <Canvas ref={canvasRef} />
        {children}
      </CanvasWrapper>
      <HandleArea>
        <Handle $position={minValue} onMouseDown={handleMouseDown("min")} />
        <Handle $position={maxValue} onMouseDown={handleMouseDown("max")} />
      </HandleArea>
    </Container>
  );
});
