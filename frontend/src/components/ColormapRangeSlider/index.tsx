import { getColormapColor, type ColormapName } from "lib/textures/colormaps";
import { useCallback, useEffect, useRef } from "react";
import styled from "styled-components";
import { theme } from "styles/theme";

const Container = styled.div`
  margin-bottom: ${theme.spacing.md};
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: ${theme.spacing.xs};
`;

const Label = styled.label`
  color: ${theme.colors.textSecondary};
  font-size: ${theme.fontSize.sm};
`;

const Values = styled.span`
  color: ${theme.colors.textMuted};
  font-size: ${theme.fontSize.sm};
`;

const CanvasContainer = styled.div`
  position: relative;
  height: 32px;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid ${theme.colors.border};
`;

const Canvas = styled.canvas`
  width: 100%;
  height: 100%;
  display: block;
`;

const HandleArea = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
`;

const Handle = styled.div.attrs<{ $position: number }>((props) => ({
  style: {
    left: `${props.$position * 100}%`,
  },
}))`
  position: absolute;
  top: 0;
  bottom: 0;
  width: 4px;
  background: ${theme.colors.text};
  cursor: ew-resize;
  transform: translateX(-50%);
  z-index: 2;

  &::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 10px;
    height: 20px;
    background: ${theme.colors.text};
    border: 2px solid ${theme.colors.accent};
    border-radius: 3px;
  }

  &:hover::before {
    background: ${theme.colors.accent};
  }
`;

interface ColormapRangeSliderProps {
  label: string;
  colormap: ColormapName;
  minValue: number;
  maxValue: number;
  onChange: (minValue: number, maxValue: number) => void;
}

export function ColormapRangeSlider({
  label,
  colormap,
  minValue,
  maxValue,
  onChange,
}: ColormapRangeSliderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<"min" | "max" | null>(null);

  // Draw colormap on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set actual pixel dimensions (for sharp rendering)
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // Draw full colormap
    for (let x = 0; x < width; x++) {
      const t = x / width; // Position in [0, 1]
      const inRange = t >= minValue && t <= maxValue;

      const [r, g, b] = getColormapColor(colormap, t);

      if (inRange) {
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      } else {
        // Dim the colormap outside the selected range
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.3)`;
      }
      ctx.fillRect(x, 0, 1, height);
    }

    // Draw dim overlay for out-of-range areas
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    if (minValue > 0) {
      ctx.fillRect(0, 0, minValue * width, height);
    }
    if (maxValue < 1) {
      ctx.fillRect(maxValue * width, 0, (1 - maxValue) * width, height);
    }
  }, [colormap, minValue, maxValue]);

  const getValueFromPosition = useCallback((clientX: number): number => {
    if (!containerRef.current) return 0;
    const rect = containerRef.current.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  }, []);

  const handleMouseDown = useCallback(
    (handle: "min" | "max") => (e: React.MouseEvent) => {
      e.preventDefault();
      draggingRef.current = handle;

      const minGap = 0.01;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const newValue = getValueFromPosition(moveEvent.clientX);

        if (draggingRef.current === "min") {
          const clampedMin = Math.min(newValue, maxValue - minGap);
          onChange(Math.max(0, clampedMin), maxValue);
        } else if (draggingRef.current === "max") {
          const clampedMax = Math.max(newValue, minValue + minGap);
          onChange(minValue, Math.min(1, clampedMax));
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
    [getValueFromPosition, minValue, maxValue, onChange]
  );

  return (
    <Container>
      <Header>
        <Label>{label}</Label>
        <Values>
          {(minValue * 100).toFixed(0)}% - {(maxValue * 100).toFixed(0)}%
        </Values>
      </Header>
      <CanvasContainer ref={containerRef}>
        <Canvas ref={canvasRef} />
        <HandleArea>
          <Handle $position={minValue} onMouseDown={handleMouseDown("min")} />
          <Handle $position={maxValue} onMouseDown={handleMouseDown("max")} />
        </HandleArea>
      </CanvasContainer>
    </Container>
  );
}
